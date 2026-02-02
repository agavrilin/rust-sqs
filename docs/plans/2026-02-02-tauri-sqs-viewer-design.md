# Tauri AWS SQS Viewer - Design Document

**Date:** 2026-02-02
**Status:** Approved

## Overview

A desktop application built with Tauri (Rust backend + React frontend) for viewing and filtering AWS SQS messages. The tool provides a read-only interface for monitoring SQS queues with advanced filtering and real-time polling capabilities.

## Core Requirements

- View messages from AWS SQS queues (peek mode - messages remain in queue)
- Select queues from AWS regions with auto-discovery
- Save favorite queues for quick access
- Filter messages by content, attributes, and JSON paths
- Configurable pagination and real-time polling
- Use AWS CLI profiles for authentication

## Technology Stack

### Frontend
- **Framework:** React 18+ with TypeScript
- **Build Tool:** Vite
- **State Management:** React Context API or Zustand
- **UI Components:** shadcn/ui or Ant Design
- **Styling:** Tailwind CSS
- **Utilities:** date-fns (timestamps), jsonpath-plus (JSON filtering)

### Backend
- **Runtime:** Tauri with Rust
- **AWS SDK:** aws-sdk-sqs, aws-config
- **Async Runtime:** tokio
- **Serialization:** serde

## Architecture

### Tauri Commands (Rust → React Interface)

**Queue Management:**
- `list_aws_profiles()` → `Vec<String>` - Get available AWS profiles from ~/.aws/credentials
- `list_queues(profile: String, region: String)` → `Vec<QueueInfo>` - Discover SQS queues in region
- `get_queue_attributes(queue_url: String)` → `QueueStats` - Get queue statistics

**Message Operations:**
- `receive_messages(queue_url: String, max_messages: i32, wait_time: i32)` → `Vec<SqsMessage>` - Fetch messages using peek mode
- Note: No delete functionality in initial implementation

**Favorites Management:**
- `save_favorite_queue(queue_info: FavoriteQueue)` → `Result<(), String>`
- `load_favorites()` → `Vec<FavoriteQueue>`
- `remove_favorite(queue_url: String)` → `Result<(), String>`

### Data Models

```rust
struct QueueInfo {
    name: String,
    url: String,
    region: String,
    arn: String,
}

struct SqsMessage {
    message_id: String,
    body: String,
    receipt_handle: String,
    attributes: HashMap<String, String>,
    message_attributes: HashMap<String, MessageAttributeValue>,
    sent_timestamp: i64,
}

struct QueueStats {
    approximate_messages: i32,
    approximate_messages_not_visible: i32,
    approximate_messages_delayed: i32,
}

struct FavoriteQueue {
    name: String,
    url: String,
    region: String,
    profile: String,
}
```

### Frontend State Structure

- **App Settings:** Selected AWS profile, selected region, polling config, batch size
- **Queue State:** Currently selected queue, queue stats, favorites list
- **Message State:** Loaded messages, active filters, pagination state, loading status
- **Error State:** Current errors, error history with timestamps

### Local Storage

- Favorite queues: JSON file in Tauri app data directory
- User preferences: Last used profile, region, batch size (persisted between sessions)

## UI Layout

### Three-Panel Layout

**Left Sidebar (Queue Selection):**
- AWS Profile selector dropdown
- Region selector dropdown
- "Favorites" section with starred queues
- "Discover Queues" button
- Searchable queue list
- Star icon to add/remove favorites

**Center Panel (Message Table):**
- Top toolbar:
  - Queue name and statistics (message counts)
  - Batch size selector (1-10 messages)
  - "Load Messages" button
  - Real-time polling toggle with interval selector (5s, 10s, 30s, 60s)
  - Refresh button
- Sortable table columns:
  - Message ID (truncated, full ID in tooltip)
  - Sent Timestamp
  - Body Preview (first 100 characters)
  - Attributes count badge
- Filter bar (text search, attribute filters)
- Pagination controls (Previous/Next, showing "X-Y of Z")

**Right Panel (Message Detail):**
- Appears when message row is clicked
- Tabs: "Body", "Attributes", "Message Attributes"
- Body tab: Formatted JSON (if valid) or raw text
- Copy button for message body
- Collapse/expand button

**Bottom Error Panel (Collapsible):**
- Shows error log entries with timestamps
- Error type and AWS error details
- Clear button

## Filtering & Pagination

### Filtering System

**Two-Stage Filtering:**

1. **Backend (Rust):**
   - Receives messages from SQS with configurable batch size (1-10)
   - Returns raw messages to frontend
   - No server-side filtering (SQS limitation)

2. **Frontend (React - Client-Side):**
   - **Text search:** Case-insensitive search through message body
   - **Attribute filters:** Filter by standard AWS attributes (SenderId, SentTimestamp, etc.)
   - **Message attribute filters:** Filter by custom message attributes (key-value)
   - **JSON path queries:** Use JSONPath for nested field queries in JSON bodies
   - Filters combine with AND logic
   - Active filters displayed as removable chips

### Pagination Strategy

- **SQS polling:** Each "Load More" fetches next batch (1-10 messages based on user setting)
- **Client-side pagination:** Filtered results paginated in UI (25 per page in table)
- **Receipt handles:** Preserved in state for future delete functionality
- **Infinite scroll:** Optional alternative to manual pagination

### Real-Time Polling

- User-configurable intervals: 5s, 10s, 30s, 60s
- Automatically calls `receive_messages` at selected interval
- New messages appended to existing message list
- Can be paused/resumed
- Visual indicator shows last poll time and next poll countdown
- Auto-disabled on repeated connection failures

## Error Handling

### Error Categories

**AWS Authentication Errors:**
- Profile not found or invalid credentials
- Clear error message: "AWS profile 'xyz' not found. Check ~/.aws/credentials"
- Prompt to select different profile
- No app crash - remain on queue selection screen

**Network/Connection Errors:**
- Timeout, network unreachable, DNS failures
- Show error with retry button
- Disable real-time polling on repeated failures
- Visual indicator: Red dot = disconnected, Green = connected

**SQS-Specific Errors:**
- Queue not found (404): "Queue may be deleted or in wrong region"
- Access denied (403): Show which action failed, suggest IAM permission check
- Throttling (429): Auto back-off, show warning
- Empty queue: Show "No messages available" (not an error)

**Message Parsing Errors:**
- Invalid JSON when JSON expected
- Show raw body with warning badge
- Don't block viewing other messages

### Error Display Strategy

- **Toast notifications:** Transient errors (network blips)
- **Error panel:** Serious errors requiring attention
- **Error entry details:**
  - Timestamp
  - Failed operation (e.g., "Loading messages from queue-name")
  - AWS error code and message
  - Suggested action
- **Auto-dismiss:** Transient errors after 30 seconds
- **Persistent errors:** Stay until resolved or manually cleared

### Graceful Degradation

- Queue stats failure: Still allow message viewing
- Corrupted favorites: Fall back to empty favorites list
- Refresh failure: Show last successfully loaded messages
- Never log AWS credentials
- Receipt handles are sensitive - don't persist to disk

## Project Structure

```
rust_sqs/
├── src-tauri/              # Rust backend
│   ├── src/
│   │   ├── main.rs         # Tauri app setup
│   │   ├── aws/            # AWS SDK integration
│   │   │   ├── client.rs   # AWS client initialization
│   │   │   └── sqs.rs      # SQS operations
│   │   ├── commands/       # Tauri commands
│   │   │   ├── queue.rs
│   │   │   ├── message.rs
│   │   │   └── favorites.rs
│   │   └── models/         # Data structures
│   │       └── mod.rs
│   ├── Cargo.toml
│   └── tauri.conf.json
├── src/                    # React frontend
│   ├── components/
│   │   ├── Sidebar.tsx
│   │   ├── MessageTable.tsx
│   │   ├── MessageDetail.tsx
│   │   └── ErrorPanel.tsx
│   ├── hooks/
│   │   ├── useAWS.ts
│   │   ├── useMessages.ts
│   │   └── usePolling.ts
│   ├── contexts/
│   │   └── AppContext.tsx
│   ├── types/
│   │   └── index.ts
│   └── App.tsx
├── docs/
│   └── plans/
│       └── 2026-02-02-tauri-sqs-viewer-design.md
├── package.json
└── README.md
```

## Security Considerations

- Never log AWS credentials
- Receipt handles are sensitive - don't persist to disk
- Validate all user inputs before passing to AWS SDK
- Use Tauri's security features (CSP, capability restrictions)
- Profile credentials only read from standard AWS locations

## Testing Strategy

**Rust Backend:**
- Unit tests for data model serialization
- Mock AWS SDK responses for command testing
- Integration tests with test fixtures

**Frontend:**
- Component tests with React Testing Library
- Mock Tauri commands with test data
- Filter logic unit tests

**Integration Testing:**
- Manual testing with real AWS SQS queues
- Consider localstack for local AWS simulation

## Future Enhancements (Out of Scope)

The following features are explicitly not included in this initial implementation:

- Send messages to queue
- Delete messages from queue
- Dead letter queue management
- Message replay/redrive functionality
- Export messages to file (CSV, JSON)
- Multiple queue monitoring dashboard
- Message statistics and analytics
- Custom message transformations

## Development Dependencies

**Rust (Cargo.toml):**
- aws-sdk-sqs
- aws-config
- tokio (async runtime)
- serde, serde_json (serialization)
- tauri

**Frontend (package.json):**
- react, react-dom
- typescript
- @tauri-apps/api
- tailwindcss
- shadcn/ui or antd
- date-fns
- jsonpath-plus

## Success Criteria

The application is successful when:
1. Users can authenticate using AWS CLI profiles
2. Users can discover and select SQS queues from any region
3. Messages can be viewed without being removed from the queue
4. Comprehensive filtering works across message body and attributes
5. Real-time polling keeps message view up-to-date
6. Favorite queues can be saved and quickly accessed
7. Errors are clearly communicated with actionable suggestions
8. The app remains responsive even with large message batches
