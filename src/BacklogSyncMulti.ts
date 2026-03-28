// BacklogSyncMulti.ts - 複数Backlogスペース対応同期スクリプト
// カテゴリフィルタリング機能付き

import { BACKLOG_MULTI_CONFIG, type SyncConfig } from "./config";
import {
  getOrCreateFolder,
  getOrCreateCommentsSpreadsheet,
  syncIssueStatus,
} from "./Code";

interface BacklogCredentials {
  name: string;
  spaceId: string;
  apiKey: string;
  projectKey: string | null;
  baseUrl: string;
}

interface BacklogIssue {
  id: number;
  issueKey: string;
  summary: string;
  description: string | null;
  status: { name: string };
  priority: { name: string };
  assignee: { name: string } | null;
  createdUser: { name: string };
  created: string;
  updated: string;
  startDate: string | null;
  dueDate: string | null;
  estimatedHours: number | null;
  actualHours: number | null;
  category: { name: string }[] | null;
  versions: { name: string }[] | null;
  milestone: { name: string }[] | null;
}

interface BacklogComment {
  content: string | null;
  createdUser: { name: string };
  created: string;
}

interface IssueDetail {
  issue: BacklogIssue;
  comments: BacklogComment[];
}

interface SyncResult {
  name: string;
  total: number;
  created: number;
  updated: number;
  skipped: number;
  errors: number;
  error?: string;
}

interface SyncAllResult {
  success: boolean;
  duration: number;
  results: SyncResult[];
}

/**
 * 複数スペースの環境変数を一括設定（初回実行時）
 */
export function setupMultiBacklogCredentials(): void {
  const ui = SpreadsheetApp.getUi();
  const props = PropertiesService.getScriptProperties();

  ui.alert(
    "複数Backlogスペース設定",
    "2つのBacklogスペースの認証情報を設定します。\n\n" +
      "1. タスク管理用Backlog\n" +
      "2. システム障害管理用Backlog",
    ui.ButtonSet.OK
  );

  // タスク管理用Backlog
  ui.alert(
    "1/2: タスク管理用Backlog",
    "タスク管理用のBacklog情報を入力してください",
    ui.ButtonSet.OK
  );

  const tasksSpaceId = ui.prompt(
    "スペースID（タスク管理用）",
    "スペースIDを入力:",
    ui.ButtonSet.OK_CANCEL
  );
  if (tasksSpaceId.getSelectedButton() === ui.Button.OK) {
    props.setProperty("BACKLOG_TASKS_SPACE_ID", tasksSpaceId.getResponseText());
  }

  const tasksApiKey = ui.prompt(
    "APIキー（タスク管理用）",
    "APIキーを入力:",
    ui.ButtonSet.OK_CANCEL
  );
  if (tasksApiKey.getSelectedButton() === ui.Button.OK) {
    props.setProperty("BACKLOG_TASKS_API_KEY", tasksApiKey.getResponseText());
  }

  const tasksProjectKey = ui.prompt(
    "プロジェクトキー（タスク管理用・オプション）",
    "空欄で全プロジェクト:",
    ui.ButtonSet.OK_CANCEL
  );
  if (
    tasksProjectKey.getSelectedButton() === ui.Button.OK &&
    tasksProjectKey.getResponseText()
  ) {
    props.setProperty("BACKLOG_TASKS_PROJECT_KEY", tasksProjectKey.getResponseText());
  }

  // システム障害管理用Backlog
  ui.alert(
    "2/2: システム障害管理用Backlog",
    "システム障害管理用のBacklog情報を入力してください",
    ui.ButtonSet.OK
  );

  const incidentSpaceId = ui.prompt(
    "スペースID（障害管理用）",
    "スペースIDを入力:",
    ui.ButtonSet.OK_CANCEL
  );
  if (incidentSpaceId.getSelectedButton() === ui.Button.OK) {
    props.setProperty("BACKLOG_INCIDENT_SPACE_ID", incidentSpaceId.getResponseText());
  }

  const incidentApiKey = ui.prompt(
    "APIキー（障害管理用）",
    "APIキーを入力:",
    ui.ButtonSet.OK_CANCEL
  );
  if (incidentApiKey.getSelectedButton() === ui.Button.OK) {
    props.setProperty("BACKLOG_INCIDENT_API_KEY", incidentApiKey.getResponseText());
  }

  const incidentProjectKey = ui.prompt(
    "プロジェクトキー（障害管理用）",
    "プロジェクトキーを入力:",
    ui.ButtonSet.OK_CANCEL
  );
  if (
    incidentProjectKey.getSelectedButton() === ui.Button.OK &&
    incidentProjectKey.getResponseText()
  ) {
    props.setProperty(
      "BACKLOG_INCIDENT_PROJECT_KEY",
      incidentProjectKey.getResponseText()
    );
  }

  ui.alert("設定完了", "複数スペースの環境変数が保存されました。", ui.ButtonSet.OK);
}

/**
 * 特定の設定の認証情報を取得
 */
function getBacklogCredentialsForConfig(config: SyncConfig): BacklogCredentials {
  const props = PropertiesService.getScriptProperties();
  const spaceId = props.getProperty(config.spaceIdKey);
  const apiKey = props.getProperty(config.apiKeyKey);
  const projectKey = props.getProperty(config.projectKeyKey);

  if (!spaceId || !apiKey) {
    throw new Error(
      `${config.name}のBacklog認証情報が設定されていません。setupMultiBacklogCredentials()を実行してください。`
    );
  }

  return {
    name: config.name,
    spaceId: spaceId,
    apiKey: apiKey,
    projectKey: projectKey,
    baseUrl: `https://${spaceId}.backlog.com/api/v2`,
  };
}

/**
 * Backlog APIリクエスト（設定ベース）
 */
function backlogApiRequestMulti(
  credentials: BacklogCredentials,
  endpoint: string,
  params: Record<string, unknown> = {}
): unknown {
  const allParams: Record<string, unknown> = { ...params, apiKey: credentials.apiKey };

  const queryString = Object.keys(allParams)
    .map((key) => {
      const value = allParams[key];
      if (Array.isArray(value)) {
        return value
          .map((v) => `${encodeURIComponent(key)}[]=${encodeURIComponent(String(v))}`)
          .join("&");
      }
      return `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`;
    })
    .join("&");

  const url = `${credentials.baseUrl}${endpoint}?${queryString}`;

  try {
    const response = UrlFetchApp.fetch(url, {
      method: "get",
      muteHttpExceptions: true,
    });

    const statusCode = response.getResponseCode();

    if (statusCode !== 200) {
      throw new Error(
        `Backlog API Error (${credentials.name}): ${statusCode} - ${response.getContentText()}`
      );
    }

    return JSON.parse(response.getContentText());
  } catch (error) {
    Logger.log(`API Request Error (${credentials.name}): ${String(error)}`);
    throw error;
  }
}

/**
 * カテゴリでフィルタリングした課題一覧を取得
 */
function getBacklogIssuesFiltered(
  credentials: BacklogCredentials,
  config: SyncConfig
): BacklogIssue[] {
  const params: Record<string, unknown> = {
    count: 100,
    order: "desc",
  };

  // プロジェクトキーが指定されている場合
  if (credentials.projectKey) {
    const project = backlogApiRequestMulti(
      credentials,
      `/projects/${credentials.projectKey}`
    ) as { id: number };
    params.projectId = [project.id];
  }

  let allIssues: BacklogIssue[] = [];
  let offset = 0;

  // ページネーション対応
  while (true) {
    params.offset = offset;
    const issues = backlogApiRequestMulti(
      credentials,
      "/issues",
      params
    ) as BacklogIssue[];

    if (issues.length === 0) {
      break;
    }

    allIssues = allIssues.concat(issues);
    offset += issues.length;

    if (offset % 100 === 0) {
      Utilities.sleep(1000);
    }

    // 安全のため1000件で打ち切り
    if (offset >= 1000) {
      Logger.log(
        `警告: ${credentials.name} - 1000件以上の課題があります。最初の1000件のみ取得します。`
      );
      break;
    }
  }

  // カテゴリフィルタリング
  if (config.categoryFilter && config.categoryFilter.length > 0) {
    Logger.log(
      `カテゴリフィルタ適用 (${credentials.name}): ${config.categoryFilter.join(", ")}`
    );

    const filteredIssues = allIssues.filter((issue) => {
      if (!issue.category || issue.category.length === 0) {
        return false;
      }

      // 課題のカテゴリ名を取得
      const issueCategoryNames = issue.category.map((cat) => cat.name);

      // フィルタに指定されたカテゴリのいずれかに一致するか確認
      return config.categoryFilter!.some((filterCat) =>
        issueCategoryNames.includes(filterCat)
      );
    });

    Logger.log(
      `${credentials.name}: ${allIssues.length}件中 ${filteredIssues.length}件をフィルタ`
    );
    return filteredIssues;
  }

  Logger.log(`${credentials.name}: ${allIssues.length}件取得（フィルタなし）`);
  return allIssues;
}

/**
 * 課題の詳細とコメントを取得
 */
function getBacklogIssueDetailMulti(
  credentials: BacklogCredentials,
  issueIdOrKey: string
): IssueDetail {
  const issue = backlogApiRequestMulti(
    credentials,
    `/issues/${issueIdOrKey}`
  ) as BacklogIssue;
  const comments = backlogApiRequestMulti(
    credentials,
    `/issues/${issueIdOrKey}/comments`,
    { count: 100 }
  ) as BacklogComment[];

  return {
    issue: issue,
    comments: comments,
  };
}

/**
 * 日付フォーマット
 */
function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return Utilities.formatDate(date, Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss");
}

/**
 * Backlogのテキスト記法をマークダウンに変換
 */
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

/**
 * マークダウン変換（複数スペース対応）
 */
function convertIssueToMarkdownMulti(
  issueDetail: IssueDetail,
  credentials: BacklogCredentials,
  config: SyncConfig
): string {
  const issue = issueDetail.issue;
  const comments = issueDetail.comments;

  let markdown = "";

  // ヘッダー
  markdown += `# ${issue.summary}\n\n`;

  // メタ情報
  markdown += `## 📋 課題情報\n\n`;
  markdown += `- **Backlogスペース**: ${credentials.name}\n`;
  markdown += `- **課題キー**: ${issue.issueKey}\n`;
  markdown += `- **ステータス**: ${issue.status.name}\n`;
  markdown += `- **優先度**: ${issue.priority.name}\n`;
  markdown += `- **担当者**: ${issue.assignee ? issue.assignee.name : "未割り当て"}\n`;
  markdown += `- **作成者**: ${issue.createdUser.name}\n`;
  markdown += `- **作成日**: ${formatDate(issue.created)}\n`;
  markdown += `- **更新日**: ${formatDate(issue.updated)}\n`;

  if (issue.startDate) {
    markdown += `- **開始日**: ${issue.startDate}\n`;
  }

  if (issue.dueDate) {
    markdown += `- **期限日**: ${issue.dueDate}\n`;
  }

  if (issue.estimatedHours) {
    markdown += `- **予定時間**: ${issue.estimatedHours}時間\n`;
  }

  if (issue.actualHours) {
    markdown += `- **実績時間**: ${issue.actualHours}時間\n`;
  }

  // カテゴリー
  if (issue.category && issue.category.length > 0) {
    markdown += `- **カテゴリー**: ${issue.category.map((c) => c.name).join(", ")}\n`;
  }

  // バージョン
  if (issue.versions && issue.versions.length > 0) {
    markdown += `- **バージョン**: ${issue.versions.map((v) => v.name).join(", ")}\n`;
  }

  // マイルストーン
  if (issue.milestone && issue.milestone.length > 0) {
    markdown += `- **マイルストーン**: ${issue.milestone.map((m) => m.name).join(", ")}\n`;
  }

  markdown += `\n---\n\n`;

  // 詳細
  markdown += `## 📝 詳細\n\n`;
  markdown += convertBacklogTextToMarkdown(issue.description || "詳細なし");
  markdown += `\n\n`;

  // コメント
  if (config.includeComments && comments.length > 0) {
    markdown += `## 💬 コメント (${comments.length}件)\n\n`;

    comments.forEach((comment, index) => {
      markdown += `### コメント #${index + 1}\n\n`;
      markdown += `**投稿者**: ${comment.createdUser.name}  \n`;
      markdown += `**投稿日**: ${formatDate(comment.created)}\n\n`;

      if (comment.content) {
        markdown += convertBacklogTextToMarkdown(comment.content);
      } else {
        markdown += "_(コメントなし)_";
      }

      markdown += `\n\n---\n\n`;
    });
  }

  // Backlogへのリンク
  markdown += `## 🔗 リンク\n\n`;
  markdown += `[Backlogで開く](https://${credentials.spaceId}.backlog.com/view/${issue.issueKey})\n`;

  return markdown;
}

/**
 * 特定の設定に対して同期を実行
 */
function syncConfigToMarkdown(config: SyncConfig): SyncResult {
  Logger.log(`=== ${config.name} 同期開始 ===`);

  try {
    const credentials = getBacklogCredentialsForConfig(config);
    const issues = getBacklogIssuesFiltered(credentials, config);

    Logger.log(`${config.name} 同期対象: ${issues.length}件`);

    // フォルダを取得または作成
    const folder = getOrCreateFolder(config.folderName);

    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    let errorCount = 0;

    issues.forEach((issue, index) => {
      try {
        if ((index + 1) % 10 === 0) {
          Logger.log(`${config.name} 処理中: ${index + 1}/${issues.length}`);
        }

        const fileName = `${config.filePrefix}${issue.issueKey}.md`;

        const existingFiles = folder.getFilesByName(fileName);
        const fileExists = existingFiles.hasNext();
        const existingFile = fileExists ? existingFiles.next() : null;

        const issueUpdated = new Date(issue.updated);

        if (fileExists && existingFile) {
          const fileUpdated = existingFile.getLastUpdated();

          if (fileUpdated >= issueUpdated) {
            skippedCount++;
            return;
          }
        }

        const issueDetail = getBacklogIssueDetailMulti(credentials, issue.issueKey);
        const markdown = convertIssueToMarkdownMulti(issueDetail, credentials, config);

        if (fileExists && existingFile) {
          existingFile.setContent(markdown);
          updatedCount++;
          Logger.log(`${config.name} 更新: ${fileName}`);
        } else {
          folder.createFile(fileName, markdown, MimeType.PLAIN_TEXT);
          createdCount++;
          Logger.log(`${config.name} 作成: ${fileName}`);
        }

        // ステータスを同期
        const fileId =
          fileExists && existingFile
            ? existingFile.getId()
            : folder.getFilesByName(fileName).next().getId();
        syncIssueStatus(fileId, issue.status.name);

        Utilities.sleep(200);
      } catch (error) {
        errorCount++;
        Logger.log(`${config.name} エラー: ${issue.issueKey} - ${String(error)}`);
      }
    });

    Logger.log(`=== ${config.name} 同期完了 ===`);
    Logger.log(
      `作成: ${createdCount}, 更新: ${updatedCount}, スキップ: ${skippedCount}, エラー: ${errorCount}`
    );

    return {
      name: config.name,
      total: issues.length,
      created: createdCount,
      updated: updatedCount,
      skipped: skippedCount,
      errors: errorCount,
    };
  } catch (error) {
    Logger.log(`${config.name} 同期エラー: ${String(error)}`);
    throw error;
  }
}

/**
 * 同期ログの記録（複数スペース対応）
 */
function logMultiSyncResult(result: {
  timestamp: Date;
  duration: number;
  results: SyncResult[];
}): void {
  const spreadsheet = getOrCreateCommentsSpreadsheet();
  let logSheet = spreadsheet.getSheetByName(BACKLOG_MULTI_CONFIG.SYNC_LOG_SHEET_NAME);

  if (!logSheet) {
    logSheet = spreadsheet.insertSheet(BACKLOG_MULTI_CONFIG.SYNC_LOG_SHEET_NAME);
    logSheet.appendRow([
      "同期日時",
      "処理時間(秒)",
      "スペース",
      "総数",
      "作成",
      "更新",
      "スキップ",
      "エラー",
      "エラー詳細",
    ]);
  }

  result.results.forEach((spaceResult) => {
    logSheet!.appendRow([
      result.timestamp,
      result.duration,
      spaceResult.name,
      spaceResult.total,
      spaceResult.created,
      spaceResult.updated,
      spaceResult.skipped,
      spaceResult.errors,
      spaceResult.error || "",
    ]);
  });
}

/**
 * すべての設定に対して同期を実行
 */
export function syncAllBacklogSpaces(): SyncAllResult {
  Logger.log("=== 複数Backlogスペース同期開始 ===");
  const startTime = new Date();

  const results: SyncResult[] = [];

  BACKLOG_MULTI_CONFIG.SYNC_CONFIGS.forEach((config) => {
    try {
      const result = syncConfigToMarkdown(config);
      results.push(result);
    } catch (error) {
      Logger.log(`${config.name} 同期失敗: ${String(error)}`);
      results.push({
        name: config.name,
        total: 0,
        created: 0,
        updated: 0,
        skipped: 0,
        errors: 1,
        error: String(error),
      });
    }
  });

  const endTime = new Date();
  const duration = (endTime.getTime() - startTime.getTime()) / 1000;

  // 同期ログを記録
  logMultiSyncResult({
    timestamp: endTime,
    duration: duration,
    results: results,
  });

  Logger.log("=== 複数Backlogスペース同期完了 ===");
  Logger.log(`総処理時間: ${duration}秒`);

  results.forEach((result) => {
    Logger.log(
      `[${result.name}] 作成:${result.created} 更新:${result.updated} スキップ:${result.skipped} エラー:${result.errors}`
    );
  });

  // 最終同期時刻を保存
  BACKLOG_MULTI_CONFIG.SYNC_CONFIGS.forEach((config) => {
    PropertiesService.getScriptProperties().setProperty(
      BACKLOG_MULTI_CONFIG.LAST_SYNC_PROPERTY_PREFIX + config.name,
      endTime.toISOString()
    );
  });

  return {
    success: true,
    duration: duration,
    results: results,
  };
}

/**
 * 自動同期のトリガー設定（複数スペース対応）
 */
export function setupMultiAutoSync(): void {
  // 既存のトリガーを削除
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach((trigger) => {
    if (trigger.getHandlerFunction() === "syncAllBacklogSpaces") {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  // 1時間ごとのトリガーを作成
  ScriptApp.newTrigger("syncAllBacklogSpaces").timeBased().everyHours(1).create();

  Logger.log("複数スペース自動同期トリガーを設定しました（1時間ごと）");
}

/**
 * 自動同期の停止
 */
export function stopMultiAutoSync(): void {
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach((trigger) => {
    if (trigger.getHandlerFunction() === "syncAllBacklogSpaces") {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  Logger.log("複数スペース自動同期トリガーを削除しました");
}

/**
 * 手動同期の実行（UIから呼び出し可能）
 */
export function manualSyncMulti(): { success: boolean; message: string } {
  try {
    const result = syncAllBacklogSpaces();

    let message = "複数スペースの同期が完了しました。\n\n";
    result.results.forEach((r) => {
      message += `[${r.name}]\n`;
      message += `  作成: ${r.created}件\n`;
      message += `  更新: ${r.updated}件\n`;
      message += `  スキップ: ${r.skipped}件\n`;
      message += `  エラー: ${r.errors}件\n\n`;
    });

    return { success: true, message: message };
  } catch (error) {
    return { success: false, message: "エラー: " + String(error) };
  }
}

/**
 * 最終同期時刻の取得（すべてのスペース）
 */
export function getLastSyncTimeMulti(): Date | null {
  const results: Record<string, Date | null> = {};

  BACKLOG_MULTI_CONFIG.SYNC_CONFIGS.forEach((config) => {
    const lastSync = PropertiesService.getScriptProperties().getProperty(
      BACKLOG_MULTI_CONFIG.LAST_SYNC_PROPERTY_PREFIX + config.name
    );

    results[config.name] = lastSync ? new Date(lastSync) : null;
  });

  // 最も新しい同期時刻を返す
  const dates = Object.values(results).filter((d): d is Date => d !== null);
  if (dates.length === 0) return null;

  return new Date(Math.max(...dates.map((d) => d.getTime())));
}
