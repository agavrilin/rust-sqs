use crate::aws;
use crate::models::{QueueInfo, QueueStats};

#[tauri::command]
pub async fn list_queues(profile: String, region: String) -> Result<Vec<QueueInfo>, String> {
    let client = aws::create_sqs_client(&profile, &region).await?;
    aws::list_queues(&client, &region).await
}

#[tauri::command]
pub async fn get_queue_attributes(
    profile: String,
    region: String,
    queue_url: String,
) -> Result<QueueStats, String> {
    let client = aws::create_sqs_client(&profile, &region).await?;
    aws::get_queue_stats(&client, &queue_url).await
}
