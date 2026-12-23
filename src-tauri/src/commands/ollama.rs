use serde::{Deserialize, Serialize};
use std::io::{Read, Write};
use std::net::TcpStream;
use std::time::Duration;

#[derive(Debug, Serialize)]
struct OllamaGenerateRequest<'a> {
    model: &'a str,
    prompt: &'a str,
    format: &'a str,
    stream: bool,
}

#[derive(Debug, Deserialize)]
struct OllamaGenerateResponse {
    response: Option<String>,
}

fn decode_chunked_body(raw: &str) -> String {
    let mut out = String::new();
    let mut rest = raw;
    loop {
        let Some((len_line, after_len)) = rest.split_once("\r\n") else {
            break;
        };
        let hex = len_line.split(';').next().unwrap_or("").trim();
        let Ok(chunk_len) = usize::from_str_radix(hex, 16) else {
            return raw.to_string();
        };
        if chunk_len == 0 {
            break;
        }
        if after_len.len() < chunk_len {
            out.push_str(after_len);
            break;
        }
        out.push_str(&after_len[..chunk_len]);
        rest = after_len[chunk_len..].strip_prefix("\r\n").unwrap_or("");
    }
    out
}

/// Strictly loopback HTTP bridge to local Ollama (port 11434) to bypass WebView CORS
/// without adding external TLS/HTTP runtime bloat (TRD Section 3.5 & 3.11.3).
#[tauri::command]
pub fn clean_transcript_ollama(
    raw_text: String,
    model: Option<String>,
    port: Option<u16>,
) -> Result<String, String> {
    let target_port = port.unwrap_or(11434);
    let addr = format!("127.0.0.1:{target_port}");
    let model_name = model.unwrap_or_else(|| "llama3.2".to_string());

    let prompt = format!(
        "Clean this raw guitar chord transcript into structured sections and barlines.\n\
         Return JSON with shape {{\"sections\":[{{\"label\":\"A Section\",\"lines\":[\"| Cm7 | F7 | Bbmaj7 |\"]}}]}} only.\n\
         Do not invent chords; fix obvious typos in chord symbols and preserve lyrics if present.\n\n{}",
        raw_text
    );

    let body = serde_json::to_string(&OllamaGenerateRequest {
        model: &model_name,
        prompt: &prompt,
        format: "json",
        stream: false,
    })
    .map_err(|e| format!("Failed to serialize Ollama payload: {e}"))?;

    let mut stream = TcpStream::connect_timeout(
        &addr
            .parse()
            .map_err(|e| format!("Invalid loopback address: {e}"))?,
        Duration::from_secs(3),
    )
    .map_err(|e| format!("Ollama unreachable on {addr}: {e}"))?;

    stream
        .set_read_timeout(Some(Duration::from_secs(15)))
        .map_err(|e| format!("Failed to set read timeout: {e}"))?;
    stream
        .set_write_timeout(Some(Duration::from_secs(5)))
        .map_err(|e| format!("Failed to set write timeout: {e}"))?;

    let request = format!(
        "POST /api/generate HTTP/1.1\r\n\
         Host: {addr}\r\n\
         Content-Type: application/json\r\n\
         Content-Length: {}\r\n\
         Connection: close\r\n\r\n\
         {body}",
        body.len()
    );

    stream
        .write_all(request.as_bytes())
        .map_err(|e| format!("Failed to write to Ollama: {e}"))?;

    let mut response_raw = String::new();
    stream
        .read_to_string(&mut response_raw)
        .map_err(|e| format!("Failed to read Ollama response: {e}"))?;

    let Some((headers, body_part)) = response_raw.split_once("\r\n\r\n") else {
        return Err("Malformed HTTP response from Ollama".to_string());
    };

    let status_line = headers.lines().next().unwrap_or("");
    if !status_line.contains(" 200 ") {
        return Err(format!("Ollama returned error status: {status_line}"));
    }

    let decoded = if headers
        .to_ascii_lowercase()
        .contains("transfer-encoding: chunked")
    {
        decode_chunked_body(body_part)
    } else {
        body_part.to_string()
    };

    let parsed: OllamaGenerateResponse = serde_json::from_str(&decoded)
        .map_err(|e| format!("Invalid JSON from Ollama generate endpoint: {e}"))?;

    parsed
        .response
        .ok_or_else(|| "Ollama response did not include 'response' field".to_string())
}
