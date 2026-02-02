use crate::models::QueueInfo;
use aws_sdk_sqs::Client;

pub async fn list_queues(client: &Client, region: &str) -> Result<Vec<QueueInfo>, String> {
    let response = client
        .list_queues()
        .send()
        .await
        .map_err(|e| format!("Failed to list queues: {}", e))?;

    let queue_urls = response.queue_urls();
    let mut queues = Vec::new();

    for url in queue_urls {
        let name = url
            .rsplit('/')
            .next()
            .unwrap_or("unknown")
            .to_string();

        // Get queue ARN
        let attrs = client
            .get_queue_attributes()
            .queue_url(url)
            .attribute_names(aws_sdk_sqs::types::QueueAttributeName::QueueArn)
            .send()
            .await
            .map_err(|e| format!("Failed to get queue attributes: {}", e))?;

        let arn = attrs
            .attributes()
            .and_then(|a| a.get(&aws_sdk_sqs::types::QueueAttributeName::QueueArn))
            .map(|s| s.to_string())
            .unwrap_or_default();

        queues.push(QueueInfo {
            name,
            url: url.to_string(),
            region: region.to_string(),
            arn,
        });
    }

    Ok(queues)
}
