use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QueueInfo {
    pub name: String,
    pub url: String,
    pub region: String,
    pub arn: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QueueStats {
    pub approximate_messages: i32,
    pub approximate_messages_not_visible: i32,
    pub approximate_messages_delayed: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FavoriteQueue {
    pub name: String,
    pub url: String,
    pub region: String,
    pub profile: String,
}
