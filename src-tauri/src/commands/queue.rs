use crate::aws;
use crate::models::QueueInfo;

#[tauri::command]
pub async fn list_queues(profile: String, region: String) -> Result<Vec<QueueInfo>, String> {
    let client = aws::create_sqs_client(&profile, &region).await?;
    aws::list_queues(&client, &region).await
}
