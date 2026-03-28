// GAS Global Objects Mock
// GASグローバルオブジェクトのモック

import { mock } from "bun:test";

// Mock data store
export const mockStore = {
  files: new Map<string, MockFile>(),
  folders: new Map<string, MockFolder>(),
  sheets: new Map<string, MockSheet>(),
  properties: new Map<string, string>(),
  reset() {
    this.files.clear();
    this.folders.clear();
    this.sheets.clear();
    this.properties.clear();
  },
};

// Mock File
export class MockFile {
  private id: string;
  private name: string;
  private content: string;
  private lastUpdated: Date;
  private trashed: boolean = false;

  constructor(id: string, name: string, content: string) {
    this.id = id;
    this.name = name;
    this.content = content;
    this.lastUpdated = new Date();
  }

  getId() {
    return this.id;
  }
  getName() {
    return this.name;
  }
  getBlob() {
    return {
      getDataAsString: () => this.content,
    };
  }
  getLastUpdated() {
    return this.lastUpdated;
  }
  getUrl() {
    return `https://drive.google.com/file/d/${this.id}`;
  }
  setContent(content: string) {
    this.content = content;
    this.lastUpdated = new Date();
  }
  setTrashed(trashed: boolean) {
    this.trashed = trashed;
  }
  isTrashed() {
    return this.trashed;
  }
  moveTo(_folder: MockFolder) {
    // Mock implementation
  }
}

// Mock Folder
export class MockFolder {
  private id: string;
  private name: string;
  private files: MockFile[] = [];
  private subFolders: MockFolder[] = [];

  constructor(id: string, name: string) {
    this.id = id;
    this.name = name;
  }

  getId() {
    return this.id;
  }
  getName() {
    return this.name;
  }

  getFiles() {
    let index = 0;
    const files = this.files;
    return {
      hasNext() {
        return index < files.length;
      },
      next() {
        return files[index++];
      },
    };
  }

  getFilesByName(name: string) {
    const matchedFiles = this.files.filter((f) => f.getName() === name);
    let index = 0;
    return {
      hasNext() {
        return index < matchedFiles.length;
      },
      next() {
        return matchedFiles[index++];
      },
    };
  }

  getFoldersByName(name: string) {
    const matchedFolders = this.subFolders.filter((f) => f.getName() === name);
    let index = 0;
    return {
      hasNext() {
        return index < matchedFolders.length;
      },
      next() {
        return matchedFolders[index++];
      },
    };
  }

  createFile(name: string, content: string, _mimeType?: string) {
    const file = new MockFile(`file-${Date.now()}`, name, content);
    this.files.push(file);
    mockStore.files.set(file.getId(), file);
    return file;
  }

  createFolder(name: string) {
    const folder = new MockFolder(`folder-${Date.now()}`, name);
    this.subFolders.push(folder);
    mockStore.folders.set(folder.getId(), folder);
    return folder;
  }

  addFile(file: MockFile) {
    this.files.push(file);
  }

  addFolder(folder: MockFolder) {
    this.subFolders.push(folder);
  }
}

// Mock Sheet
export class MockSheet {
  private name: string;
  private data: unknown[][] = [];

  constructor(name: string) {
    this.name = name;
  }

  getName() {
    return this.name;
  }

  getDataRange() {
    return {
      getValues: () => [...this.data],
    };
  }

  getRange(row: number, col: number) {
    return {
      setValue: (value: unknown) => {
        while (this.data.length < row) {
          this.data.push([]);
        }
        while (this.data[row - 1].length < col) {
          this.data[row - 1].push(null);
        }
        this.data[row - 1][col - 1] = value;
      },
      getValue: () => this.data[row - 1]?.[col - 1],
    };
  }

  appendRow(row: unknown[]) {
    this.data.push([...row]);
  }

  deleteRow(rowIndex: number) {
    this.data.splice(rowIndex - 1, 1);
  }

  setData(data: unknown[][]) {
    this.data = data;
  }

  getData() {
    return this.data;
  }
}

// Mock Spreadsheet
export class MockSpreadsheet {
  private id: string;
  private sheets: Map<string, MockSheet> = new Map();

  constructor(id: string) {
    this.id = id;
  }

  getId() {
    return this.id;
  }

  getSheetByName(name: string) {
    return this.sheets.get(name) || null;
  }

  insertSheet(name: string) {
    const sheet = new MockSheet(name);
    this.sheets.set(name, sheet);
    return sheet;
  }

  addSheet(sheet: MockSheet) {
    this.sheets.set(sheet.getName(), sheet);
  }
}

// Root folder
const rootFolder = new MockFolder("root", "My Drive");
mockStore.folders.set("root", rootFolder);

// Setup global mocks
export function setupGlobalMocks() {
  // DriveApp mock
  (globalThis as Record<string, unknown>).DriveApp = {
    getRootFolder: () => rootFolder,
    getFileById: (id: string) => {
      const file = mockStore.files.get(id);
      if (!file) throw new Error(`File not found: ${id}`);
      return file;
    },
    getFolderById: (id: string) => {
      const folder = mockStore.folders.get(id);
      if (!folder) throw new Error(`Folder not found: ${id}`);
      return folder;
    },
  };

  // SpreadsheetApp mock
  const spreadsheets = new Map<string, MockSpreadsheet>();
  (globalThis as Record<string, unknown>).SpreadsheetApp = {
    create: (name: string) => {
      const ss = new MockSpreadsheet(`ss-${Date.now()}`);
      spreadsheets.set(ss.getId(), ss);
      // Create file for the spreadsheet
      const file = new MockFile(ss.getId(), name, "");
      mockStore.files.set(ss.getId(), file);
      return ss;
    },
    open: (file: MockFile) => {
      return spreadsheets.get(file.getId()) || new MockSpreadsheet(file.getId());
    },
    getUi: () => ({
      alert: mock(() => {}),
      prompt: mock(() => ({
        getSelectedButton: () => ({ OK: "OK" }).OK,
        getResponseText: () => "test",
      })),
      ButtonSet: { OK: "OK", OK_CANCEL: "OK_CANCEL" },
      Button: { OK: "OK", CANCEL: "CANCEL" },
    }),
  };

  // HtmlService mock
  (globalThis as Record<string, unknown>).HtmlService = {
    createHtmlOutputFromFile: (_filename: string) => ({
      setTitle: function (_title: string) {
        return this;
      },
      setXFrameOptionsMode: function (_mode: unknown) {
        return this;
      },
    }),
    XFrameOptionsMode: {
      ALLOWALL: "ALLOWALL",
    },
  };

  // Session mock
  (globalThis as Record<string, unknown>).Session = {
    getActiveUser: () => ({
      getEmail: () => "test@example.com",
    }),
    getScriptTimeZone: () => "Asia/Tokyo",
  };

  // PropertiesService mock
  (globalThis as Record<string, unknown>).PropertiesService = {
    getScriptProperties: () => ({
      getProperty: (key: string) => mockStore.properties.get(key) || null,
      setProperty: (key: string, value: string) => {
        mockStore.properties.set(key, value);
      },
    }),
  };

  // Utilities mock
  (globalThis as Record<string, unknown>).Utilities = {
    getUuid: () => `uuid-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    formatDate: (date: Date, _timezone: string, format: string) => {
      const pad = (n: number) => n.toString().padStart(2, "0");
      return format
        .replace("yyyy", date.getFullYear().toString())
        .replace("MM", pad(date.getMonth() + 1))
        .replace("dd", pad(date.getDate()))
        .replace("HH", pad(date.getHours()))
        .replace("mm", pad(date.getMinutes()))
        .replace("ss", pad(date.getSeconds()));
    },
    sleep: (_ms: number) => {},
  };

  // Logger mock
  (globalThis as Record<string, unknown>).Logger = {
    log: mock((..._args: unknown[]) => {}),
  };

  // MimeType mock
  (globalThis as Record<string, unknown>).MimeType = {
    PLAIN_TEXT: "text/plain",
  };

  // UrlFetchApp mock
  (globalThis as Record<string, unknown>).UrlFetchApp = {
    fetch: mock((_url: string, _options?: unknown) => ({
      getResponseCode: () => 200,
      getContentText: () => "{}",
    })),
  };

  // ScriptApp mock
  const triggers: { handler: string; delete: () => void }[] = [];
  (globalThis as Record<string, unknown>).ScriptApp = {
    getProjectTriggers: () => triggers,
    deleteTrigger: (trigger: { delete: () => void }) => {
      trigger.delete();
    },
    newTrigger: (functionName: string) => ({
      timeBased: () => ({
        everyHours: (_hours: number) => ({
          create: () => {
            triggers.push({
              handler: functionName,
              delete: () => {
                const idx = triggers.findIndex((t) => t.handler === functionName);
                if (idx >= 0) triggers.splice(idx, 1);
              },
            });
          },
        }),
      }),
    }),
  };
}

// Helper to create test fixtures
export function createTestFolder(name: string, parent?: MockFolder): MockFolder {
  const folder = new MockFolder(`folder-${Date.now()}-${Math.random()}`, name);
  mockStore.folders.set(folder.getId(), folder);
  if (parent) {
    parent.addFolder(folder);
  } else {
    rootFolder.addFolder(folder);
  }
  return folder;
}

export function createTestFile(
  name: string,
  content: string,
  folder?: MockFolder
): MockFile {
  const file = new MockFile(`file-${Date.now()}-${Math.random()}`, name, content);
  mockStore.files.set(file.getId(), file);
  if (folder) {
    folder.addFile(file);
  }
  return file;
}
