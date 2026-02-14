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
  visibilityTimeout: number;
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
