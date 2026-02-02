mod models;
mod aws;
mod commands;
mod favorites;

use commands::{
    list_aws_profiles,
    list_queues,
    get_queue_attributes,
    receive_messages,
    load_favorites,
    save_favorite_queue,
    remove_favorite
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            list_aws_profiles,
            list_queues,
            get_queue_attributes,
            receive_messages,
            load_favorites,
            save_favorite_queue,
            remove_favorite,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
