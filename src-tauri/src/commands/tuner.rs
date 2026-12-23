use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use serde::Serialize;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{mpsc, Arc, Mutex};
use std::time::Duration;
use tauri::{AppHandle, Emitter, State};

const ANALYSIS_WINDOW: usize = 4096;
const RING_CAPACITY: usize = 16384;

#[derive(Debug, Clone)]
pub struct TunerDspParams {
    pub min_freq_hz: f32,
    pub max_freq_hz: f32,
    pub high_pass_hz: f32,
    pub low_pass_hz: f32,
    pub rms_gate_db: f32,
    pub input_gain_db: f32,
}

impl Default for TunerDspParams {
    fn default() -> Self {
        Self {
            min_freq_hz: 65.0,
            max_freq_hz: 1200.0,
            high_pass_hz: 60.0,
            low_pass_hz: 1400.0,
            rms_gate_db: -48.0,
            input_gain_db: 0.0,
        }
    }
}

pub struct TunerState {
    pub running: Arc<AtomicBool>,
    pub dsp: Arc<Mutex<TunerDspParams>>,
}

impl Default for TunerState {
    fn default() -> Self {
        Self {
            running: Arc::new(AtomicBool::new(false)),
            dsp: Arc::new(Mutex::new(TunerDspParams::default())),
        }
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TunerFramePayload {
    pub frequency_hz: Option<f32>,
    pub clarity: f32,
    pub rms_db: f32,
    pub peak_db: f32,
}

struct RingBuffer {
    data: Vec<f32>,
    write_idx: usize,
    total_written: usize,
}

impl RingBuffer {
    fn new(capacity: usize) -> Self {
        Self {
            data: vec![0.0; capacity],
            write_idx: 0,
            total_written: 0,
        }
    }

    #[inline]
    fn push_sample(&mut self, sample: f32) {
        let cap = self.data.len();
        self.data[self.write_idx] = sample;
        self.write_idx = (self.write_idx + 1) % cap;
        self.total_written = self.total_written.saturating_add(1);
    }

    fn read_latest(&self, out: &mut [f32]) -> bool {
        let n = out.len();
        let cap = self.data.len();
        if self.total_written < n || n > cap {
            return false;
        }
        let start = (self.write_idx + cap - n) % cap;
        if start + n <= cap {
            out.copy_from_slice(&self.data[start..start + n]);
        } else {
            let first = cap - start;
            out[..first].copy_from_slice(&self.data[start..]);
            out[first..].copy_from_slice(&self.data[..n - first]);
        }
        true
    }
}

struct Biquad {
    b0: f32,
    b1: f32,
    b2: f32,
    a1: f32,
    a2: f32,
    x1: f32,
    x2: f32,
    y1: f32,
    y2: f32,
}

impl Biquad {
    fn high_pass(sample_rate: f32, cutoff_hz: f32) -> Self {
        let w0 = 2.0 * std::f32::consts::PI * cutoff_hz / sample_rate;
        let cos_w0 = w0.cos();
        let alpha = w0.sin() / std::f32::consts::SQRT_2;
        let a0 = 1.0 + alpha;
        Self {
            b0: ((1.0 + cos_w0) * 0.5) / a0,
            b1: (-(1.0 + cos_w0)) / a0,
            b2: ((1.0 + cos_w0) * 0.5) / a0,
            a1: (-2.0 * cos_w0) / a0,
            a2: (1.0 - alpha) / a0,
            x1: 0.0,
            x2: 0.0,
            y1: 0.0,
            y2: 0.0,
        }
    }

    fn low_pass(sample_rate: f32, cutoff_hz: f32) -> Self {
        let w0 = 2.0 * std::f32::consts::PI * cutoff_hz / sample_rate;
        let cos_w0 = w0.cos();
        let alpha = w0.sin() / std::f32::consts::SQRT_2;
        let a0 = 1.0 + alpha;
        Self {
            b0: ((1.0 - cos_w0) * 0.5) / a0,
            b1: (1.0 - cos_w0) / a0,
            b2: ((1.0 - cos_w0) * 0.5) / a0,
            a1: (-2.0 * cos_w0) / a0,
            a2: (1.0 - alpha) / a0,
            x1: 0.0,
            x2: 0.0,
            y1: 0.0,
            y2: 0.0,
        }
    }

    #[inline]
    fn process(&mut self, x: f32) -> f32 {
        let y = self.b0 * x + self.b1 * self.x1 + self.b2 * self.x2
            - self.a1 * self.y1
            - self.a2 * self.y2;
        self.x2 = self.x1;
        self.x1 = x;
        self.y2 = self.y1;
        self.y1 = y;
        y
    }

    fn process_in_place(&mut self, buf: &mut [f32]) {
        for s in buf.iter_mut() {
            *s = self.process(*s);
        }
    }
}

pub fn analyze_window_yin(
    raw_window: &mut [f32],
    sample_rate: f32,
    params: &TunerDspParams,
) -> TunerFramePayload {
    if raw_window.is_empty() {
        return TunerFramePayload {
            frequency_hz: None,
            clarity: 0.0,
            rms_db: -120.0,
            peak_db: -120.0,
        };
    }

    // 1. Apply input gain + soft peak limiter + DC removal
    let linear_gain = 10.0_f32.powf(params.input_gain_db / 20.0);
    let mut mean = 0.0_f32;
    for s in raw_window.iter_mut() {
        *s = (*s * linear_gain).clamp(-0.944, 0.944);
        mean += *s;
    }
    mean /= raw_window.len() as f32;
    for s in raw_window.iter_mut() {
        *s -= mean;
    }

    // 2. Band-pass filter tuned to instrument fundamental range
    let mut hp = Biquad::high_pass(sample_rate, params.high_pass_hz.max(18.0));
    let mut lp = Biquad::low_pass(sample_rate, params.low_pass_hz.min(sample_rate * 0.45));
    hp.process_in_place(raw_window);
    lp.process_in_place(raw_window);

    // 3. Compute RMS & peak levels
    let mut sum_sq = 0.0_f32;
    let mut peak = 0.0_f32;
    for &s in raw_window.iter() {
        let a = s.abs();
        if a > peak {
            peak = a;
        }
        sum_sq += s * s;
    }

    let rms = (sum_sq / (raw_window.len() as f32)).sqrt();
    let rms_db = if rms > 1e-6 { 20.0 * rms.log10() } else { -120.0 };
    let peak_db = if peak > 1e-6 { 20.0 * peak.log10() } else { -120.0 };

    if rms_db < params.rms_gate_db {
        return TunerFramePayload {
            frequency_hz: None,
            clarity: 0.0,
            rms_db,
            peak_db,
        };
    }

    // 4. YIN CMND over active lag range
    let half_len = raw_window.len() / 2;
    let min_lag = ((sample_rate / params.max_freq_hz).floor() as usize).max(2);
    let max_lag = ((sample_rate / params.min_freq_hz).ceil() as usize).min(half_len.saturating_sub(1));

    if max_lag <= min_lag + 2 {
        return TunerFramePayload {
            frequency_hz: None,
            clarity: 0.0,
            rms_db,
            peak_db,
        };
    }

    let mut diff = vec![0.0_f32; max_lag + 1];
    for tau in min_lag..=max_lag {
        let mut sum = 0.0_f32;
        for i in 0..half_len {
            let d = raw_window[i] - raw_window[i + tau];
            sum += d * d;
        }
        diff[tau] = sum;
    }

    let mut cmnd = vec![1.0_f32; max_lag + 1];
    let mut running_sum = 0.0_f32;
    for tau in 1..=max_lag {
        running_sum += diff[tau];
        cmnd[tau] = if running_sum > 0.0 {
            (diff[tau] * (tau as f32)) / running_sum
        } else {
            1.0
        };
    }

    let threshold = 0.14_f32;
    let mut best_tau: Option<usize> = None;
    let mut tau = min_lag;
    while tau < max_lag {
        if cmnd[tau] < threshold {
            while tau + 1 <= max_lag && cmnd[tau + 1] < cmnd[tau] {
                tau += 1;
            }
            best_tau = Some(tau);
            break;
        }
        tau += 1;
    }

    let best_tau = match best_tau {
        Some(t) => t,
        None => {
            let mut min_val = 1.0_f32;
            let mut min_t = 0usize;
            for t in min_lag..=max_lag {
                if cmnd[t] < min_val {
                    min_val = cmnd[t];
                    min_t = t;
                }
            }
            if min_val > 0.24 || min_t == 0 {
                return TunerFramePayload {
                    frequency_hz: None,
                    clarity: 0.0,
                    rms_db,
                    peak_db,
                };
            }
            min_t
        }
    };

    let mut refined_tau = best_tau as f32;
    if best_tau > min_lag && best_tau < max_lag {
        let s0 = cmnd[best_tau - 1];
        let s1 = cmnd[best_tau];
        let s2 = cmnd[best_tau + 1];
        let denom = 2.0 * (2.0 * s1 - s2 - s0);
        if denom.abs() > 1e-9 {
            refined_tau += (s2 - s0) / denom;
        }
    }

    let frequency_hz = sample_rate / refined_tau;
    let clarity = (1.0 - cmnd[best_tau]).clamp(0.0, 1.0);

    TunerFramePayload {
        frequency_hz: Some(frequency_hz),
        clarity,
        rms_db,
        peak_db,
    }
}

#[tauri::command]
pub fn start_tuner(
    app: AppHandle,
    state: State<'_, TunerState>,
    min_freq_hz: f32,
    max_freq_hz: f32,
    high_pass_hz: Option<f32>,
    low_pass_hz: Option<f32>,
    rms_gate_db: f32,
    input_gain_db: f32,
) -> Result<(), String> {
    state.running.store(false, Ordering::SeqCst);
    std::thread::sleep(Duration::from_millis(45));

    if let Ok(mut guard) = state.dsp.lock() {
        guard.min_freq_hz = min_freq_hz;
        guard.max_freq_hz = max_freq_hz;
        guard.high_pass_hz = high_pass_hz.unwrap_or(60.0);
        guard.low_pass_hz = low_pass_hz.unwrap_or(1400.0);
        guard.rms_gate_db = rms_gate_db;
        guard.input_gain_db = input_gain_db;
    }

    let running = Arc::clone(&state.running);
    running.store(true, Ordering::SeqCst);
    let dsp = Arc::clone(&state.dsp);

    let (tx, rx) = mpsc::sync_channel::<Result<(), String>>(1);

    std::thread::spawn(move || {
        let host = cpal::default_host();
        let Some(device) = host.default_input_device() else {
            let _ = tx.send(Err("No default audio input device found.".to_string()));
            running.store(false, Ordering::SeqCst);
            return;
        };

        let config = match device.default_input_config() {
            Ok(c) => c,
            Err(e) => {
                let _ = tx.send(Err(format!("Failed to query input config: {e}")));
                running.store(false, Ordering::SeqCst);
                return;
            }
        };

        let sample_rate = config.sample_rate() as f32;
        let channels = (config.channels() as usize).max(1);
        let sample_format = config.sample_format();
        let stream_config: cpal::StreamConfig = config.into();

        // Preallocated ring buffer: audio callback only copies floats (no allocation, no YIN math)
        let ring = Arc::new(Mutex::new(RingBuffer::new(RING_CAPACITY)));
        let err_app = app.clone();

        let err_cb = move |err: cpal::Error| {
            // Ignore transient CoreAudio xruns, route changes, and realtime priority hints
            if !matches!(
                err.kind(),
                cpal::ErrorKind::Xrun | cpal::ErrorKind::RealtimeDenied | cpal::ErrorKind::DeviceChanged
            ) {
                let _ = err_app.emit("tuner-error", format!("Audio input error: {err}"));
            }
        };

        let stream_result = match sample_format {
            cpal::SampleFormat::F32 => {
                let ring_c = Arc::clone(&ring);
                device.build_input_stream(
                    stream_config,
                    move |data: &[f32], _| {
                        if let Ok(mut rb) = ring_c.try_lock() {
                            for frame in data.chunks(channels) {
                                let sum: f32 = frame.iter().copied().sum();
                                rb.push_sample(sum / (frame.len().max(1) as f32));
                            }
                        }
                    },
                    err_cb,
                    None,
                )
            }
            cpal::SampleFormat::I16 => {
                let ring_c = Arc::clone(&ring);
                device.build_input_stream(
                    stream_config,
                    move |data: &[i16], _| {
                        if let Ok(mut rb) = ring_c.try_lock() {
                            for frame in data.chunks(channels) {
                                let sum: f32 = frame.iter().map(|&s| (s as f32) / 32768.0).sum();
                                rb.push_sample(sum / (frame.len().max(1) as f32));
                            }
                        }
                    },
                    err_cb,
                    None,
                )
            }
            cpal::SampleFormat::I32 => {
                let ring_c = Arc::clone(&ring);
                device.build_input_stream(
                    stream_config,
                    move |data: &[i32], _| {
                        if let Ok(mut rb) = ring_c.try_lock() {
                            for frame in data.chunks(channels) {
                                let sum: f32 =
                                    frame.iter().map(|&s| (s as f32) / 2_147_483_648.0).sum();
                                rb.push_sample(sum / (frame.len().max(1) as f32));
                            }
                        }
                    },
                    err_cb,
                    None,
                )
            }
            other => {
                let _ = tx.send(Err(format!("Unsupported microphone sample format: {other:?}")));
                running.store(false, Ordering::SeqCst);
                return;
            }
        };

        let stream = match stream_result {
            Ok(s) => s,
            Err(e) => {
                let _ = tx.send(Err(format!("Could not open microphone stream: {e}")));
                running.store(false, Ordering::SeqCst);
                return;
            }
        };

        if let Err(e) = stream.play() {
            let _ = tx.send(Err(format!("Could not start microphone stream: {e}")));
            running.store(false, Ordering::SeqCst);
            return;
        }

        let _ = tx.send(Ok(()));

        // Dedicated analysis loop off the CoreAudio real-time thread
        let mut analysis_buf = vec![0.0_f32; ANALYSIS_WINDOW];
        while running.load(Ordering::SeqCst) {
            std::thread::sleep(Duration::from_millis(30));

            let has_enough = ring
                .lock()
                .map(|rb| rb.read_latest(&mut analysis_buf))
                .unwrap_or(false);
            if !has_enough {
                continue;
            }

            let params = dsp.lock().map(|g| g.clone()).unwrap_or_default();
            let payload = analyze_window_yin(&mut analysis_buf, sample_rate, &params);
            let _ = app.emit("tuner-frame", payload);
        }

        drop(stream);
    });

    rx.recv_timeout(Duration::from_secs(4))
        .map_err(|_| "Timed out waiting for microphone initialization".to_string())?
}

#[tauri::command]
pub fn update_tuner_dsp(
    state: State<'_, TunerState>,
    rms_gate_db: f32,
    input_gain_db: f32,
) -> Result<(), String> {
    let mut guard = state
        .dsp
        .lock()
        .map_err(|_| "Failed to acquire tuner DSP lock".to_string())?;
    guard.rms_gate_db = rms_gate_db;
    guard.input_gain_db = input_gain_db;
    Ok(())
}

#[tauri::command]
pub fn stop_tuner(state: State<'_, TunerState>) -> Result<(), String> {
    state.running.store(false, Ordering::SeqCst);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn detects_440hz_and_82hz_sine_waves_in_rust_yin() {
        let sample_rate = 48000.0_f32;
        let mut buf_a4: Vec<f32> = (0..ANALYSIS_WINDOW)
            .map(|i| 0.4 * (2.0 * std::f32::consts::PI * 440.0 * (i as f32) / sample_rate).sin())
            .collect();
        let res_a4 = analyze_window_yin(&mut buf_a4, sample_rate, &TunerDspParams::default());
        let freq_a4 = res_a4.frequency_hz.expect("should detect 440Hz");
        assert!((freq_a4 - 440.0).abs() < 0.5, "got {freq_a4}");

        let mut buf_e2: Vec<f32> = (0..ANALYSIS_WINDOW)
            .map(|i| 0.4 * (2.0 * std::f32::consts::PI * 82.41 * (i as f32) / sample_rate).sin())
            .collect();
        let res_e2 = analyze_window_yin(&mut buf_e2, sample_rate, &TunerDspParams::default());
        let freq_e2 = res_e2.frequency_hz.expect("should detect 82.41Hz");
        assert!((freq_e2 - 82.41).abs() < 0.4, "got {freq_e2}");
    }
}
