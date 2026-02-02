use crate::aws;

#[tauri::command]
pub async fn list_aws_profiles() -> Result<Vec<String>, String> {
    aws::list_profiles()
}
