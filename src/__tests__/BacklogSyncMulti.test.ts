import { describe, it, expect, beforeEach, beforeAll } from "bun:test";
import { setupGlobalMocks, mockStore } from "./setup";

// Setup mocks before importing the module
beforeAll(() => {
  setupGlobalMocks();
});

// Import config for testing
import { BACKLOG_MULTI_CONFIG } from "../config";

describe("BacklogSyncMulti.ts", () => {
  beforeEach(() => {
    mockStore.reset();
    setupGlobalMocks();
  });

  describe("BACKLOG_MULTI_CONFIG", () => {
    it("should have correct sync configs", () => {
      expect(BACKLOG_MULTI_CONFIG.SYNC_CONFIGS).toHaveLength(2);
      expect(BACKLOG_MULTI_CONFIG.SYNC_CONFIGS[0].name).toBe("tasks");
      expect(BACKLOG_MULTI_CONFIG.SYNC_CONFIGS[1].name).toBe("incidents");
    });

    it("should have category filter for incidents", () => {
      const incidentConfig = BACKLOG_MULTI_CONFIG.SYNC_CONFIGS.find(
        (c) => c.name === "incidents"
      );
      expect(incidentConfig?.categoryFilter).toContain("システム障害");
      expect(incidentConfig?.categoryFilter).toContain("緊急対応");
    });

    it("should have no category filter for tasks", () => {
      const taskConfig = BACKLOG_MULTI_CONFIG.SYNC_CONFIGS.find(
        (c) => c.name === "tasks"
      );
      expect(taskConfig?.categoryFilter).toBeNull();
    });
  });
});

// Test pure utility functions by extracting their logic
describe("Utility functions", () => {
  describe("convertBacklogTextToMarkdown", () => {
    // Re-implement the function logic for testing
    function convertBacklogTextToMarkdown(text: string): string {
      if (!text) return "";

      let markdown = text;

      markdown = markdown.replace(/^\*([^\*\n]+)$/gm, "## $1");
      markdown = markdown.replace(/^\*\*([^\*\n]+)$/gm, "### $1");
      markdown = markdown.replace(/^\*\*\*([^\*\n]+)$/gm, "#### $1");
      markdown = markdown.replace(/^\+/gm, "1.");
      markdown = markdown.replace(/%%([^%]+)%%/g, "~~$1~~");
      markdown = markdown.replace(/&color\([^)]+\)\{([^}]+)\}/g, "$1");

      return markdown;
    }

    it("should convert Backlog heading * to markdown ##", () => {
      const input = "*Heading 1";
      const result = convertBacklogTextToMarkdown(input);
      expect(result).toBe("## Heading 1");
    });

    it("should convert Backlog heading ** to markdown ###", () => {
      const input = "**Heading 2";
      const result = convertBacklogTextToMarkdown(input);
      expect(result).toBe("### Heading 2");
    });

    it("should convert Backlog heading *** to markdown ####", () => {
      const input = "***Heading 3";
      const result = convertBacklogTextToMarkdown(input);
      expect(result).toBe("#### Heading 3");
    });

    it("should convert Backlog numbered list + to 1.", () => {
      const input = "+ First item\n+ Second item";
      const result = convertBacklogTextToMarkdown(input);
      expect(result).toBe("1. First item\n1. Second item");
    });

    it("should convert Backlog strikethrough %%text%% to ~~text~~", () => {
      const input = "This is %%deleted%% text";
      const result = convertBacklogTextToMarkdown(input);
      expect(result).toBe("This is ~~deleted~~ text");
    });

    it("should remove Backlog color formatting", () => {
      const input = "&color(red){important text}";
      const result = convertBacklogTextToMarkdown(input);
      expect(result).toBe("important text");
    });

    it("should return empty string for null/empty input", () => {
      expect(convertBacklogTextToMarkdown("")).toBe("");
    });

    it("should handle mixed formatting", () => {
      const input = "*Heading\n+ Item 1\n+ Item 2\n%%deleted%%";
      const result = convertBacklogTextToMarkdown(input);
      expect(result).toContain("## Heading");
      expect(result).toContain("1. Item 1");
      expect(result).toContain("~~deleted~~");
    });
  });

  describe("formatDate", () => {
    // Re-implement the function logic for testing
    function formatDate(dateString: string): string {
      const date = new Date(dateString);
      const pad = (n: number) => n.toString().padStart(2, "0");
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
    }

    it("should format ISO date string correctly", () => {
      const result = formatDate("2024-03-15T10:30:00Z");
      // Note: Result depends on local timezone
      expect(result).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    });

    it("should handle different date formats", () => {
      const result = formatDate("2024-01-01");
      expect(result).toContain("2024-01-01");
    });
  });
});

describe("Sync configuration validation", () => {
  it("should have required keys for each sync config", () => {
    for (const config of BACKLOG_MULTI_CONFIG.SYNC_CONFIGS) {
      expect(config.name).toBeDefined();
      expect(config.spaceIdKey).toBeDefined();
      expect(config.apiKeyKey).toBeDefined();
      expect(config.folderName).toBeDefined();
      expect(config.filePrefix).toBeDefined();
      expect(typeof config.includeComments).toBe("boolean");
    }
  });

  it("should have unique names for each config", () => {
    const names = BACKLOG_MULTI_CONFIG.SYNC_CONFIGS.map((c) => c.name);
    const uniqueNames = new Set(names);
    expect(uniqueNames.size).toBe(names.length);
  });

  it("should have unique folder names for each config", () => {
    const folders = BACKLOG_MULTI_CONFIG.SYNC_CONFIGS.map((c) => c.folderName);
    const uniqueFolders = new Set(folders);
    expect(uniqueFolders.size).toBe(folders.length);
  });

  it("should have valid file prefix format", () => {
    for (const config of BACKLOG_MULTI_CONFIG.SYNC_CONFIGS) {
      expect(config.filePrefix).toMatch(/^[A-Z]+-$/);
    }
  });
});
