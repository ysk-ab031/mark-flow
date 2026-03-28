// BacklogSyncMulti.ts - Backlog同期スクリプト（動的設定対応）

import { BACKLOG_CONFIG, type BacklogSyncConfig } from "./config";
import {
  getOrCreateFolder,
  getOrCreateCommentsSpreadsheet,
  syncIssueStatus,
} from "./Code";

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
 * 設定一覧をScriptPropertiesから取得
 */
export function getBacklogConfigs(): BacklogSyncConfig[] {
  const json = PropertiesService.getScriptProperties().getProperty(
    BACKLOG_CONFIG.SYNC_CONFIGS_KEY
  );
  if (!json) return [];
  try {
    return JSON.parse(json) as BacklogSyncConfig[];
  } catch {
    Logger.log("ERROR: Failed to parse BACKLOG_SYNC_CONFIGS");
    return [];
  }
}

/**
 * 設定一覧をScriptPropertiesに保存
 */
export function saveBacklogConfigs(configs: BacklogSyncConfig[]): void {
  PropertiesService.getScriptProperties().setProperty(
    BACKLOG_CONFIG.SYNC_CONFIGS_KEY,
    JSON.stringify(configs)
  );
}

/**
 * Backlog APIリクエスト
 */
function backlogApiRequest(
  config: BacklogSyncConfig,
  endpoint: string,
  params: Record<string, unknown> = {}
): unknown {
  const baseUrl = `https://${config.spaceId}.backlog.com/api/v2`;
  const allParams: Record<string, unknown> = { ...params, apiKey: config.apiKey };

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

  const url = `${baseUrl}${endpoint}?${queryString}`;

  try {
    const response = UrlFetchApp.fetch(url, {
      method: "get",
      muteHttpExceptions: true,
    });

    const statusCode = response.getResponseCode();
    if (statusCode !== 200) {
      throw new Error(
        `Backlog API Error (${config.name}): ${statusCode} - ${response.getContentText()}`
      );
    }

    return JSON.parse(response.getContentText());
  } catch (error) {
    Logger.log(`API Request Error (${config.name}): ${String(error)}`);
    throw error;
  }
}

/**
 * カテゴリでフィルタリングした課題一覧を取得
 */
function getBacklogIssuesFiltered(config: BacklogSyncConfig): BacklogIssue[] {
  const params: Record<string, unknown> = {
    count: 100,
    order: "desc",
  };

  if (config.projectKey) {
    const project = backlogApiRequest(config, `/projects/${config.projectKey}`) as {
      id: number;
    };
    params.projectId = [project.id];
  }

  let allIssues: BacklogIssue[] = [];
  let offset = 0;

  while (true) {
    params.offset = offset;
    const issues = backlogApiRequest(config, "/issues", params) as BacklogIssue[];

    if (issues.length === 0) break;

    allIssues = allIssues.concat(issues);
    offset += issues.length;

    if (offset % 100 === 0) {
      Utilities.sleep(1000);
    }

    if (offset >= 1000) {
      Logger.log(
        `警告: ${config.name} - 1000件以上の課題があります。最初の1000件のみ取得します。`
      );
      break;
    }
  }

  if (config.categoryFilter && config.categoryFilter.length > 0) {
    Logger.log(
      `カテゴリフィルタ適用 (${config.name}): ${config.categoryFilter.join(", ")}`
    );

    const filtered = allIssues.filter((issue) => {
      if (!issue.category || issue.category.length === 0) return false;
      const names = issue.category.map((c) => c.name);
      return config.categoryFilter!.some((f) => names.includes(f));
    });

    Logger.log(`${config.name}: ${allIssues.length}件中 ${filtered.length}件をフィルタ`);
    return filtered;
  }

  Logger.log(`${config.name}: ${allIssues.length}件取得（フィルタなし）`);
  return allIssues;
}

/**
 * 課題の詳細とコメントを取得
 */
function getBacklogIssueDetail(config: BacklogSyncConfig, issueKey: string): IssueDetail {
  const issue = backlogApiRequest(config, `/issues/${issueKey}`) as BacklogIssue;
  const comments = backlogApiRequest(config, `/issues/${issueKey}/comments`, {
    count: 100,
  }) as BacklogComment[];

  return { issue, comments };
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
 * 課題をマークダウンに変換
 */
function convertIssueToMarkdown(
  issueDetail: IssueDetail,
  config: BacklogSyncConfig
): string {
  const { issue, comments } = issueDetail;

  let markdown = `# ${issue.summary}\n\n`;

  markdown += `## 📋 課題情報\n\n`;
  markdown += `- **Backlogスペース**: ${config.name}\n`;
  markdown += `- **課題キー**: ${issue.issueKey}\n`;
  markdown += `- **ステータス**: ${issue.status.name}\n`;
  markdown += `- **優先度**: ${issue.priority.name}\n`;
  markdown += `- **担当者**: ${issue.assignee ? issue.assignee.name : "未割り当て"}\n`;
  markdown += `- **作成者**: ${issue.createdUser.name}\n`;
  markdown += `- **作成日**: ${formatDate(issue.created)}\n`;
  markdown += `- **更新日**: ${formatDate(issue.updated)}\n`;

  if (issue.startDate) markdown += `- **開始日**: ${issue.startDate}\n`;
  if (issue.dueDate) markdown += `- **期限日**: ${issue.dueDate}\n`;
  if (issue.estimatedHours) markdown += `- **予定時間**: ${issue.estimatedHours}時間\n`;
  if (issue.actualHours) markdown += `- **実績時間**: ${issue.actualHours}時間\n`;

  if (issue.category && issue.category.length > 0) {
    markdown += `- **カテゴリー**: ${issue.category.map((c) => c.name).join(", ")}\n`;
  }
  if (issue.versions && issue.versions.length > 0) {
    markdown += `- **バージョン**: ${issue.versions.map((v) => v.name).join(", ")}\n`;
  }
  if (issue.milestone && issue.milestone.length > 0) {
    markdown += `- **マイルストーン**: ${issue.milestone.map((m) => m.name).join(", ")}\n`;
  }

  markdown += `\n---\n\n`;
  markdown += `## 📝 詳細\n\n`;
  markdown += convertBacklogTextToMarkdown(issue.description || "詳細なし");
  markdown += `\n\n`;

  if (config.includeComments && comments.length > 0) {
    markdown += `## 💬 コメント (${comments.length}件)\n\n`;
    comments.forEach((comment, index) => {
      markdown += `### コメント #${index + 1}\n\n`;
      markdown += `**投稿者**: ${comment.createdUser.name}  \n`;
      markdown += `**投稿日**: ${formatDate(comment.created)}\n\n`;
      markdown += comment.content
        ? convertBacklogTextToMarkdown(comment.content)
        : "_(コメントなし)_";
      markdown += `\n\n---\n\n`;
    });
  }

  markdown += `## 🔗 リンク\n\n`;
  markdown += `[Backlogで開く](https://${config.spaceId}.backlog.com/view/${issue.issueKey})\n`;

  return markdown;
}

/**
 * 特定の設定に対して同期を実行
 */
function syncConfig(config: BacklogSyncConfig): SyncResult {
  Logger.log(`=== ${config.name} 同期開始 ===`);

  try {
    const issues = getBacklogIssuesFiltered(config);
    Logger.log(`${config.name} 同期対象: ${issues.length}件`);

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

        if (fileExists && existingFile) {
          const fileUpdated = existingFile.getLastUpdated();
          const issueUpdated = new Date(issue.updated);
          if (fileUpdated >= issueUpdated) {
            skippedCount++;
            return;
          }
        }

        const issueDetail = getBacklogIssueDetail(config, issue.issueKey);
        const markdown = convertIssueToMarkdown(issueDetail, config);

        if (fileExists && existingFile) {
          existingFile.setContent(markdown);
          updatedCount++;
          Logger.log(`${config.name} 更新: ${fileName}`);
        } else {
          folder.createFile(fileName, markdown, MimeType.PLAIN_TEXT);
          createdCount++;
          Logger.log(`${config.name} 作成: ${fileName}`);
        }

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
 * 同期ログの記録
 */
function logSyncResult(result: {
  timestamp: Date;
  duration: number;
  results: SyncResult[];
}): void {
  const spreadsheet = getOrCreateCommentsSpreadsheet();
  let logSheet = spreadsheet.getSheetByName(BACKLOG_CONFIG.SYNC_LOG_SHEET_NAME);

  if (!logSheet) {
    logSheet = spreadsheet.insertSheet(BACKLOG_CONFIG.SYNC_LOG_SHEET_NAME);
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

  result.results.forEach((r) => {
    logSheet!.appendRow([
      result.timestamp,
      result.duration,
      r.name,
      r.total,
      r.created,
      r.updated,
      r.skipped,
      r.errors,
      r.error || "",
    ]);
  });
}

/**
 * すべての設定に対して同期を実行
 */
export function syncAllBacklogSpaces(): SyncAllResult {
  Logger.log("=== Backlog同期開始 ===");
  const startTime = new Date();
  const configs = getBacklogConfigs();

  if (configs.length === 0) {
    Logger.log("同期設定がありません。WebアプリのBacklog設定から追加してください。");
    return { success: true, duration: 0, results: [] };
  }

  const results: SyncResult[] = [];

  configs.forEach((config) => {
    try {
      results.push(syncConfig(config));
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

  logSyncResult({ timestamp: endTime, duration, results });

  Logger.log("=== Backlog同期完了 ===");
  Logger.log(`総処理時間: ${duration}秒`);

  configs.forEach((config) => {
    PropertiesService.getScriptProperties().setProperty(
      BACKLOG_CONFIG.LAST_SYNC_PROPERTY_PREFIX + config.name,
      endTime.toISOString()
    );
  });

  return { success: true, duration, results };
}

/**
 * 自動同期のトリガー設定（1時間ごと）
 */
export function setupMultiAutoSync(): void {
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach((trigger) => {
    if (trigger.getHandlerFunction() === "syncAllBacklogSpaces") {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  ScriptApp.newTrigger("syncAllBacklogSpaces").timeBased().everyHours(1).create();
  Logger.log("自動同期トリガーを設定しました（1時間ごと）");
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
  Logger.log("自動同期トリガーを削除しました");
}

/**
 * 手動同期の実行（UIから呼び出し）
 */
export function manualSyncMulti(): { success: boolean; message: string } {
  try {
    const result = syncAllBacklogSpaces();

    if (result.results.length === 0) {
      return {
        success: true,
        message: "同期設定がありません。Backlog設定からスペースを追加してください。",
      };
    }

    let message = "同期が完了しました。\n\n";
    result.results.forEach((r) => {
      message += `[${r.name}]\n`;
      message += `  作成: ${r.created}件\n`;
      message += `  更新: ${r.updated}件\n`;
      message += `  スキップ: ${r.skipped}件\n`;
      message += `  エラー: ${r.errors}件\n\n`;
    });

    return { success: true, message };
  } catch (error) {
    return { success: false, message: "エラー: " + String(error) };
  }
}

/**
 * 最終同期時刻の取得
 */
export function getLastSyncTimeMulti(): Date | null {
  const configs = getBacklogConfigs();
  if (configs.length === 0) return null;

  const dates = configs
    .map((config) => {
      const val = PropertiesService.getScriptProperties().getProperty(
        BACKLOG_CONFIG.LAST_SYNC_PROPERTY_PREFIX + config.name
      );
      return val ? new Date(val) : null;
    })
    .filter((d): d is Date => d !== null);

  if (dates.length === 0) return null;
  return new Date(Math.max(...dates.map((d) => d.getTime())));
}
