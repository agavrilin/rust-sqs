use crate::models::{QueueInfo, QueueStats, SqsMessage};
use aws_sdk_sqs::Client;

pub async fn list_queues(client: &Client, region: &str) -> Result<Vec<QueueInfo>, String> {
    println!("Attempting to list queues in region: {}", region);

    let response = client
        .list_queues()
        .send()
        .await
        .map_err(|e| {
            println!("Error listing queues: {:?}", e);
            format!("Failed to list queues: {} - Error details: {:?}", e, e)
        })?;

    println!("Successfully listed queues");

    let queue_urls = response.queue_urls();
    println!("Queue URLs: {:?}", queue_urls);
    println!("Number of queues: {}", queue_urls.len());

    let mut queues = Vec::new();

    for url in queue_urls {
        let name = url
            .rsplit('/')
            .next()
            .unwrap_or("unknown")
            .to_string();

        // Try to get queue ARN (optional - don't fail if this doesn't work)
        let arn = match client
            .get_queue_attributes()
            .queue_url(url)
            .attribute_names(aws_sdk_sqs::types::QueueAttributeName::QueueArn)
            .send()
            .await
        {
            Ok(attrs) => attrs
                .attributes()
                .and_then(|a| a.get(&aws_sdk_sqs::types::QueueAttributeName::QueueArn))
                .map(|s| s.to_string())
                .unwrap_or_default(),
            Err(e) => {
                println!("Warning: Could not get ARN for queue {}: {}", name, e);
                String::new() // Use empty string if we can't get the ARN
            }
        };

        queues.push(QueueInfo {
            name,
            url: url.to_string(),
            region: region.to_string(),
            arn,
        });
    }

    println!("Returning {} queues: {:?}", queues.len(), queues);
    Ok(queues)
}

pub async fn receive_messages(
    client: &Client,
    queue_url: &str,
    max_messages: i32,
    wait_time_seconds: i32,
) -> Result<Vec<SqsMessage>, String> {
    let response = client
        .receive_message()
        .queue_url(queue_url)
        .max_number_of_messages(max_messages)
        .wait_time_seconds(wait_time_seconds)
        .attribute_names(aws_sdk_sqs::types::QueueAttributeName::All)
        .message_attribute_names("All")
        .send()
        .await
        .map_err(|e| format!("Failed to receive messages: {}", e))?;

    let messages = response
        .messages()
        .iter()
        .filter_map(|msg| {
            Some(SqsMessage {
                message_id: msg.message_id()?.to_string(),
                body: msg.body()?.to_string(),
                receipt_handle: msg.receipt_handle()?.to_string(),
                attributes: msg
                    .attributes()
                    .map(|attrs| {
                        attrs
                            .iter()
                            .map(|(k, v)| (format!("{:?}", k), v.clone()))
                            .collect()
                    })
                    .unwrap_or_default(),
                message_attributes: msg
                    .message_attributes()
                    .map(|attrs| {
                        attrs
                            .iter()
                            .map(|(k, v)| {
                                (
                                    k.clone(),
                                    v.string_value()
                                        .unwrap_or_default()
                                        .to_string(),
                                )
                            })
                            .collect()
                    })
                    .unwrap_or_default(),
                sent_timestamp: msg
                    .attributes()
                    .and_then(|a| {
                        a.get(&aws_sdk_sqs::types::MessageSystemAttributeName::SentTimestamp)
                    })
                    .and_then(|t| t.parse::<i64>().ok())
                    .unwrap_or(0),
            })
        })
        .collect();

    Ok(messages)
}

pub async fn get_queue_stats(
    client: &Client,
    queue_url: &str,
) -> Result<QueueStats, String> {
    let response = client
        .get_queue_attributes()
        .queue_url(queue_url)
        .attribute_names(aws_sdk_sqs::types::QueueAttributeName::ApproximateNumberOfMessages)
        .attribute_names(aws_sdk_sqs::types::QueueAttributeName::ApproximateNumberOfMessagesNotVisible)
        .attribute_names(aws_sdk_sqs::types::QueueAttributeName::ApproximateNumberOfMessagesDelayed)
        .send()
        .await
        .map_err(|e| format!("Failed to get queue attributes: {}", e))?;

    let empty_map = std::collections::HashMap::new();
    let attrs = response.attributes().unwrap_or(&empty_map);

    let stats = QueueStats {
        approximate_messages: attrs
            .get(&aws_sdk_sqs::types::QueueAttributeName::ApproximateNumberOfMessages)
            .and_then(|v| v.parse().ok())
            .unwrap_or(0),
        approximate_messages_not_visible: attrs
            .get(&aws_sdk_sqs::types::QueueAttributeName::ApproximateNumberOfMessagesNotVisible)
            .and_then(|v| v.parse().ok())
            .unwrap_or(0),
        approximate_messages_delayed: attrs
            .get(&aws_sdk_sqs::types::QueueAttributeName::ApproximateNumberOfMessagesDelayed)
            .and_then(|v| v.parse().ok())
            .unwrap_or(0),
    };

    Ok(stats)
}
