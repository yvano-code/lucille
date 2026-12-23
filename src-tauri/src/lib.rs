mod commands;
mod state;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(commands::tuner::TunerState::default())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            commands::library::load_library_index,
            commands::library::save_library_index,
            commands::library::load_chart,
            commands::library::save_chart,
            commands::library::delete_chart,
            commands::io::export_json_dialog,
            commands::io::import_json_dialog,
            commands::io::export_png_dialog,
            commands::theory::compute_voicings,
            commands::ollama::clean_transcript_ollama,
            commands::tuner::start_tuner,
            commands::tuner::update_tuner_dsp,
            commands::tuner::stop_tuner,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Lucille Tauri application");
}
