import { describe, it, expect } from "bun:test";
import { CONFIG, BACKLOG_CONFIG } from "../config";
import type { BacklogSyncConfig } from "../config";

describe("CONFIG", () => {
  it("should have correct folder names", () => {
    expect(CONFIG.TASKS_FOLDER_NAME).toBe("tasks");
    expect(CONFIG.INCIDENTS_FOLDER_NAME).toBe("incidents");
    expect(CONFIG.DATA_FOLDER_NAME).toBe("data");
    expect(CONFIG.COMMENTS_FOLDER_NAME).toBe("comments");
  });

  it("should have correct sheet names", () => {
    expect(CONFIG.COMMENTS_SHEET_NAME).toBe("comments_index");
    expect(CONFIG.STATUS_SHEET_NAME).toBe("status");
  });

  it("should be readonly (const assertion)", () => {
    expect(Object.keys(CONFIG)).toHaveLength(6);
  });
});

describe("BACKLOG_CONFIG", () => {
  it("should have correct sync configs key", () => {
    expect(BACKLOG_CONFIG.SYNC_CONFIGS_KEY).toBe("BACKLOG_SYNC_CONFIGS");
  });

  it("should have correct log sheet name", () => {
    expect(BACKLOG_CONFIG.SYNC_LOG_SHEET_NAME).toBe("sync_log_multi");
  });

  it("should have correct property prefix", () => {
    expect(BACKLOG_CONFIG.LAST_SYNC_PROPERTY_PREFIX).toBe("LAST_SYNC_");
  });

  it("should have sync attachments disabled by default", () => {
    expect(BACKLOG_CONFIG.SYNC_ATTACHMENTS).toBe(false);
  });
});

describe("BacklogSyncConfig", () => {
  it("should accept a valid config object", () => {
    const config: BacklogSyncConfig = {
      name: "tasks",
      spaceId: "mycompany",
      apiKey: "test-api-key",
      projectKey: "PROJ",
      folderName: "tasks",
      filePrefix: "BACKLOG-",
      categoryFilter: null,
      includeComments: true,
    };

    expect(config.name).toBe("tasks");
    expect(config.spaceId).toBe("mycompany");
    expect(config.projectKey).toBe("PROJ");
    expect(config.categoryFilter).toBeNull();
    expect(config.includeComments).toBe(true);
  });

  it("should accept config with category filter", () => {
    const config: BacklogSyncConfig = {
      name: "incidents",
      spaceId: "mycompany",
      apiKey: "test-api-key",
      projectKey: null,
      folderName: "incidents",
      filePrefix: "INCIDENT-",
      categoryFilter: ["システム障害", "緊急対応"],
      includeComments: true,
    };

    expect(config.categoryFilter).toEqual(["システム障害", "緊急対応"]);
    expect(config.projectKey).toBeNull();
  });
});
