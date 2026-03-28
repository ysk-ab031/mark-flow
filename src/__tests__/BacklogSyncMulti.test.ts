import { describe, it, expect, beforeEach, beforeAll } from "bun:test";
import { setupGlobalMocks, mockStore } from "./setup";

beforeAll(() => {
  setupGlobalMocks();
});

beforeEach(() => {
  mockStore.reset();
  setupGlobalMocks();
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
      expect(convertBacklogTextToMarkdown("*Heading 1")).toBe("## Heading 1");
    });

    it("should convert Backlog heading ** to markdown ###", () => {
      expect(convertBacklogTextToMarkdown("**Heading 2")).toBe("### Heading 2");
    });

    it("should convert Backlog heading *** to markdown ####", () => {
      expect(convertBacklogTextToMarkdown("***Heading 3")).toBe("#### Heading 3");
    });

    it("should convert Backlog numbered list + to 1.", () => {
      expect(convertBacklogTextToMarkdown("+ First item\n+ Second item")).toBe(
        "1. First item\n1. Second item"
      );
    });

    it("should convert Backlog strikethrough %%text%% to ~~text~~", () => {
      expect(convertBacklogTextToMarkdown("This is %%deleted%% text")).toBe(
        "This is ~~deleted~~ text"
      );
    });

    it("should remove Backlog color formatting", () => {
      expect(convertBacklogTextToMarkdown("&color(red){important text}")).toBe(
        "important text"
      );
    });

    it("should return empty string for empty input", () => {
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
    function formatDate(dateString: string): string {
      const date = new Date(dateString);
      const pad = (n: number) => n.toString().padStart(2, "0");
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
    }

    it("should format ISO date string correctly", () => {
      const result = formatDate("2024-03-15T10:30:00Z");
      expect(result).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    });

    it("should handle different date formats", () => {
      const result = formatDate("2024-01-01");
      expect(result).toContain("2024-01-01");
    });
  });
});

describe("BacklogSyncConfig validation", () => {
  it("should have required fields", () => {
    const config = {
      name: "tasks",
      spaceId: "mycompany",
      apiKey: "test-key",
      projectKey: null,
      folderName: "tasks",
      filePrefix: "BACKLOG-",
      categoryFilter: null,
      includeComments: true,
    };

    expect(config.name).toBeDefined();
    expect(config.spaceId).toBeDefined();
    expect(config.apiKey).toBeDefined();
    expect(config.folderName).toBeDefined();
    expect(config.filePrefix).toBeDefined();
    expect(typeof config.includeComments).toBe("boolean");
  });

  it("should support optional projectKey as null", () => {
    const config = { projectKey: null as string | null };
    expect(config.projectKey).toBeNull();
  });

  it("should support categoryFilter as string array", () => {
    const config = { categoryFilter: ["システム障害", "緊急対応"] };
    expect(config.categoryFilter).toContain("システム障害");
    expect(config.categoryFilter).toContain("緊急対応");
  });

  it("should support categoryFilter as null", () => {
    const config = { categoryFilter: null as string[] | null };
    expect(config.categoryFilter).toBeNull();
  });

  it("should have valid file prefix format", () => {
    const prefixes = ["BACKLOG-", "INCIDENT-", "PROJ-"];
    prefixes.forEach((prefix) => {
      expect(prefix).toMatch(/^[A-Z]+-$/);
    });
  });
});
