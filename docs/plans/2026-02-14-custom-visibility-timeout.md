# Custom Visibility Timeout Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a sidebar dropdown (1s, 5s, 10s, 30s) that overrides the SQS ReceiveMessage visibility timeout for all queues.

**Architecture:** Thread a `visibilityTimeout` value from a sidebar `Select` dropdown through React context (`AppSettings`), to the Tauri IPC `receive_messages` command, and into the AWS SDK `ReceiveMessage` API call via `.visibility_timeout()`.

**Tech Stack:** React 19, TypeScript, Ant Design, Tauri v2, Rust, aws-sdk-sqs

---

### Task 1: Add `visibilityTimeout` to the TypeScript type and default state

**Files:**
- Modify: `src/types/index.ts:30-36`
- Modify: `src/contexts/AppContext.tsx:42-48`

**Step 1: Add field to `AppSettings` interface**

In `src/types/index.ts`, add `visibilityTimeout` to the `AppSettings` interface:

```typescript
export interface AppSettings {
  profile: string;
  region: string;
  batchSize: number;
  pollingEnabled: boolean;
  pollingInterval: number;
  visibilityTimeout: number;
}
```

**Step 2: Add default value in AppContext**

In `src/contexts/AppContext.tsx`, add `visibilityTimeout: 30` to the default settings:

```typescript
const [settings, setSettings] = useState<AppSettings>({
  profile: 'default',
  region: 'us-west-2',
  batchSize: 10,
  pollingEnabled: false,
  pollingInterval: 15,
  visibilityTimeout: 30,
});
```

**Step 3: Verify frontend compiles**

Run: `cd /Users/artyomgavrilin/sandbox/rust/rust_sqs && npm run build`
Expected: Build succeeds (no type errors, no missing fields)

**Step 4: Commit**

```bash
git add src/types/index.ts src/contexts/AppContext.tsx
git commit -m "feat: add visibilityTimeout to AppSettings type and default state"
```

---

### Task 2: Add visibility timeout dropdown to the Sidebar

**Files:**
- Modify: `src/components/Sidebar.tsx:146-157`

**Step 1: Add the dropdown below the AWS Region selector**

In `src/components/Sidebar.tsx`, add a new `<div>` block immediately after the AWS Region `</div>` (after line 157) and before the `<Button>` (line 159):

```tsx
<div>
  <Text strong style={{ fontSize: 12, display: 'block', marginBottom: 8, background: 'linear-gradient(90deg, #059669 0%, #10b981 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
    Visibility Timeout
  </Text>
  <Select
    value={settings.visibilityTimeout}
    onChange={(value) => updateSettings({ visibilityTimeout: value })}
    style={{ width: '100%' }}
    size="large"
    options={[
      { label: '1 second', value: 1 },
      { label: '5 seconds', value: 5 },
      { label: '10 seconds', value: 10 },
      { label: '30 seconds', value: 30 },
    ]}
  />
</div>
```

**Step 2: Verify frontend compiles**

Run: `cd /Users/artyomgavrilin/sandbox/rust/rust_sqs && npm run build`
Expected: Build succeeds

**Step 3: Commit**

```bash
git add src/components/Sidebar.tsx
git commit -m "feat: add visibility timeout dropdown to sidebar"
```

---

### Task 3: Pass `visibilityTimeout` from MessageTable to the backend

**Files:**
- Modify: `src/components/MessageTable.tsx:74-80`

**Step 1: Add `visibilityTimeout` to the invoke call**

In `src/components/MessageTable.tsx`, update the `invoke` call inside `loadMessages` to pass the visibility timeout:

```typescript
const newMessages = await invoke<SqsMessage[]>('receive_messages', {
  profile: settings.profile,
  region: settings.region,
  queueUrl: selectedQueue.url,
  maxMessages: settings.batchSize,
  waitTime: 5,
  visibilityTimeout: settings.visibilityTimeout,
});
```

**Step 2: Verify frontend compiles**

Run: `cd /Users/artyomgavrilin/sandbox/rust/rust_sqs && npm run build`
Expected: Build succeeds

**Step 3: Commit**

```bash
git add src/components/MessageTable.tsx
git commit -m "feat: pass visibilityTimeout in receive_messages invoke call"
```

---

### Task 4: Add `visibility_timeout` parameter to the Rust backend

**Files:**
- Modify: `src-tauri/src/commands/message.rs:5-14`
- Modify: `src-tauri/src/aws/sqs.rs:45-60`

**Step 1: Update the Tauri command to accept `visibility_timeout`**

In `src-tauri/src/commands/message.rs`, add the parameter and pass it through:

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
    visibility_timeout: i32,
) -> Result<Vec<SqsMessage>, String> {
    let client = aws::create_sqs_client(&profile, &region).await?;
    aws::receive_messages(&client, &queue_url, max_messages, wait_time, visibility_timeout).await
}
```

**Step 2: Update the AWS function to accept and use `visibility_timeout`**

In `src-tauri/src/aws/sqs.rs`, update the `receive_messages` function signature and chain `.visibility_timeout()`:

```rust
pub async fn receive_messages(
    client: &Client,
    queue_url: &str,
    max_messages: i32,
    wait_time_seconds: i32,
    visibility_timeout: i32,
) -> Result<Vec<SqsMessage>, String> {
    let response = client
        .receive_message()
        .queue_url(queue_url)
        .max_number_of_messages(max_messages)
        .wait_time_seconds(wait_time_seconds)
        .visibility_timeout(visibility_timeout)
        .attribute_names(aws_sdk_sqs::types::QueueAttributeName::All)
        .message_attribute_names("All")
        .send()
        .await
        .map_err(|e| format!("Failed to receive messages: {}", e))?;
```

**Step 3: Verify the Rust backend compiles**

Run: `cd /Users/artyomgavrilin/sandbox/rust/rust_sqs/src-tauri && cargo check`
Expected: Compiles with no errors

**Step 4: Verify full app builds**

Run: `cd /Users/artyomgavrilin/sandbox/rust/rust_sqs && npm run build`
Expected: Build succeeds

**Step 5: Commit**

```bash
git add src-tauri/src/commands/message.rs src-tauri/src/aws/sqs.rs
git commit -m "feat: add visibility_timeout parameter to receive_messages backend"
```
