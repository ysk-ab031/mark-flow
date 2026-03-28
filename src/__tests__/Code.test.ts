import { describe, it, expect, beforeEach, beforeAll } from "bun:test";
import {
  setupGlobalMocks,
  mockStore,
  createTestFolder,
  createTestFile,
  MockSheet,
  MockSpreadsheet,
} from "./setup";

// Setup mocks before importing the module
beforeAll(() => {
  setupGlobalMocks();
});

// Import after mocks are set up
import {
  doGet,
  getOrCreateFolder,
  getTaskListFromFolder,
  getTaskContent,
  addComment,
  getComments,
  updateComment,
  deleteComment,
  updateStatus,
  getCurrentUser,
  getCommentStats,
} from "../Code";

describe("Code.ts", () => {
  beforeEach(() => {
    mockStore.reset();
    // Re-setup root folder after reset
    setupGlobalMocks();
  });

  describe("doGet", () => {
    it("should return HtmlOutput with correct title", () => {
      const result = doGet();
      expect(result).toBeDefined();
      // The mock returns an object with chainable methods
      expect(typeof result.setTitle).toBe("function");
    });
  });

  describe("getOrCreateFolder", () => {
    it("should create a new folder if it does not exist", () => {
      const folder = getOrCreateFolder("testFolder");
      expect(folder).toBeDefined();
      expect(folder.getName()).toBe("testFolder");
    });

    it("should return existing folder if it exists", () => {
      const folder1 = getOrCreateFolder("existingFolder");
      const folder2 = getOrCreateFolder("existingFolder");
      expect(folder1.getId()).toBe(folder2.getId());
    });

    it("should create subfolder in parent folder", () => {
      const parent = getOrCreateFolder("parentFolder");
      const child = getOrCreateFolder("childFolder", parent);
      expect(child).toBeDefined();
      expect(child.getName()).toBe("childFolder");
    });
  });

  describe("getTaskListFromFolder", () => {
    it("should return empty array when folder has no markdown files", () => {
      const tasks = getTaskListFromFolder("emptyFolder");
      expect(tasks).toEqual([]);
    });

    it("should return markdown files from folder", () => {
      const folder = createTestFolder("tasks");
      createTestFile("task1.md", "# Task 1", folder);
      createTestFile("task2.md", "# Task 2", folder);
      createTestFile("readme.txt", "Not a task", folder);

      const tasks = getTaskListFromFolder("tasks");
      expect(tasks.length).toBe(2);
      expect(tasks.every((t) => t.name.endsWith(".md"))).toBe(true);
    });

    it("should sort tasks by lastUpdated descending", () => {
      // Use unique folder name to avoid conflicts with other tests
      const folder = createTestFolder("sortTestFolder");
      const file1 = createTestFile("old.md", "Old task", folder);
      // Manually set older date
      (file1 as unknown as { lastUpdated: Date }).lastUpdated = new Date("2024-01-01");

      createTestFile("new.md", "New task", folder);

      const tasks = getTaskListFromFolder("sortTestFolder");
      expect(tasks.length).toBe(2);
      expect(tasks[0].name).toBe("new.md");
      expect(tasks[1].name).toBe("old.md");
    });
  });

  describe("getTaskContent", () => {
    it("should return file content", () => {
      const file = createTestFile("test.md", "# Test Content\n\nBody text");
      mockStore.files.set(file.getId(), file);

      const content = getTaskContent(file.getId());
      expect(content.name).toBe("test.md");
      expect(content.content).toBe("# Test Content\n\nBody text");
      expect(content.id).toBe(file.getId());
    });

    it("should throw error for non-existent file", () => {
      expect(() => getTaskContent("non-existent-id")).toThrow();
    });
  });

  describe("getCurrentUser", () => {
    it("should return current user email", () => {
      const email = getCurrentUser();
      expect(email).toBe("test@example.com");
    });
  });

  describe("updateStatus", () => {
    it("should add new status entry", () => {
      const file = createTestFile("task.md", "# Task");
      const result = updateStatus(file.getId(), "進行中");

      expect(result.success).toBe(true);
      expect(result.status).toBe("進行中");
    });
  });
});

describe("Comment operations", () => {
  beforeEach(() => {
    mockStore.reset();
    setupGlobalMocks();
  });

  describe("addComment", () => {
    it("should create a comment file and index entry", () => {
      const taskFile = createTestFile("task.md", "# Task");

      const comment = addComment(taskFile.getId(), "This is a test comment");

      expect(comment.content).toBe("This is a test comment");
      expect(comment.taskId).toBe(taskFile.getId());
      expect(comment.author).toBe("test@example.com");
      expect(comment.id).toBeDefined();
    });

    it("should support parent comment for threading", () => {
      const taskFile = createTestFile("task.md", "# Task");

      const parentComment = addComment(taskFile.getId(), "Parent comment");
      const childComment = addComment(
        taskFile.getId(),
        "Reply to parent",
        parentComment.id
      );

      expect(childComment.parentId).toBe(parentComment.id);
    });

    it("should truncate preview for long comments", () => {
      const taskFile = createTestFile("task.md", "# Task");
      const longContent = "A".repeat(200);

      const comment = addComment(taskFile.getId(), longContent);

      expect(comment.preview.length).toBeLessThanOrEqual(103); // 100 + "..."
      expect(comment.preview.endsWith("...")).toBe(true);
    });
  });

  describe("getComments", () => {
    it("should return empty array when no comments exist", () => {
      const taskFile = createTestFile("task.md", "# Task");
      const comments = getComments(taskFile.getId());
      expect(comments).toEqual([]);
    });
  });

  describe("getCommentStats", () => {
    it("should return zero count when no comments", () => {
      const taskFile = createTestFile("task.md", "# Task");
      const stats = getCommentStats(taskFile.getId());

      expect(stats.count).toBe(0);
      expect(stats.lastCommentDate).toBeNull();
    });
  });
});
