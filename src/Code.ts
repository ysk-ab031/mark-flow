// Google Apps Script - マークダウン課題管理システム
// Code.ts - 本番版（コメントファイル保存方式）

import { CONFIG } from "./config";

// メインのHTML表示
export function doGet(): GoogleAppsScript.HTML.HtmlOutput {
  return HtmlService.createHtmlOutputFromFile("index")
    .setTitle("課題管理システム")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// フォルダの取得または作成
export function getOrCreateFolder(
  folderName: string,
  parentFolder?: GoogleAppsScript.Drive.Folder
): GoogleAppsScript.Drive.Folder {
  try {
    const parent = parentFolder || DriveApp.getRootFolder();
    const folders = parent.getFoldersByName(folderName);

    if (folders.hasNext()) {
      return folders.next();
    } else {
      Logger.log(`Creating folder: ${folderName}`);
      return parent.createFolder(folderName);
    }
  } catch (error) {
    const e = error as Error;
    Logger.log(`ERROR in getOrCreateFolder(${folderName}): ${e.message}`);
    throw error;
  }
}

// コメント管理スプレッドシートの取得または作成
export function getOrCreateCommentsSpreadsheet(): GoogleAppsScript.Spreadsheet.Spreadsheet {
  try {
    const dataFolder = getOrCreateFolder(CONFIG.DATA_FOLDER_NAME);
    const files = dataFolder.getFilesByName("comments_data");

    let spreadsheet: GoogleAppsScript.Spreadsheet.Spreadsheet;
    if (files.hasNext()) {
      spreadsheet = SpreadsheetApp.open(files.next());
    } else {
      Logger.log("Creating comments_data spreadsheet");
      spreadsheet = SpreadsheetApp.create("comments_data");
      const file = DriveApp.getFileById(spreadsheet.getId());
      file.moveTo(dataFolder);
    }

    // コメントインデックスシートの初期化
    let commentsSheet = spreadsheet.getSheetByName(CONFIG.COMMENTS_SHEET_NAME);
    if (!commentsSheet) {
      commentsSheet = spreadsheet.insertSheet(CONFIG.COMMENTS_SHEET_NAME);
      commentsSheet.appendRow([
        "コメントID",
        "タスクID",
        "コメントファイルID",
        "投稿者",
        "投稿日時",
        "親コメントID",
        "プレビュー",
      ]);
    }

    // ステータスシートの初期化
    let statusSheet = spreadsheet.getSheetByName(CONFIG.STATUS_SHEET_NAME);
    if (!statusSheet) {
      statusSheet = spreadsheet.insertSheet(CONFIG.STATUS_SHEET_NAME);
      statusSheet.appendRow(["タスクID", "ステータス", "更新日時", "更新者"]);
    }

    return spreadsheet;
  } catch (error) {
    const e = error as Error;
    Logger.log(`ERROR in getOrCreateCommentsSpreadsheet: ${e.message}`);
    throw error;
  }
}

// コメント保存用フォルダの取得または作成
export function getOrCreateCommentsFolder(): GoogleAppsScript.Drive.Folder {
  const dataFolder = getOrCreateFolder(CONFIG.DATA_FOLDER_NAME);
  return getOrCreateFolder(CONFIG.COMMENTS_FOLDER_NAME, dataFolder);
}

interface Task {
  id: string;
  name: string;
  url: string;
  lastUpdated: number;
  status: string;
  folder: string;
}

// マークダウンファイル一覧の取得（フォルダ指定版）
export function getTaskListFromFolder(folderName?: string): Task[] {
  try {
    Logger.log(`getTaskListFromFolder: ${folderName}`);

    // フォルダ名が指定されていない場合はtasksフォルダ
    const targetFolderName = folderName || CONFIG.TASKS_FOLDER_NAME;

    const tasksFolder = getOrCreateFolder(targetFolderName);
    const files = tasksFolder.getFiles();
    const tasks: Task[] = [];

    // ステータス情報を取得
    const spreadsheet = getOrCreateCommentsSpreadsheet();
    const statusSheet = spreadsheet.getSheetByName(CONFIG.STATUS_SHEET_NAME);

    let statusData: unknown[][] = [];
    try {
      if (statusSheet) {
        statusData = statusSheet.getDataRange().getValues();
      }
    } catch {
      Logger.log("Status sheet is empty");
    }

    // ステータスマップを作成
    const statusMap: Record<string, string> = {};
    for (let i = 1; i < statusData.length; i++) {
      if (statusData[i] && statusData[i][0]) {
        statusMap[statusData[i][0] as string] = statusData[i][1] as string;
      }
    }

    // ファイル一覧を処理
    while (files.hasNext()) {
      const file = files.next();
      const fileName = file.getName();

      if (fileName.endsWith(".md")) {
        const lastUpdated = file.getLastUpdated();

        tasks.push({
          id: file.getId(),
          name: fileName,
          url: file.getUrl(),
          lastUpdated: lastUpdated.getTime(),
          status: statusMap[file.getId()] || "未着手",
          folder: targetFolderName,
        });
      }
    }

    // 更新日時でソート
    tasks.sort((a, b) => b.lastUpdated - a.lastUpdated);

    Logger.log(
      `getTaskListFromFolder: Returning ${tasks.length} tasks from ${targetFolderName}`
    );
    return tasks;
  } catch (error) {
    const e = error as Error;
    Logger.log(`ERROR in getTaskListFromFolder: ${e.message}`);
    Logger.log(`Stack: ${e.stack}`);
    return [];
  }
}

// マークダウンファイル一覧の取得（後方互換性のため残す）
export function getTaskList(): Task[] {
  return getTaskListFromFolder(CONFIG.TASKS_FOLDER_NAME);
}

interface TaskContent {
  id: string;
  name: string;
  content: string;
  lastUpdated: number;
}

// マークダウンファイルの内容取得
export function getTaskContent(fileId: string): TaskContent {
  try {
    const file = DriveApp.getFileById(fileId);
    const content = file.getBlob().getDataAsString("UTF-8");

    return {
      id: fileId,
      name: file.getName(),
      content: content,
      lastUpdated: file.getLastUpdated().getTime(),
    };
  } catch (error) {
    const e = error as Error;
    Logger.log(`ERROR in getTaskContent: ${e.message}`);
    throw new Error("課題の取得に失敗しました: " + e.message);
  }
}

interface Comment {
  id: string;
  taskId: string;
  fileId: string;
  content: string;
  author: string;
  timestamp: string;
  parentId: string | null;
  preview: string;
}

// コメント一覧の取得（ファイルベース）
export function getComments(taskId: string): Comment[] {
  try {
    const spreadsheet = getOrCreateCommentsSpreadsheet();
    const sheet = spreadsheet.getSheetByName(CONFIG.COMMENTS_SHEET_NAME);

    let data: unknown[][] = [];
    try {
      if (sheet) {
        data = sheet.getDataRange().getValues();
      }
    } catch {
      Logger.log("Comments sheet is empty");
      return [];
    }

    const comments: Comment[] = [];

    for (let i = 1; i < data.length; i++) {
      if (data[i][1] === taskId) {
        const commentFileId = data[i][2] as string;
        let content = "";

        try {
          const commentFile = DriveApp.getFileById(commentFileId);
          content = commentFile.getBlob().getDataAsString("UTF-8");
        } catch (fileError) {
          Logger.log("Error reading comment file: " + String(fileError));
          content = "[コメントファイルが見つかりません]";
        }

        // Dateオブジェクトを文字列に変換
        const timestamp = data[i][4];
        const timestampStr =
          timestamp instanceof Date ? timestamp.toISOString() : String(timestamp);

        comments.push({
          id: data[i][0] as string,
          taskId: data[i][1] as string,
          fileId: commentFileId,
          content: content,
          author: data[i][3] as string,
          timestamp: timestampStr,
          parentId: (data[i][5] as string) || null,
          preview: (data[i][6] as string) || content.substring(0, 100),
        });
      }
    }

    // 投稿日時でソート
    comments.sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    return comments;
  } catch (error) {
    const e = error as Error;
    Logger.log(`ERROR in getComments: ${e.message}`);
    return [];
  }
}

// コメントの追加（ファイルベース）
export function addComment(taskId: string, content: string, parentId?: string): Comment {
  try {
    const spreadsheet = getOrCreateCommentsSpreadsheet();
    const sheet = spreadsheet.getSheetByName(CONFIG.COMMENTS_SHEET_NAME);
    const commentsFolder = getOrCreateCommentsFolder();

    if (!sheet) {
      throw new Error("Comments sheet not found");
    }

    const commentId = Utilities.getUuid();
    const author = Session.getActiveUser().getEmail();
    const timestamp = new Date();

    // コメント内容をファイルとして保存
    const fileName = `comment_${commentId}.md`;
    const commentFile = commentsFolder.createFile(fileName, content, MimeType.PLAIN_TEXT);
    const commentFileId = commentFile.getId();

    // プレビュー用テキスト（最初の100文字）
    const preview = content.length > 100 ? content.substring(0, 100) + "..." : content;

    // インデックスシートに登録
    sheet.appendRow([
      commentId,
      taskId,
      commentFileId,
      author,
      timestamp,
      parentId || "",
      preview,
    ]);

    return {
      id: commentId,
      taskId: taskId,
      fileId: commentFileId,
      content: content,
      author: author,
      timestamp: timestamp.toISOString(),
      parentId: parentId || null,
      preview: preview,
    };
  } catch (error) {
    const e = error as Error;
    Logger.log(`ERROR in addComment: ${e.message}`);
    throw new Error("コメントの追加に失敗しました: " + e.message);
  }
}

interface UpdateResult {
  success: boolean;
  content?: string;
  status?: string;
}

// コメントの更新（ファイルベース）
export function updateComment(commentId: string, newContent: string): UpdateResult {
  try {
    const spreadsheet = getOrCreateCommentsSpreadsheet();
    const sheet = spreadsheet.getSheetByName(CONFIG.COMMENTS_SHEET_NAME);

    if (!sheet) {
      throw new Error("Comments sheet not found");
    }

    const data = sheet.getDataRange().getValues();

    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === commentId) {
        const commentFileId = data[i][2] as string;

        // ファイル内容を更新
        const commentFile = DriveApp.getFileById(commentFileId);
        commentFile.setContent(newContent);

        // プレビューを更新
        const preview =
          newContent.length > 100 ? newContent.substring(0, 100) + "..." : newContent;
        sheet.getRange(i + 1, 7).setValue(preview);

        return { success: true, content: newContent };
      }
    }

    throw new Error("コメントが見つかりません");
  } catch (error) {
    const e = error as Error;
    Logger.log(`ERROR in updateComment: ${e.message}`);
    throw new Error("コメントの更新に失敗しました: " + e.message);
  }
}

// コメントの削除
export function deleteComment(commentId: string): UpdateResult {
  try {
    const spreadsheet = getOrCreateCommentsSpreadsheet();
    const sheet = spreadsheet.getSheetByName(CONFIG.COMMENTS_SHEET_NAME);

    if (!sheet) {
      throw new Error("Comments sheet not found");
    }

    const data = sheet.getDataRange().getValues();

    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === commentId) {
        const commentFileId = data[i][2] as string;

        // ファイルを削除
        try {
          const commentFile = DriveApp.getFileById(commentFileId);
          commentFile.setTrashed(true);
        } catch (fileError) {
          Logger.log("Error deleting comment file: " + String(fileError));
        }

        // インデックスから削除
        sheet.deleteRow(i + 1);

        return { success: true };
      }
    }

    throw new Error("コメントが見つかりません");
  } catch (error) {
    const e = error as Error;
    Logger.log(`ERROR in deleteComment: ${e.message}`);
    throw new Error("コメントの削除に失敗しました: " + e.message);
  }
}

// ステータスの更新
export function updateStatus(taskId: string, status: string): UpdateResult {
  try {
    const spreadsheet = getOrCreateCommentsSpreadsheet();
    const sheet = spreadsheet.getSheetByName(CONFIG.STATUS_SHEET_NAME);

    if (!sheet) {
      throw new Error("Status sheet not found");
    }

    let data: unknown[][] = [];
    try {
      data = sheet.getDataRange().getValues();
    } catch {
      data = [["タスクID", "ステータス", "更新日時", "更新者"]];
    }

    const author = Session.getActiveUser().getEmail();
    const timestamp = new Date();

    // 既存のステータスを検索
    let rowIndex = -1;
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === taskId) {
        rowIndex = i + 1;
        break;
      }
    }

    if (rowIndex > 0) {
      sheet.getRange(rowIndex, 2).setValue(status);
      sheet.getRange(rowIndex, 3).setValue(timestamp);
      sheet.getRange(rowIndex, 4).setValue(author);
    } else {
      sheet.appendRow([taskId, status, timestamp, author]);
    }

    return { success: true, status: status };
  } catch (error) {
    const e = error as Error;
    Logger.log(`ERROR in updateStatus: ${e.message}`);
    throw new Error("ステータスの更新に失敗しました: " + e.message);
  }
}

// 現在のユーザー情報を取得
export function getCurrentUser(): string {
  try {
    return Session.getActiveUser().getEmail();
  } catch (error) {
    const e = error as Error;
    Logger.log(`ERROR in getCurrentUser: ${e.message}`);
    return "unknown@example.com";
  }
}

interface CommentStats {
  count: number;
  lastCommentDate: string | null;
}

// コメント統計情報の取得
export function getCommentStats(taskId: string): CommentStats {
  try {
    const spreadsheet = getOrCreateCommentsSpreadsheet();
    const sheet = spreadsheet.getSheetByName(CONFIG.COMMENTS_SHEET_NAME);

    let data: unknown[][] = [];
    try {
      if (sheet) {
        data = sheet.getDataRange().getValues();
      }
    } catch {
      return { count: 0, lastCommentDate: null };
    }

    let count = 0;
    let lastCommentDate: Date | null = null;

    for (let i = 1; i < data.length; i++) {
      if (data[i][1] === taskId) {
        count++;
        const commentDate = new Date(data[i][4] as string);
        if (!lastCommentDate || commentDate > lastCommentDate) {
          lastCommentDate = commentDate;
        }
      }
    }

    return {
      count: count,
      lastCommentDate: lastCommentDate ? lastCommentDate.toISOString() : null,
    };
  } catch (error) {
    const e = error as Error;
    Logger.log(`ERROR in getCommentStats: ${e.message}`);
    return { count: 0, lastCommentDate: null };
  }
}

// ステータスを同期する関数（BacklogSyncから使用）
export function syncIssueStatus(fileId: string, statusName: string): void {
  try {
    updateStatus(fileId, statusName);
  } catch (error) {
    const e = error as Error;
    Logger.log(`ERROR in syncIssueStatus: ${e.message}`);
  }
}
