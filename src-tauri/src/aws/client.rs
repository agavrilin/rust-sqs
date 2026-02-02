use aws_config::BehaviorVersion;
use aws_sdk_sqs::Client;

pub async fn create_sqs_client(profile: &str, region: &str) -> Result<Client, String> {
    println!("Creating SQS client with profile: {}, region: {}", profile, region);

    let config = aws_config::defaults(BehaviorVersion::v2023_11_09())
        .profile_name(profile)
        .region(aws_config::Region::new(region.to_string()))
        .load()
        .await;

    println!("Config loaded successfully");
    Ok(Client::new(&config))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn test_create_sqs_client_returns_client() {
        // This test verifies client creation compiles
        // Actual AWS calls would need valid credentials
        let result = create_sqs_client("default", "us-east-1").await;
        assert!(result.is_ok());
    }
}
