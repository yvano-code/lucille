use std::fs;
use tauri::AppHandle;

use crate::state::{atomic_write, charts_dir, resolve_data_dir, sanitize_id};

#[tauri::command]
pub fn load_library_index(app: AppHandle) -> Result<Option<String>, String> {
    let path = resolve_data_dir(&app)?.join("library_index.json");
    if !path.exists() {
        return Ok(None);
    }
    let contents =
        fs::read_to_string(&path).map_err(|e| format!("Failed to read library index: {e}"))?;
    Ok(Some(contents))
}

#[tauri::command]
pub fn save_library_index(app: AppHandle, index_json: String) -> Result<(), String> {
    let path = resolve_data_dir(&app)?.join("library_index.json");
    atomic_write(&path, index_json.as_bytes())
}

#[tauri::command]
pub fn load_chart(app: AppHandle, chart_id: String) -> Result<Option<String>, String> {
    let safe_id = sanitize_id(&chart_id)?;
    let path = charts_dir(&app)?.join(format!("{safe_id}.lucille.json"));
    if !path.exists() {
        return Ok(None);
    }
    let contents = fs::read_to_string(&path).map_err(|e| format!("Failed to read chart: {e}"))?;
    Ok(Some(contents))
}

#[tauri::command]
pub fn save_chart(app: AppHandle, chart_id: String, chart_json: String) -> Result<(), String> {
    let safe_id = sanitize_id(&chart_id)?;
    let path = charts_dir(&app)?.join(format!("{safe_id}.lucille.json"));
    atomic_write(&path, chart_json.as_bytes())
}

#[tauri::command]
pub fn delete_chart(app: AppHandle, chart_id: String) -> Result<(), String> {
    let safe_id = sanitize_id(&chart_id)?;
    let path = charts_dir(&app)?.join(format!("{safe_id}.lucille.json"));
    if path.exists() {
        fs::remove_file(&path).map_err(|e| format!("Failed to delete chart: {e}"))?;
    }
    Ok(())
}
