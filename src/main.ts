// main.ts - エントリーポイント
// GASにグローバル関数をエクスポートする

// Code.ts からのエクスポート
import {
  doGet,
  getOrCreateFolder,
  getOrCreateCommentsSpreadsheet,
  getOrCreateCommentsFolder,
  getTaskListFromFolder,
  getTaskList,
  getTaskContent,
  getComments,
  addComment,
  updateComment,
  deleteComment,
  updateStatus,
  getCurrentUser,
  getCommentStats,
  syncIssueStatus,
} from "./Code";

// BacklogSyncMulti.ts からのエクスポート
import {
  getBacklogConfigs,
  saveBacklogConfigs,
  syncAllBacklogSpaces,
  setupMultiAutoSync,
  stopMultiAutoSync,
  manualSyncMulti,
  getLastSyncTimeMulti,
} from "./BacklogSyncMulti";

// Re-export for module consumers
export {
  doGet,
  getOrCreateFolder,
  getOrCreateCommentsSpreadsheet,
  getOrCreateCommentsFolder,
  getTaskListFromFolder,
  getTaskList,
  getTaskContent,
  getComments,
  addComment,
  updateComment,
  deleteComment,
  updateStatus,
  getCurrentUser,
  getCommentStats,
  syncIssueStatus,
  getBacklogConfigs,
  saveBacklogConfigs,
  syncAllBacklogSpaces,
  setupMultiAutoSync,
  stopMultiAutoSync,
  manualSyncMulti,
  getLastSyncTimeMulti,
};

// GASグローバル関数として公開
declare const global: Record<string, unknown>;

// Code.ts functions
global.doGet = doGet;
global.getOrCreateFolder = getOrCreateFolder;
global.getOrCreateCommentsSpreadsheet = getOrCreateCommentsSpreadsheet;
global.getOrCreateCommentsFolder = getOrCreateCommentsFolder;
global.getTaskListFromFolder = getTaskListFromFolder;
global.getTaskList = getTaskList;
global.getTaskContent = getTaskContent;
global.getComments = getComments;
global.addComment = addComment;
global.updateComment = updateComment;
global.deleteComment = deleteComment;
global.updateStatus = updateStatus;
global.getCurrentUser = getCurrentUser;
global.getCommentStats = getCommentStats;
global.syncIssueStatus = syncIssueStatus;

// BacklogSyncMulti.ts functions
global.getBacklogConfigs = getBacklogConfigs;
global.saveBacklogConfigs = saveBacklogConfigs;
global.syncAllBacklogSpaces = syncAllBacklogSpaces;
global.setupMultiAutoSync = setupMultiAutoSync;
global.stopMultiAutoSync = stopMultiAutoSync;
global.manualSyncMulti = manualSyncMulti;
global.getLastSyncTimeMulti = getLastSyncTimeMulti;
