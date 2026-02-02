use crate::models::FavoriteQueue;
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

fn get_favorites_path(app: &AppHandle) -> Result<PathBuf, String> {
    let app_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to get app data dir: {}", e))?;

    fs::create_dir_all(&app_dir)
        .map_err(|e| format!("Failed to create app data dir: {}", e))?;

    Ok(app_dir.join("favorites.json"))
}

pub fn load_favorites(app: &AppHandle) -> Result<Vec<FavoriteQueue>, String> {
    let path = get_favorites_path(app)?;

    if !path.exists() {
        return Ok(vec![]);
    }

    let contents = fs::read_to_string(&path)
        .map_err(|e| format!("Failed to read favorites file: {}", e))?;

    serde_json::from_str(&contents)
        .map_err(|e| format!("Failed to parse favorites: {}", e))
}

pub fn save_favorites(
    app: &AppHandle,
    favorites: &[FavoriteQueue],
) -> Result<(), String> {
    let path = get_favorites_path(app)?;

    let contents = serde_json::to_string_pretty(favorites)
        .map_err(|e| format!("Failed to serialize favorites: {}", e))?;

    fs::write(&path, contents)
        .map_err(|e| format!("Failed to write favorites file: {}", e))?;

    Ok(())
}
