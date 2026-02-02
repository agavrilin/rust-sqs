use crate::favorites;
use crate::models::FavoriteQueue;
use tauri::AppHandle;

#[tauri::command]
pub fn load_favorites(app: AppHandle) -> Result<Vec<FavoriteQueue>, String> {
    favorites::load_favorites(&app)
}

#[tauri::command]
pub fn save_favorite_queue(
    app: AppHandle,
    queue: FavoriteQueue,
) -> Result<(), String> {
    let mut favorites = favorites::load_favorites(&app).unwrap_or_default();

    // Avoid duplicates
    if !favorites.iter().any(|f| f.url == queue.url) {
        favorites.push(queue);
        favorites::save_favorites(&app, &favorites)?;
    }

    Ok(())
}

#[tauri::command]
pub fn remove_favorite(app: AppHandle, queue_url: String) -> Result<(), String> {
    let mut favorites = favorites::load_favorites(&app).unwrap_or_default();
    favorites.retain(|f| f.url != queue_url);
    favorites::save_favorites(&app, &favorites)
}
