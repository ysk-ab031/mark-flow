export const CONFIG = {
  TASKS_FOLDER_NAME: "tasks",
  INCIDENTS_FOLDER_NAME: "incidents",
  DATA_FOLDER_NAME: "data",
  COMMENTS_FOLDER_NAME: "comments",
  COMMENTS_SHEET_NAME: "comments_index",
  STATUS_SHEET_NAME: "status",
} as const;

export const BACKLOG_CONFIG = {
  SYNC_CONFIGS_KEY: "BACKLOG_SYNC_CONFIGS",
  SYNC_LOG_SHEET_NAME: "sync_log_multi",
  LAST_SYNC_PROPERTY_PREFIX: "LAST_SYNC_",
  SYNC_ATTACHMENTS: false,
} as const;

export interface BacklogSyncConfig {
  name: string;
  spaceId: string;
  apiKey: string;
  projectKey: string | null;
  folderName: string;
  filePrefix: string;
  categoryFilter: string[] | null;
  includeComments: boolean;
}
