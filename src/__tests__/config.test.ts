import { describe, it, expect } from "bun:test";
import { CONFIG, BACKLOG_MULTI_CONFIG } from "../config";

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
    // TypeScript ensures this at compile time with 'as const'
    // This test just verifies the values exist
    expect(Object.keys(CONFIG)).toHaveLength(6);
  });
});

describe("BACKLOG_MULTI_CONFIG", () => {
  it("should have sync configs array", () => {
    expect(Array.isArray(BACKLOG_MULTI_CONFIG.SYNC_CONFIGS)).toBe(true);
    expect(BACKLOG_MULTI_CONFIG.SYNC_CONFIGS.length).toBeGreaterThan(0);
  });

  it("should have correct log sheet name", () => {
    expect(BACKLOG_MULTI_CONFIG.SYNC_LOG_SHEET_NAME).toBe("sync_log_multi");
  });

  it("should have correct property prefix", () => {
    expect(BACKLOG_MULTI_CONFIG.LAST_SYNC_PROPERTY_PREFIX).toBe("LAST_SYNC_");
  });

  it("should have sync attachments disabled by default", () => {
    expect(BACKLOG_MULTI_CONFIG.SYNC_ATTACHMENTS).toBe(false);
  });

  describe("tasks sync config", () => {
    const tasksConfig = BACKLOG_MULTI_CONFIG.SYNC_CONFIGS.find((c) => c.name === "tasks");

    it("should exist", () => {
      expect(tasksConfig).toBeDefined();
    });

    it("should have correct property keys", () => {
      expect(tasksConfig?.spaceIdKey).toBe("BACKLOG_TASKS_SPACE_ID");
      expect(tasksConfig?.apiKeyKey).toBe("BACKLOG_TASKS_API_KEY");
      expect(tasksConfig?.projectKeyKey).toBe("BACKLOG_TASKS_PROJECT_KEY");
    });

    it("should use tasks folder", () => {
      expect(tasksConfig?.folderName).toBe("tasks");
    });

    it("should have BACKLOG- prefix", () => {
      expect(tasksConfig?.filePrefix).toBe("BACKLOG-");
    });

    it("should sync all categories (no filter)", () => {
      expect(tasksConfig?.categoryFilter).toBeNull();
    });

    it("should include comments", () => {
      expect(tasksConfig?.includeComments).toBe(true);
    });
  });

  describe("incidents sync config", () => {
    const incidentsConfig = BACKLOG_MULTI_CONFIG.SYNC_CONFIGS.find(
      (c) => c.name === "incidents"
    );

    it("should exist", () => {
      expect(incidentsConfig).toBeDefined();
    });

    it("should have correct property keys", () => {
      expect(incidentsConfig?.spaceIdKey).toBe("BACKLOG_INCIDENT_SPACE_ID");
      expect(incidentsConfig?.apiKeyKey).toBe("BACKLOG_INCIDENT_API_KEY");
      expect(incidentsConfig?.projectKeyKey).toBe("BACKLOG_INCIDENT_PROJECT_KEY");
    });

    it("should use incidents folder", () => {
      expect(incidentsConfig?.folderName).toBe("incidents");
    });

    it("should have INCIDENT- prefix", () => {
      expect(incidentsConfig?.filePrefix).toBe("INCIDENT-");
    });

    it("should filter by system incident categories", () => {
      expect(incidentsConfig?.categoryFilter).toEqual(["システム障害", "緊急対応"]);
    });

    it("should include comments", () => {
      expect(incidentsConfig?.includeComments).toBe(true);
    });
  });
});
