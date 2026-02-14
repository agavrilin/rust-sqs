use crate::aws;
use crate::models::SqsMessage;

#[tauri::command]
pub async fn receive_messages(
    profile: String,
    region: String,
    queue_url: String,
    max_messages: i32,
    wait_time: i32,
    visibility_timeout: i32,
) -> Result<Vec<SqsMessage>, String> {
    let client = aws::create_sqs_client(&profile, &region).await?;
    aws::receive_messages(&client, &queue_url, max_messages, wait_time, visibility_timeout).await
}
