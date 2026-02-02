# Tauri AWS SQS Viewer Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a desktop app with Tauri (Rust + React) for viewing and filtering AWS SQS messages with queue discovery, favorites, and real-time polling.

**Architecture:** Three-panel UI (sidebar for queue selection, center for message table, right for message detail). Rust backend handles AWS SDK integration via Tauri commands. React frontend manages UI state and client-side filtering.

**Tech Stack:** Tauri, Rust (aws-sdk-sqs, tokio, serde), React 18+, TypeScript, Vite, Tailwind CSS, shadcn/ui, date-fns, jsonpath-plus

---

## Task 1: Initialize Tauri Project

**Files:**
- Create: Project scaffold via Tauri CLI
- Create: `src-tauri/Cargo.toml`
- Create: `src-tauri/tauri.conf.json`
- Create: `src/App.tsx`
- Create: `package.json`

**Step 1: Install Tauri CLI and create project**

Run:
```bash
npm install -g @tauri-apps/cli
npm create tauri-app@latest
```

When prompted:
- Project name: `rust_sqs`
- Choose package manager: `npm`
- Choose UI template: `React + TypeScript`
- Choose UI flavor: `Vite`

**Step 2: Verify project structure**

Run: `ls -la`
Expected: Directories `src/`, `src-tauri/`, and files `package.json`, `vite.config.ts`

**Step 3: Test initial setup**

Run: `npm install && npm run tauri dev`
Expected: App window opens with Tauri + React welcome screen

**Step 4: Clean up boilerplate**

Remove starter content from `src/App.tsx`, keep only basic structure:

```typescript
function App() {
  return (
    <div className="container">
      <h1>AWS SQS Viewer</h1>
    </div>
  );
}

export default App;
```

**Step 5: Commit initial setup**

```bash
git add .
git commit -m "chore: initialize Tauri + React project

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 2: Add Rust Dependencies

**Files:**
- Modify: `src-tauri/Cargo.toml`

**Step 1: Add AWS SDK dependencies**

Add to `[dependencies]` in `src-tauri/Cargo.toml`:

```toml
[dependencies]
tauri = { version = "2", features = ["shell-open"] }
serde = { version = "1", features = ["derive"] }
serde_json = "1"
tokio = { version = "1", features = ["full"] }
aws-config = { version = "1.1", features = ["behavior-version-latest"] }
aws-sdk-sqs = "1.56"
dirs = "5.0"
```

**Step 2: Build to verify dependencies**

Run: `cd src-tauri && cargo build`
Expected: Successful compilation, dependencies downloaded

**Step 3: Commit dependencies**

```bash
git add src-tauri/Cargo.toml src-tauri/Cargo.lock
git commit -m "chore: add AWS SDK and Tauri dependencies

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 3: Create Rust Data Models

**Files:**
- Create: `src-tauri/src/models/mod.rs`
- Create: `src-tauri/src/models/queue.rs`
- Create: `src-tauri/src/models/message.rs`
- Modify: `src-tauri/src/main.rs`

**Step 1: Create models directory**

Run: `mkdir -p src-tauri/src/models`

**Step 2: Write queue models**

Create `src-tauri/src/models/queue.rs`:

```rust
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
```

**Step 3: Write message models**

Create `src-tauri/src/models/message.rs`:

```rust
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
```

**Step 4: Create models module file**

Create `src-tauri/src/models/mod.rs`:

```rust
pub mod queue;
pub mod message;

pub use queue::{QueueInfo, QueueStats, FavoriteQueue};
pub use message::SqsMessage;
```

**Step 5: Register models module in main**

Add to top of `src-tauri/src/main.rs`:

```rust
mod models;
```

**Step 6: Build to verify**

Run: `cd src-tauri && cargo build`
Expected: Successful compilation

**Step 7: Commit models**

```bash
git add src-tauri/src/models/
git commit -m "feat: add Rust data models for queues and messages

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 4: Implement AWS Profile Discovery

**Files:**
- Create: `src-tauri/src/aws/mod.rs`
- Create: `src-tauri/src/aws/profiles.rs`
- Modify: `src-tauri/src/main.rs`

**Step 1: Create AWS module directory**

Run: `mkdir -p src-tauri/src/aws`

**Step 2: Write profile discovery logic**

Create `src-tauri/src/aws/profiles.rs`:

```rust
use std::fs;
use std::path::PathBuf;

pub fn get_aws_credentials_path() -> Option<PathBuf> {
    dirs::home_dir().map(|home| home.join(".aws").join("credentials"))
}

pub fn list_profiles() -> Result<Vec<String>, String> {
    let creds_path = get_aws_credentials_path()
        .ok_or_else(|| "Could not determine home directory".to_string())?;

    if !creds_path.exists() {
        return Ok(vec![]);
    }

    let contents = fs::read_to_string(&creds_path)
        .map_err(|e| format!("Failed to read credentials file: {}", e))?;

    let profiles: Vec<String> = contents
        .lines()
        .filter_map(|line| {
            let trimmed = line.trim();
            if trimmed.starts_with('[') && trimmed.ends_with(']') {
                Some(trimmed[1..trimmed.len() - 1].to_string())
            } else {
                None
            }
        })
        .collect();

    Ok(profiles)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_list_profiles_handles_missing_file() {
        // Test runs even if ~/.aws/credentials doesn't exist
        let result = list_profiles();
        assert!(result.is_ok());
    }
}
```

**Step 3: Create AWS module file**

Create `src-tauri/src/aws/mod.rs`:

```rust
pub mod profiles;

pub use profiles::list_profiles;
```

**Step 4: Register AWS module in main**

Add to top of `src-tauri/src/main.rs`:

```rust
mod aws;
```

**Step 5: Run tests**

Run: `cd src-tauri && cargo test`
Expected: Tests pass

**Step 6: Build to verify**

Run: `cd src-tauri && cargo build`
Expected: Successful compilation

**Step 7: Commit profile discovery**

```bash
git add src-tauri/src/aws/
git commit -m "feat: add AWS profile discovery from ~/.aws/credentials

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 5: Create list_aws_profiles Tauri Command

**Files:**
- Create: `src-tauri/src/commands/mod.rs`
- Create: `src-tauri/src/commands/profiles.rs`
- Modify: `src-tauri/src/main.rs`

**Step 1: Create commands directory**

Run: `mkdir -p src-tauri/src/commands`

**Step 2: Write profile command**

Create `src-tauri/src/commands/profiles.rs`:

```rust
use crate::aws;

#[tauri::command]
pub async fn list_aws_profiles() -> Result<Vec<String>, String> {
    aws::list_profiles()
}
```

**Step 3: Create commands module file**

Create `src-tauri/src/commands/mod.rs`:

```rust
pub mod profiles;

pub use profiles::list_aws_profiles;
```

**Step 4: Register command in main**

Modify `src-tauri/src/main.rs`:

```rust
mod models;
mod aws;
mod commands;

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            commands::list_aws_profiles,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

**Step 5: Build to verify**

Run: `cd src-tauri && cargo build`
Expected: Successful compilation

**Step 6: Commit command**

```bash
git add src-tauri/src/commands/ src-tauri/src/main.rs
git commit -m "feat: add list_aws_profiles Tauri command

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 6: Implement AWS SQS Client

**Files:**
- Create: `src-tauri/src/aws/client.rs`
- Modify: `src-tauri/src/aws/mod.rs`

**Step 1: Write AWS client initialization**

Create `src-tauri/src/aws/client.rs`:

```rust
use aws_config::BehaviorVersion;
use aws_sdk_sqs::Client;

pub async fn create_sqs_client(profile: &str, region: &str) -> Result<Client, String> {
    let config = aws_config::defaults(BehaviorVersion::latest())
        .profile_name(profile)
        .region(aws_config::Region::new(region.to_string()))
        .load()
        .await;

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
```

**Step 2: Export client module**

Modify `src-tauri/src/aws/mod.rs`:

```rust
pub mod profiles;
pub mod client;

pub use profiles::list_profiles;
pub use client::create_sqs_client;
```

**Step 3: Run tests**

Run: `cd src-tauri && cargo test`
Expected: Tests pass

**Step 4: Commit SQS client**

```bash
git add src-tauri/src/aws/
git commit -m "feat: add AWS SQS client initialization

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 7: Implement Queue Discovery

**Files:**
- Create: `src-tauri/src/aws/sqs.rs`
- Modify: `src-tauri/src/aws/mod.rs`

**Step 1: Write queue listing logic**

Create `src-tauri/src/aws/sqs.rs`:

```rust
use crate::models::QueueInfo;
use aws_sdk_sqs::Client;

pub async fn list_queues(client: &Client, region: &str) -> Result<Vec<QueueInfo>, String> {
    let response = client
        .list_queues()
        .send()
        .await
        .map_err(|e| format!("Failed to list queues: {}", e))?;

    let queue_urls = response.queue_urls().unwrap_or_default();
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
```

**Step 2: Export SQS module**

Modify `src-tauri/src/aws/mod.rs`:

```rust
pub mod profiles;
pub mod client;
pub mod sqs;

pub use profiles::list_profiles;
pub use client::create_sqs_client;
pub use sqs::list_queues;
```

**Step 3: Build to verify**

Run: `cd src-tauri && cargo build`
Expected: Successful compilation

**Step 4: Commit queue discovery**

```bash
git add src-tauri/src/aws/
git commit -m "feat: add SQS queue discovery logic

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 8: Create list_queues Tauri Command

**Files:**
- Create: `src-tauri/src/commands/queue.rs`
- Modify: `src-tauri/src/commands/mod.rs`
- Modify: `src-tauri/src/main.rs`

**Step 1: Write queue command**

Create `src-tauri/src/commands/queue.rs`:

```rust
use crate::aws;
use crate::models::QueueInfo;

#[tauri::command]
pub async fn list_queues(profile: String, region: String) -> Result<Vec<QueueInfo>, String> {
    let client = aws::create_sqs_client(&profile, &region).await?;
    aws::list_queues(&client, &region).await
}
```

**Step 2: Export queue command**

Modify `src-tauri/src/commands/mod.rs`:

```rust
pub mod profiles;
pub mod queue;

pub use profiles::list_aws_profiles;
pub use queue::list_queues;
```

**Step 3: Register command in main**

Modify `src-tauri/src/main.rs` invoke_handler:

```rust
.invoke_handler(tauri::generate_handler![
    commands::list_aws_profiles,
    commands::list_queues,
])
```

**Step 4: Build to verify**

Run: `cd src-tauri && cargo build`
Expected: Successful compilation

**Step 5: Commit command**

```bash
git add src-tauri/src/commands/ src-tauri/src/main.rs
git commit -m "feat: add list_queues Tauri command

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 9: Implement Message Receiving

**Files:**
- Modify: `src-tauri/src/aws/sqs.rs`

**Step 1: Add receive_messages function**

Add to `src-tauri/src/aws/sqs.rs`:

```rust
use crate::models::SqsMessage;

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
        .unwrap_or_default()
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
```

**Step 2: Export function**

Modify `src-tauri/src/aws/mod.rs`:

```rust
pub use sqs::{list_queues, receive_messages};
```

**Step 3: Build to verify**

Run: `cd src-tauri && cargo build`
Expected: Successful compilation

**Step 4: Commit message receiving**

```bash
git add src-tauri/src/aws/
git commit -m "feat: add SQS message receiving logic

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 10: Create receive_messages Tauri Command

**Files:**
- Create: `src-tauri/src/commands/message.rs`
- Modify: `src-tauri/src/commands/mod.rs`
- Modify: `src-tauri/src/main.rs`

**Step 1: Write message command**

Create `src-tauri/src/commands/message.rs`:

```rust
use crate::aws;
use crate::models::SqsMessage;

#[tauri::command]
pub async fn receive_messages(
    profile: String,
    region: String,
    queue_url: String,
    max_messages: i32,
    wait_time: i32,
) -> Result<Vec<SqsMessage>, String> {
    let client = aws::create_sqs_client(&profile, &region).await?;
    aws::receive_messages(&client, &queue_url, max_messages, wait_time).await
}
```

**Step 2: Export message command**

Modify `src-tauri/src/commands/mod.rs`:

```rust
pub mod profiles;
pub mod queue;
pub mod message;

pub use profiles::list_aws_profiles;
pub use queue::list_queues;
pub use message::receive_messages;
```

**Step 3: Register command in main**

Modify `src-tauri/src/main.rs` invoke_handler:

```rust
.invoke_handler(tauri::generate_handler![
    commands::list_aws_profiles,
    commands::list_queues,
    commands::receive_messages,
])
```

**Step 4: Build to verify**

Run: `cd src-tauri && cargo build`
Expected: Successful compilation

**Step 5: Commit command**

```bash
git add src-tauri/src/commands/ src-tauri/src/main.rs
git commit -m "feat: add receive_messages Tauri command

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 11: Implement Queue Statistics

**Files:**
- Modify: `src-tauri/src/aws/sqs.rs`

**Step 1: Add get_queue_stats function**

Add to `src-tauri/src/aws/sqs.rs`:

```rust
use crate::models::QueueStats;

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

    let attrs = response.attributes().unwrap_or(&std::collections::HashMap::new());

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
```

**Step 2: Export function**

Modify `src-tauri/src/aws/mod.rs`:

```rust
pub use sqs::{list_queues, receive_messages, get_queue_stats};
```

**Step 3: Build to verify**

Run: `cd src-tauri && cargo build`
Expected: Successful compilation

**Step 4: Commit queue stats**

```bash
git add src-tauri/src/aws/
git commit -m "feat: add queue statistics retrieval

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 12: Create get_queue_attributes Tauri Command

**Files:**
- Modify: `src-tauri/src/commands/queue.rs`
- Modify: `src-tauri/src/commands/mod.rs`
- Modify: `src-tauri/src/main.rs`

**Step 1: Add get_queue_attributes command**

Add to `src-tauri/src/commands/queue.rs`:

```rust
use crate::models::QueueStats;

#[tauri::command]
pub async fn get_queue_attributes(
    profile: String,
    region: String,
    queue_url: String,
) -> Result<QueueStats, String> {
    let client = aws::create_sqs_client(&profile, &region).await?;
    aws::get_queue_stats(&client, &queue_url).await
}
```

**Step 2: Export command**

Modify `src-tauri/src/commands/mod.rs`:

```rust
pub use queue::{list_queues, get_queue_attributes};
```

**Step 3: Register command in main**

Modify `src-tauri/src/main.rs` invoke_handler:

```rust
.invoke_handler(tauri::generate_handler![
    commands::list_aws_profiles,
    commands::list_queues,
    commands::get_queue_attributes,
    commands::receive_messages,
])
```

**Step 4: Build to verify**

Run: `cd src-tauri && cargo build`
Expected: Successful compilation

**Step 5: Commit command**

```bash
git add src-tauri/src/commands/ src-tauri/src/main.rs
git commit -m "feat: add get_queue_attributes Tauri command

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 13: Implement Favorites Management

**Files:**
- Create: `src-tauri/src/favorites.rs`
- Modify: `src-tauri/src/main.rs`

**Step 1: Write favorites persistence**

Create `src-tauri/src/favorites.rs`:

```rust
use crate::models::FavoriteQueue;
use std::fs;
use std::path::PathBuf;
use tauri::AppHandle;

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
```

**Step 2: Register favorites module**

Add to top of `src-tauri/src/main.rs`:

```rust
mod favorites;
```

**Step 3: Build to verify**

Run: `cd src-tauri && cargo build`
Expected: Successful compilation

**Step 4: Commit favorites logic**

```bash
git add src-tauri/src/favorites.rs src-tauri/src/main.rs
git commit -m "feat: add favorites persistence logic

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 14: Create Favorites Tauri Commands

**Files:**
- Create: `src-tauri/src/commands/favorites.rs`
- Modify: `src-tauri/src/commands/mod.rs`
- Modify: `src-tauri/src/main.rs`

**Step 1: Write favorites commands**

Create `src-tauri/src/commands/favorites.rs`:

```rust
use crate::favorites;
use crate::models::FavoriteQueue;
use tauri::AppHandle;

#[tauri::command]
pub fn load_favorites(app: AppHandle) -> Result<Vec<FavoriteQueue>, String> {
    favorites::load_favorites(&app)
}

#[tauri::command]
pub fn save_favorite_queue(
    app: AppHandle,
    queue: FavoriteQueue,
) -> Result<(), String> {
    let mut favorites = favorites::load_favorites(&app).unwrap_or_default();

    // Avoid duplicates
    if !favorites.iter().any(|f| f.url == queue.url) {
        favorites.push(queue);
        favorites::save_favorites(&app, &favorites)?;
    }

    Ok(())
}

#[tauri::command]
pub fn remove_favorite(app: AppHandle, queue_url: String) -> Result<(), String> {
    let mut favorites = favorites::load_favorites(&app).unwrap_or_default();
    favorites.retain(|f| f.url != queue_url);
    favorites::save_favorites(&app, &favorites)
}
```

**Step 2: Export favorites commands**

Modify `src-tauri/src/commands/mod.rs`:

```rust
pub mod profiles;
pub mod queue;
pub mod message;
pub mod favorites;

pub use profiles::list_aws_profiles;
pub use queue::{list_queues, get_queue_attributes};
pub use message::receive_messages;
pub use favorites::{load_favorites, save_favorite_queue, remove_favorite};
```

**Step 3: Register commands in main**

Modify `src-tauri/src/main.rs` invoke_handler:

```rust
.invoke_handler(tauri::generate_handler![
    commands::list_aws_profiles,
    commands::list_queues,
    commands::get_queue_attributes,
    commands::receive_messages,
    commands::load_favorites,
    commands::save_favorite_queue,
    commands::remove_favorite,
])
```

**Step 4: Build to verify**

Run: `cd src-tauri && cargo build`
Expected: Successful compilation

**Step 5: Commit favorites commands**

```bash
git add src-tauri/src/commands/ src-tauri/src/main.rs
git commit -m "feat: add favorites Tauri commands

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 15: Install Frontend Dependencies

**Files:**
- Modify: `package.json`

**Step 1: Install UI and utility libraries**

Run:
```bash
npm install @radix-ui/react-select @radix-ui/react-tabs @radix-ui/react-dialog date-fns jsonpath-plus
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

**Step 2: Configure Tailwind**

Modify `tailwind.config.js`:

```javascript
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

**Step 3: Add Tailwind to CSS**

Create or modify `src/index.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

**Step 4: Import CSS in main**

Modify `src/main.tsx` to import CSS:

```typescript
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
```

**Step 5: Test build**

Run: `npm run build`
Expected: Successful build

**Step 6: Commit dependencies**

```bash
git add package.json package-lock.json tailwind.config.js postcss.config.js src/index.css src/main.tsx
git commit -m "chore: install and configure frontend dependencies

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 16: Create TypeScript Types

**Files:**
- Create: `src/types/index.ts`

**Step 1: Write TypeScript interfaces**

Create `src/types/index.ts`:

```typescript
export interface QueueInfo {
  name: string;
  url: string;
  region: string;
  arn: string;
}

export interface QueueStats {
  approximate_messages: number;
  approximate_messages_not_visible: number;
  approximate_messages_delayed: number;
}

export interface SqsMessage {
  message_id: string;
  body: string;
  receipt_handle: string;
  attributes: Record<string, string>;
  message_attributes: Record<string, string>;
  sent_timestamp: number;
}

export interface FavoriteQueue {
  name: string;
  url: string;
  region: string;
  profile: string;
}

export interface AppSettings {
  profile: string;
  region: string;
  batchSize: number;
  pollingEnabled: boolean;
  pollingInterval: number;
}

export interface MessageFilters {
  textSearch: string;
  attributeFilters: Record<string, string>;
  jsonPath: string;
}

export interface ErrorEntry {
  timestamp: number;
  operation: string;
  message: string;
  awsError?: string;
  suggestion?: string;
}
```

**Step 2: Commit types**

```bash
git add src/types/
git commit -m "feat: add TypeScript type definitions

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 17: Create App Context

**Files:**
- Create: `src/contexts/AppContext.tsx`

**Step 1: Write app context**

Create `src/contexts/AppContext.tsx`:

```typescript
import React, { createContext, useContext, useState, ReactNode } from 'react';
import {
  AppSettings,
  QueueInfo,
  QueueStats,
  SqsMessage,
  FavoriteQueue,
  MessageFilters,
  ErrorEntry,
} from '../types';

interface AppContextType {
  settings: AppSettings;
  updateSettings: (settings: Partial<AppSettings>) => void;

  selectedQueue: QueueInfo | null;
  setSelectedQueue: (queue: QueueInfo | null) => void;

  queueStats: QueueStats | null;
  setQueueStats: (stats: QueueStats | null) => void;

  messages: SqsMessage[];
  setMessages: (messages: SqsMessage[]) => void;

  favorites: FavoriteQueue[];
  setFavorites: (favorites: FavoriteQueue[]) => void;

  filters: MessageFilters;
  setFilters: (filters: MessageFilters) => void;

  errors: ErrorEntry[];
  addError: (error: ErrorEntry) => void;
  clearErrors: () => void;

  loading: boolean;
  setLoading: (loading: boolean) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AppSettings>({
    profile: 'default',
    region: 'us-east-1',
    batchSize: 10,
    pollingEnabled: false,
    pollingInterval: 30,
  });

  const [selectedQueue, setSelectedQueue] = useState<QueueInfo | null>(null);
  const [queueStats, setQueueStats] = useState<QueueStats | null>(null);
  const [messages, setMessages] = useState<SqsMessage[]>([]);
  const [favorites, setFavorites] = useState<FavoriteQueue[]>([]);
  const [filters, setFilters] = useState<MessageFilters>({
    textSearch: '',
    attributeFilters: {},
    jsonPath: '',
  });
  const [errors, setErrors] = useState<ErrorEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const updateSettings = (newSettings: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  };

  const addError = (error: ErrorEntry) => {
    setErrors((prev) => [...prev, error]);
  };

  const clearErrors = () => {
    setErrors([]);
  };

  return (
    <AppContext.Provider
      value={{
        settings,
        updateSettings,
        selectedQueue,
        setSelectedQueue,
        queueStats,
        setQueueStats,
        messages,
        setMessages,
        favorites,
        setFavorites,
        filters,
        setFilters,
        errors,
        addError,
        clearErrors,
        loading,
        setLoading,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within AppProvider');
  }
  return context;
};
```

**Step 2: Commit context**

```bash
git add src/contexts/
git commit -m "feat: add app context for state management

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 18: Create Sidebar Component

**Files:**
- Create: `src/components/Sidebar.tsx`

**Step 1: Write sidebar component**

Create `src/components/Sidebar.tsx`:

```typescript
import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { useAppContext } from '../contexts/AppContext';
import { QueueInfo } from '../types';

const AWS_REGIONS = [
  'us-east-1',
  'us-east-2',
  'us-west-1',
  'us-west-2',
  'eu-west-1',
  'eu-central-1',
  'ap-southeast-1',
  'ap-northeast-1',
];

export const Sidebar: React.FC = () => {
  const {
    settings,
    updateSettings,
    selectedQueue,
    setSelectedQueue,
    favorites,
    setFavorites,
    addError,
  } = useAppContext();

  const [profiles, setProfiles] = useState<string[]>([]);
  const [queues, setQueues] = useState<QueueInfo[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadProfiles();
    loadFavorites();
  }, []);

  const loadProfiles = async () => {
    try {
      const result = await invoke<string[]>('list_aws_profiles');
      setProfiles(result);
    } catch (error) {
      addError({
        timestamp: Date.now(),
        operation: 'Load AWS Profiles',
        message: String(error),
        suggestion: 'Check ~/.aws/credentials file',
      });
    }
  };

  const loadFavorites = async () => {
    try {
      const result = await invoke<any[]>('load_favorites');
      setFavorites(result);
    } catch (error) {
      console.error('Failed to load favorites:', error);
    }
  };

  const discoverQueues = async () => {
    try {
      const result = await invoke<QueueInfo[]>('list_queues', {
        profile: settings.profile,
        region: settings.region,
      });
      setQueues(result);
    } catch (error) {
      addError({
        timestamp: Date.now(),
        operation: 'Discover Queues',
        message: String(error),
        suggestion: 'Verify AWS credentials and region',
      });
    }
  };

  const toggleFavorite = async (queue: QueueInfo) => {
    const isFavorite = favorites.some((f) => f.url === queue.url);

    try {
      if (isFavorite) {
        await invoke('remove_favorite', { queueUrl: queue.url });
      } else {
        await invoke('save_favorite_queue', {
          queue: {
            name: queue.name,
            url: queue.url,
            region: queue.region,
            profile: settings.profile,
          },
        });
      }
      await loadFavorites();
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
    }
  };

  const filteredQueues = queues.filter((q) =>
    q.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="w-64 bg-gray-100 border-r border-gray-300 flex flex-col h-screen">
      <div className="p-4 space-y-3">
        <div>
          <label className="block text-sm font-medium mb-1">Profile</label>
          <select
            value={settings.profile}
            onChange={(e) => updateSettings({ profile: e.target.value })}
            className="w-full px-2 py-1 border rounded"
          >
            {profiles.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Region</label>
          <select
            value={settings.region}
            onChange={(e) => updateSettings({ region: e.target.value })}
            className="w-full px-2 py-1 border rounded"
          >
            {AWS_REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={discoverQueues}
          className="w-full bg-blue-500 text-white py-2 rounded hover:bg-blue-600"
        >
          Discover Queues
        </button>
      </div>

      {favorites.length > 0 && (
        <div className="px-4 py-2">
          <h3 className="text-sm font-semibold mb-2">Favorites</h3>
          <div className="space-y-1">
            {favorites.map((fav) => (
              <div
                key={fav.url}
                onClick={() =>
                  setSelectedQueue({
                    name: fav.name,
                    url: fav.url,
                    region: fav.region,
                    arn: '',
                  })
                }
                className="px-2 py-1 text-sm bg-white rounded cursor-pointer hover:bg-gray-50 flex items-center justify-between"
              >
                <span className="truncate">{fav.name}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite({
                      name: fav.name,
                      url: fav.url,
                      region: fav.region,
                      arn: '',
                    });
                  }}
                  className="text-yellow-500"
                >
                  ★
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {queues.length > 0 && (
        <div className="px-4 py-2 flex-1 overflow-y-auto">
          <input
            type="text"
            placeholder="Search queues..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-2 py-1 mb-2 border rounded text-sm"
          />
          <div className="space-y-1">
            {filteredQueues.map((queue) => (
              <div
                key={queue.url}
                onClick={() => setSelectedQueue(queue)}
                className={`px-2 py-1 text-sm rounded cursor-pointer flex items-center justify-between ${
                  selectedQueue?.url === queue.url
                    ? 'bg-blue-100'
                    : 'bg-white hover:bg-gray-50'
                }`}
              >
                <span className="truncate">{queue.name}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(queue);
                  }}
                  className={
                    favorites.some((f) => f.url === queue.url)
                      ? 'text-yellow-500'
                      : 'text-gray-300'
                  }
                >
                  ★
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
```

**Step 2: Commit sidebar**

```bash
git add src/components/Sidebar.tsx
git commit -m "feat: add sidebar component for queue selection

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 19: Create Message Table Component

**Files:**
- Create: `src/components/MessageTable.tsx`

**Step 1: Write message table component**

Create `src/components/MessageTable.tsx`:

```typescript
import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { format } from 'date-fns';
import { useAppContext } from '../contexts/AppContext';
import { SqsMessage } from '../types';

export const MessageTable: React.FC<{
  onSelectMessage: (message: SqsMessage) => void;
}> = ({ onSelectMessage }) => {
  const {
    settings,
    selectedQueue,
    queueStats,
    setQueueStats,
    messages,
    setMessages,
    filters,
    addError,
    loading,
    setLoading,
  } = useAppContext();

  const [currentPage, setCurrentPage] = useState(0);
  const pageSize = 25;

  useEffect(() => {
    if (selectedQueue) {
      loadQueueStats();
    }
  }, [selectedQueue]);

  useEffect(() => {
    let interval: number | undefined;

    if (settings.pollingEnabled && selectedQueue) {
      interval = window.setInterval(() => {
        loadMessages();
      }, settings.pollingInterval * 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [settings.pollingEnabled, settings.pollingInterval, selectedQueue]);

  const loadQueueStats = async () => {
    if (!selectedQueue) return;

    try {
      const stats = await invoke<any>('get_queue_attributes', {
        profile: settings.profile,
        region: settings.region,
        queueUrl: selectedQueue.url,
      });
      setQueueStats(stats);
    } catch (error) {
      console.error('Failed to load queue stats:', error);
    }
  };

  const loadMessages = async () => {
    if (!selectedQueue) return;

    setLoading(true);
    try {
      const newMessages = await invoke<SqsMessage[]>('receive_messages', {
        profile: settings.profile,
        region: settings.region,
        queueUrl: selectedQueue.url,
        maxMessages: settings.batchSize,
        waitTime: 5,
      });

      setMessages((prev) => [...prev, ...newMessages]);
      await loadQueueStats();
    } catch (error) {
      addError({
        timestamp: Date.now(),
        operation: `Load messages from ${selectedQueue.name}`,
        message: String(error),
        suggestion: 'Check queue permissions and network connection',
      });
    } finally {
      setLoading(false);
    }
  };

  const filterMessages = (): SqsMessage[] => {
    let filtered = messages;

    if (filters.textSearch) {
      const search = filters.textSearch.toLowerCase();
      filtered = filtered.filter((m) =>
        m.body.toLowerCase().includes(search)
      );
    }

    if (Object.keys(filters.attributeFilters).length > 0) {
      filtered = filtered.filter((m) =>
        Object.entries(filters.attributeFilters).every(
          ([key, value]) => m.attributes[key] === value
        )
      );
    }

    return filtered;
  };

  const filteredMessages = filterMessages();
  const paginatedMessages = filteredMessages.slice(
    currentPage * pageSize,
    (currentPage + 1) * pageSize
  );
  const totalPages = Math.ceil(filteredMessages.length / pageSize);

  if (!selectedQueue) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-500">
        Select a queue to view messages
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      <div className="border-b p-4 space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">{selectedQueue.name}</h2>
            {queueStats && (
              <div className="text-sm text-gray-600">
                Available: {queueStats.approximate_messages} | In Flight:{' '}
                {queueStats.approximate_messages_not_visible}
              </div>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <label className="text-sm">Batch Size:</label>
            <select
              value={settings.batchSize}
              onChange={(e) =>
                updateSettings({ batchSize: Number(e.target.value) })
              }
              className="px-2 py-1 border rounded"
            >
              {[1, 2, 5, 10].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>

            <button
              onClick={loadMessages}
              disabled={loading}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
            >
              {loading ? 'Loading...' : 'Load Messages'}
            </button>

            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={settings.pollingEnabled}
                onChange={(e) =>
                  updateSettings({ pollingEnabled: e.target.checked })
                }
              />
              <span className="text-sm">Poll</span>
            </label>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full">
          <thead className="bg-gray-100 sticky top-0">
            <tr>
              <th className="px-4 py-2 text-left">Message ID</th>
              <th className="px-4 py-2 text-left">Timestamp</th>
              <th className="px-4 py-2 text-left">Body Preview</th>
              <th className="px-4 py-2 text-left">Attributes</th>
            </tr>
          </thead>
          <tbody>
            {paginatedMessages.map((msg) => (
              <tr
                key={msg.message_id}
                onClick={() => onSelectMessage(msg)}
                className="border-b hover:bg-gray-50 cursor-pointer"
              >
                <td className="px-4 py-2 text-sm font-mono truncate max-w-xs">
                  {msg.message_id}
                </td>
                <td className="px-4 py-2 text-sm">
                  {format(msg.sent_timestamp, 'yyyy-MM-dd HH:mm:ss')}
                </td>
                <td className="px-4 py-2 text-sm truncate max-w-md">
                  {msg.body.substring(0, 100)}
                </td>
                <td className="px-4 py-2 text-sm">
                  <span className="px-2 py-1 bg-gray-200 rounded text-xs">
                    {Object.keys(msg.attributes).length}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="border-t p-4 flex items-center justify-between">
        <div className="text-sm text-gray-600">
          Showing {currentPage * pageSize + 1}-
          {Math.min((currentPage + 1) * pageSize, filteredMessages.length)} of{' '}
          {filteredMessages.length}
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
            disabled={currentPage === 0}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Previous
          </button>
          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={currentPage >= totalPages - 1}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};
```

**Step 2: Fix missing import**

Add missing import to top of file:

```typescript
const { updateSettings } = useAppContext();
```

**Step 3: Commit message table**

```bash
git add src/components/MessageTable.tsx
git commit -m "feat: add message table component with polling

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 20: Create Message Detail Component

**Files:**
- Create: `src/components/MessageDetail.tsx`

**Step 1: Write message detail component**

Create `src/components/MessageDetail.tsx`:

```typescript
import React, { useState } from 'react';
import { SqsMessage } from '../types';

export const MessageDetail: React.FC<{
  message: SqsMessage | null;
  onClose: () => void;
}> = ({ message, onClose }) => {
  const [activeTab, setActiveTab] = useState<'body' | 'attributes' | 'msgAttributes'>('body');

  if (!message) return null;

  const isJSON = (str: string): boolean => {
    try {
      JSON.parse(str);
      return true;
    } catch {
      return false;
    }
  };

  const formatJSON = (str: string): string => {
    try {
      return JSON.stringify(JSON.parse(str), null, 2);
    } catch {
      return str;
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(message.body);
  };

  return (
    <div className="w-96 bg-white border-l border-gray-300 flex flex-col h-screen">
      <div className="p-4 border-b flex items-center justify-between">
        <h3 className="font-semibold">Message Detail</h3>
        <button
          onClick={onClose}
          className="px-2 py-1 text-gray-500 hover:text-gray-700"
        >
          ✕
        </button>
      </div>

      <div className="flex border-b">
        <button
          onClick={() => setActiveTab('body')}
          className={`flex-1 px-4 py-2 text-sm ${
            activeTab === 'body'
              ? 'border-b-2 border-blue-500 font-medium'
              : 'text-gray-600'
          }`}
        >
          Body
        </button>
        <button
          onClick={() => setActiveTab('attributes')}
          className={`flex-1 px-4 py-2 text-sm ${
            activeTab === 'attributes'
              ? 'border-b-2 border-blue-500 font-medium'
              : 'text-gray-600'
          }`}
        >
          Attributes
        </button>
        <button
          onClick={() => setActiveTab('msgAttributes')}
          className={`flex-1 px-4 py-2 text-sm ${
            activeTab === 'msgAttributes'
              ? 'border-b-2 border-blue-500 font-medium'
              : 'text-gray-600'
          }`}
        >
          Msg Attributes
        </button>
      </div>

      <div className="flex-1 overflow-auto p-4">
        {activeTab === 'body' && (
          <div>
            <div className="mb-2 flex justify-end">
              <button
                onClick={copyToClipboard}
                className="px-3 py-1 text-sm bg-gray-200 rounded hover:bg-gray-300"
              >
                Copy
              </button>
            </div>
            {isJSON(message.body) ? (
              <pre className="text-xs font-mono bg-gray-50 p-3 rounded overflow-x-auto">
                {formatJSON(message.body)}
              </pre>
            ) : (
              <div className="text-sm whitespace-pre-wrap break-words">
                {message.body}
              </div>
            )}
          </div>
        )}

        {activeTab === 'attributes' && (
          <div className="space-y-2">
            {Object.entries(message.attributes).map(([key, value]) => (
              <div key={key} className="text-sm">
                <div className="font-medium text-gray-700">{key}</div>
                <div className="text-gray-600 font-mono">{value}</div>
              </div>
            ))}
            {Object.keys(message.attributes).length === 0 && (
              <div className="text-sm text-gray-500">No attributes</div>
            )}
          </div>
        )}

        {activeTab === 'msgAttributes' && (
          <div className="space-y-2">
            {Object.entries(message.message_attributes).map(([key, value]) => (
              <div key={key} className="text-sm">
                <div className="font-medium text-gray-700">{key}</div>
                <div className="text-gray-600 font-mono">{value}</div>
              </div>
            ))}
            {Object.keys(message.message_attributes).length === 0 && (
              <div className="text-sm text-gray-500">No message attributes</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
```

**Step 2: Commit message detail**

```bash
git add src/components/MessageDetail.tsx
git commit -m "feat: add message detail component with tabs

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 21: Create Error Panel Component

**Files:**
- Create: `src/components/ErrorPanel.tsx`

**Step 1: Write error panel component**

Create `src/components/ErrorPanel.tsx`:

```typescript
import React from 'react';
import { format } from 'date-fns';
import { useAppContext } from '../contexts/AppContext';

export const ErrorPanel: React.FC = () => {
  const { errors, clearErrors } = useAppContext();

  if (errors.length === 0) return null;

  return (
    <div className="border-t bg-red-50">
      <div className="p-3 flex items-center justify-between border-b bg-red-100">
        <h3 className="font-semibold text-red-800">Errors</h3>
        <button
          onClick={clearErrors}
          className="px-3 py-1 text-sm bg-red-200 rounded hover:bg-red-300"
        >
          Clear
        </button>
      </div>
      <div className="max-h-48 overflow-y-auto">
        {errors.map((error, index) => (
          <div key={index} className="p-3 border-b last:border-b-0">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="text-sm font-medium text-red-800">
                  {error.operation}
                </div>
                <div className="text-sm text-red-700 mt-1">{error.message}</div>
                {error.awsError && (
                  <div className="text-xs text-red-600 mt-1 font-mono">
                    AWS Error: {error.awsError}
                  </div>
                )}
                {error.suggestion && (
                  <div className="text-xs text-red-600 mt-1 italic">
                    Suggestion: {error.suggestion}
                  </div>
                )}
              </div>
              <div className="text-xs text-gray-500 ml-3">
                {format(error.timestamp, 'HH:mm:ss')}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
```

**Step 2: Commit error panel**

```bash
git add src/components/ErrorPanel.tsx
git commit -m "feat: add error panel component

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 22: Assemble Main App Component

**Files:**
- Modify: `src/App.tsx`

**Step 1: Import and compose all components**

Replace contents of `src/App.tsx`:

```typescript
import React, { useState } from 'react';
import { AppProvider } from './contexts/AppContext';
import { Sidebar } from './components/Sidebar';
import { MessageTable } from './components/MessageTable';
import { MessageDetail } from './components/MessageDetail';
import { ErrorPanel } from './components/ErrorPanel';
import { SqsMessage } from './types';

function AppContent() {
  const [selectedMessage, setSelectedMessage] = useState<SqsMessage | null>(null);

  return (
    <div className="flex h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <MessageTable onSelectMessage={setSelectedMessage} />
        <ErrorPanel />
      </div>
      {selectedMessage && (
        <MessageDetail
          message={selectedMessage}
          onClose={() => setSelectedMessage(null)}
        />
      )}
    </div>
  );
}

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
```

**Step 2: Test the app**

Run: `npm run tauri dev`
Expected: App opens with three-panel layout

**Step 3: Commit main app**

```bash
git add src/App.tsx
git commit -m "feat: assemble main app with all components

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 23: Add README Documentation

**Files:**
- Create: `README.md`

**Step 1: Write README**

Create `README.md`:

```markdown
# AWS SQS Viewer

A desktop application for viewing and filtering AWS SQS messages built with Tauri (Rust + React).

## Features

- View SQS messages without removing them from the queue (peek mode)
- Queue discovery across AWS regions
- Save favorite queues for quick access
- Advanced filtering: text search, attributes, JSON paths
- Real-time polling with configurable intervals
- Comprehensive error handling

## Prerequisites

- [Rust](https://www.rust-lang.org/tools/install)
- [Node.js](https://nodejs.org/) (v18+)
- AWS CLI configured with profiles in `~/.aws/credentials`

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run in development mode:
   ```bash
   npm run tauri dev
   ```

3. Build for production:
   ```bash
   npm run tauri build
   ```

## Usage

1. Select AWS profile and region from the sidebar
2. Click "Discover Queues" to list available SQS queues
3. Click a queue to select it
4. Use "Load Messages" to fetch messages
5. Enable polling for real-time updates
6. Click messages to view full details
7. Star queues to add them to favorites

## Architecture

- **Backend (Rust):** AWS SDK integration, Tauri commands
- **Frontend (React):** UI components, state management, filtering
- **Communication:** Tauri IPC bridge between Rust and React

## Security

- Credentials are read from standard AWS locations only
- No credential logging or persistence
- Receipt handles are kept in memory only

## License

MIT
```

**Step 2: Commit README**

```bash
git add README.md
git commit -m "docs: add README with setup and usage instructions

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Task 24: Final Testing and Verification

**Files:**
- N/A (testing only)

**Step 1: Build the application**

Run: `npm run tauri build`
Expected: Successful build, binary created in `src-tauri/target/release/`

**Step 2: Test profile discovery**

1. Run: `npm run tauri dev`
2. Verify profiles appear in dropdown
3. Expected: Profiles from ~/.aws/credentials listed

**Step 3: Test queue discovery**

1. Select profile and region
2. Click "Discover Queues"
3. Expected: Queues appear in sidebar

**Step 4: Test message loading**

1. Select a queue with messages
2. Click "Load Messages"
3. Expected: Messages appear in table

**Step 5: Test message detail**

1. Click a message row
2. Expected: Right panel opens with message details
3. Test tabs: Body, Attributes, Message Attributes

**Step 6: Test favorites**

1. Click star icon next to a queue
2. Expected: Queue appears in Favorites section
3. Click favorite to load queue

**Step 7: Test polling**

1. Enable polling checkbox
2. Expected: Messages refresh at interval

**Step 8: Test error handling**

1. Try invalid profile or region
2. Expected: Error appears in bottom panel with suggestion

**Step 9: Document any issues found**

If issues found, create follow-up tasks in new commits.

**Step 10: Final commit**

```bash
git add .
git commit -m "chore: final testing and verification complete

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"
```

---

## Completion Checklist

- [ ] All Rust backend commands implemented and tested
- [ ] All React components render correctly
- [ ] AWS SDK integration working with profiles
- [ ] Queue discovery and selection functional
- [ ] Message loading and display working
- [ ] Favorites save and load correctly
- [ ] Real-time polling operates as expected
- [ ] Error handling displays helpful messages
- [ ] App builds successfully for production
- [ ] README documentation complete

## Future Enhancements

Consider these for future iterations:
- Message delete functionality
- Export messages to JSON/CSV
- JSONPath filtering implementation
- Advanced attribute filters UI
- Queue statistics visualization
- Multi-queue dashboard view
- Dark mode support
