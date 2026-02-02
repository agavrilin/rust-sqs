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
