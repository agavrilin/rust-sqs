use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SqsMessage {
    pub message_id: String,
    pub body: String,
    pub receipt_handle: String,
    pub attributes: HashMap<String, String>,
    pub message_attributes: HashMap<String, String>,
    pub sent_timestamp: i64,
}
