# Custom Visibility Timeout Design

## Summary

Add a dropdown in the sidebar that lets users override the SQS ReceiveMessage visibility timeout. Options: 1s, 5s, 10s, 30s. Applied globally to all queues.

## Approach

Override per-request via the `ReceiveMessage` API's `VisibilityTimeout` parameter rather than modifying queue configuration. This keeps the app non-destructive.

## Changes

### Frontend

- **Types** (`src/types/index.ts`): Add `visibilityTimeout: number` to `AppSettings` (default 30).
- **State** (`src/contexts/AppContext.tsx`): Add `visibilityTimeout: 30` to default settings.
- **Sidebar** (`src/components/Sidebar.tsx`): Add "Visibility Timeout" dropdown below Region with options 1s, 5s, 10s, 30s. Same `Select` style as other dropdowns.
- **MessageTable** (`src/components/MessageTable.tsx`): Pass `visibilityTimeout` in the `invoke('receive_messages')` call.

### Backend

- **Command** (`src-tauri/src/commands/message.rs`): Add `visibility_timeout: i32` parameter.
- **AWS** (`src-tauri/src/aws/sqs.rs`): Add `visibility_timeout: i32` parameter, chain `.visibility_timeout(visibility_timeout)` on the ReceiveMessage builder.

## Data Flow

```
Sidebar dropdown -> AppSettings.visibilityTimeout -> invoke('receive_messages', { visibilityTimeout }) -> Rust receive_messages(visibility_timeout) -> SQS ReceiveMessage API
```
