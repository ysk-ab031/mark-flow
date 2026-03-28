export const CONFIG = {
  TASKS_FOLDER_NAME: "tasks",
  INCIDENTS_FOLDER_NAME: "incidents",
  DATA_FOLDER_NAME: "data",
  COMMENTS_FOLDER_NAME: "comments",
  COMMENTS_SHEET_NAME: "comments_index",
  STATUS_SHEET_NAME: "status",
} as const;

export const BACKLOG_MULTI_CONFIG = {
  SYNC_CONFIGS: [
    {
      name: "tasks",
      spaceIdKey: "BACKLOG_TASKS_SPACE_ID",
      apiKeyKey: "BACKLOG_TASKS_API_KEY",
      projectKeyKey: "BACKLOG_TASKS_PROJECT_KEY",
      folderName: "tasks",
      filePrefix: "BACKLOG-",
      categoryFilter: null as string[] | null,
      includeComments: true,
    },
    {
      name: "incidents",
      spaceIdKey: "BACKLOG_INCIDENT_SPACE_ID",
      apiKeyKey: "BACKLOG_INCIDENT_API_KEY",
      projectKeyKey: "BACKLOG_INCIDENT_PROJECT_KEY",
      folderName: "incidents",
      filePrefix: "INCIDENT-",
      categoryFilter: ["システム障害", "緊急対応"],
      includeComments: true,
    },
  ],
  SYNC_LOG_SHEET_NAME: "sync_log_multi",
  LAST_SYNC_PROPERTY_PREFIX: "LAST_SYNC_",
  SYNC_ATTACHMENTS: false,
} as const;

export type SyncConfig = (typeof BACKLOG_MULTI_CONFIG.SYNC_CONFIGS)[number];
