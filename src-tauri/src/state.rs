use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager};

pub fn resolve_data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app data dir: {e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create app data dir: {e}"))?;
    Ok(dir)
}

pub fn charts_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = resolve_data_dir(app)?.join("charts");
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create charts dir: {e}"))?;
    Ok(dir)
}

pub fn sanitize_id(id: &str) -> Result<String, String> {
    let trimmed = id.trim();
    if trimmed.is_empty()
        || trimmed.contains("..")
        || trimmed.contains('/')
        || trimmed.contains('\\')
    {
        return Err("Invalid chart identifier".to_string());
    }
    if !trimmed
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
    {
        return Err("Chart identifier contains unsupported characters".to_string());
    }
    Ok(trimmed.to_string())
}

pub fn atomic_write(target: &Path, contents: &[u8]) -> Result<(), String> {
    if let Some(parent) = target.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create parent directory: {e}"))?;
    }
    let tmp_path = target.with_extension("tmp");
    {
        let mut file = fs::File::create(&tmp_path)
            .map_err(|e| format!("Failed to create temp file: {e}"))?;
        file.write_all(contents)
            .map_err(|e| format!("Failed to write temp file: {e}"))?;
        file.sync_all()
            .map_err(|e| format!("Failed to sync temp file: {e}"))?;
    }
    fs::rename(&tmp_path, target).map_err(|e| format!("Failed to finalize atomic write: {e}"))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::sanitize_id;

    #[test]
    fn rejects_path_traversal_ids() {
        assert!(sanitize_id("../etc/passwd").is_err());
        assert!(sanitize_id("a/b").is_err());
        assert!(sanitize_id("").is_err());
        assert_eq!(sanitize_id("proj-autumn-leaves").unwrap(), "proj-autumn-leaves");
    }
}
