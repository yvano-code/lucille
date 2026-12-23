use serde::{Deserialize, Serialize};
use std::collections::HashSet;

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct VoicingCandidate {
    pub frets: Vec<i32>,
    pub base_fret: i32,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChordSlotInput {
    pub pinned: bool,
    pub pinned_index: usize,
    pub candidates: Vec<VoicingCandidate>,
}

struct VoicingStats {
    avg_fret: f64,
    min_fret: f64,
    max_fret: f64,
    fret_span: f64,
    pitch_classes: HashSet<i32>,
}

fn abs_fret(rel: i32, base_fret: i32) -> i32 {
    if rel <= 0 {
        rel
    } else if base_fret > 1 {
        rel + base_fret - 1
    } else {
        rel
    }
}

fn analyze_voicing(v: &VoicingCandidate, tuning_midis: &[i32]) -> VoicingStats {
    let mut fretted = Vec::new();
    let mut pcs = HashSet::new();

    for (idx, &rel) in v.frets.iter().enumerate() {
        if rel < 0 {
            continue;
        }
        let abs = abs_fret(rel, v.base_fret);
        if let Some(&open_midi) = tuning_midis.get(idx) {
            pcs.insert((open_midi + abs).rem_euclid(12));
        }
        if rel > 0 {
            fretted.push(abs as f64);
        }
    }

    if fretted.is_empty() {
        return VoicingStats {
            avg_fret: 0.0,
            min_fret: 0.0,
            max_fret: 0.0,
            fret_span: 0.0,
            pitch_classes: pcs,
        };
    }

    let min_fret = fretted.iter().copied().fold(f64::INFINITY, f64::min);
    let max_fret = fretted.iter().copied().fold(f64::NEG_INFINITY, f64::max);
    let avg_fret = fretted.iter().sum::<f64>() / (fretted.len() as f64);

    VoicingStats {
        avg_fret,
        min_fret,
        max_fret,
        fret_span: max_fret - min_fret,
        pitch_classes: pcs,
    }
}

fn transition_cost(a: &VoicingStats, b: &VoicingStats) -> f64 {
    let avg_diff = (a.avg_fret - b.avg_fret).abs();
    let max_jump = (a.min_fret - b.min_fret)
        .abs()
        .max((a.max_fret - b.max_fret).abs());
    let common_tones = a.pitch_classes.intersection(&b.pitch_classes).count() as f64;
    let stretch_penalty = if b.fret_span > 3.0 {
        (b.fret_span - 3.0) * 2.5
    } else {
        0.0
    };

    1.4 * avg_diff + 0.8 * max_jump - 2.0 * common_tones + 0.6 * stretch_penalty
}

/// Rust-accelerated Viterbi dynamic programming auto-voice-leading pass (TRD Section 3.11.3).
/// Returns optimal voicing indices for each chord slot in the progression.
#[tauri::command]
pub fn compute_voicings(
    slots: Vec<ChordSlotInput>,
    tuning_midis: Vec<i32>,
) -> Result<Vec<usize>, String> {
    let n = slots.len();
    if n == 0 {
        return Ok(Vec::new());
    }

    let analyzed: Vec<Vec<VoicingStats>> = slots
        .iter()
        .map(|slot| {
            slot.candidates
                .iter()
                .map(|c| analyze_voicing(c, &tuning_midis))
                .collect()
        })
        .collect();

    let mut dp: Vec<Vec<f64>> = Vec::with_capacity(n);
    let mut back: Vec<Vec<usize>> = Vec::with_capacity(n);

    for i in 0..n {
        let m = slots[i].candidates.len().max(1);
        let mut row_dp = vec![f64::INFINITY; m];
        let mut row_back = vec![0usize; m];

        let allowed: Vec<usize> = if slots[i].pinned {
            vec![slots[i].pinned_index.min(m - 1)]
        } else {
            (0..m).collect()
        };

        if i == 0 {
            for &j in &allowed {
                let span = analyzed[0].get(j).map(|s| s.fret_span).unwrap_or(0.0);
                row_dp[j] = span * 0.4;
            }
            dp.push(row_dp);
            back.push(row_back);
            continue;
        }

        let prev_m = slots[i - 1].candidates.len().max(1);
        let prev_allowed: Vec<usize> = if slots[i - 1].pinned {
            vec![slots[i - 1].pinned_index.min(prev_m - 1)]
        } else {
            (0..prev_m).collect()
        };

        for &j in &allowed {
            let Some(curr_stats) = analyzed[i].get(j) else {
                continue;
            };
            for &k in &prev_allowed {
                let Some(prev_stats) = analyzed[i - 1].get(k) else {
                    continue;
                };
                let cost = dp[i - 1][k] + transition_cost(prev_stats, curr_stats);
                if cost < row_dp[j] {
                    row_dp[j] = cost;
                    row_back[j] = k;
                }
            }
        }

        dp.push(row_dp);
        back.push(row_back);
    }

    let mut best_last = 0usize;
    let mut min_final = f64::INFINITY;
    for (j, &val) in dp[n - 1].iter().enumerate() {
        if val < min_final {
            min_final = val;
            best_last = j;
        }
    }

    let mut chosen = vec![0usize; n];
    chosen[n - 1] = best_last;
    for i in (1..n).rev() {
        chosen[i - 1] = back[i][chosen[i]];
    }

    Ok(chosen)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn computes_smooth_voice_leading_and_respects_pinned_slots() {
        let std_midis = vec![40, 45, 50, 55, 59, 64]; // E2 A2 D3 G3 B3 E4
        let slots = vec![
            ChordSlotInput {
                pinned: true,
                pinned_index: 1,
                candidates: vec![
                    VoicingCandidate { frets: vec![-1, 3, 1, 3, 4, -1], base_fret: 1 },
                    VoicingCandidate { frets: vec![1, 1, 3, 1, 2, 1], base_fret: 3 },
                ],
            },
            ChordSlotInput {
                pinned: false,
                pinned_index: 0,
                candidates: vec![
                    VoicingCandidate { frets: vec![1, 3, 1, 2, 1, 1], base_fret: 1 },
                    VoicingCandidate { frets: vec![-1, 1, 1, 3, 2, 3], base_fret: 3 },
                ],
            },
        ];

        let chosen = compute_voicings(slots, std_midis).expect("viterbi pass should succeed");
        assert_eq!(chosen.len(), 2);
        assert_eq!(chosen[0], 1); // Pinned slot preserved
        assert_eq!(chosen[1], 1); // Picks fret-3 F7 closer to fret-3 Cm7
    }
}
