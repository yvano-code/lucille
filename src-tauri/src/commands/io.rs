use std::fs;
use tauri::AppHandle;
use tauri_plugin_dialog::{DialogExt, FilePath};

use crate::state::atomic_write;

fn file_path_to_pathbuf(fp: FilePath) -> Result<std::path::PathBuf, String> {
    fp.into_path()
        .map_err(|e| format!("Selected path is not a filesystem path: {e}"))
}

#[tauri::command]
pub fn export_json_dialog(
    app: AppHandle,
    default_filename: String,
    json_content: String,
) -> Result<bool, String> {
    let selected = app
        .dialog()
        .file()
        .add_filter("Lucille Chart JSON", &["json"])
        .set_file_name(&default_filename)
        .blocking_save_file();

    match selected {
        Some(fp) => {
            let path = file_path_to_pathbuf(fp)?;
            atomic_write(&path, json_content.as_bytes())?;
            Ok(true)
        }
        None => Ok(false),
    }
}

#[tauri::command]
pub fn import_json_dialog(app: AppHandle) -> Result<Option<String>, String> {
    let selected = app
        .dialog()
        .file()
        .add_filter("Lucille Chart JSON", &["json"])
        .blocking_pick_file();

    match selected {
        Some(fp) => {
            let path = file_path_to_pathbuf(fp)?;
            let content =
                fs::read_to_string(&path).map_err(|e| format!("Failed to read JSON file: {e}"))?;
            Ok(Some(content))
        }
        None => Ok(None),
    }
}

#[tauri::command]
pub fn export_png_dialog(
    app: AppHandle,
    default_filename: String,
    png_bytes: Vec<u8>,
) -> Result<bool, String> {
    let selected = app
        .dialog()
        .file()
        .add_filter("PNG Image", &["png"])
        .set_file_name(&default_filename)
        .blocking_save_file();

    match selected {
        Some(fp) => {
            let path = file_path_to_pathbuf(fp)?;
            atomic_write(&path, &png_bytes)?;
            Ok(true)
        }
        None => Ok(false),
    }
}
