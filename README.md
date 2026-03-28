# mark-flow

Markdown-based task and incident management system with Backlog integration, built on Google Apps Script

マークダウンベースのタスク・障害管理システム - Backlog連携・NotebookLM対応・Google Apps Script製

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Google Apps Script](https://img.shields.io/badge/Google%20Apps%20Script-4285F4?logo=google&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Bun](https://img.shields.io/badge/Bun-000000?logo=bun&logoColor=white)
![Markdown](https://img.shields.io/badge/Markdown-000000?logo=markdown&logoColor=white)
![Backlog](https://img.shields.io/badge/Backlog-Integration-green)

---

## Features / 機能

| English                                                                         | 日本語                                                                       |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| **Markdown-first design** - Everything is stored as `.md` files in Google Drive | **マークダウンファースト** - すべてがGoogle Drive上の`.md`ファイルとして保存 |
| **Rich comment system** - Add comments with full markdown support               | **リッチなコメント機能** - マークダウン対応のコメントシステム                |
| **Backlog integration** - Sync issues from multiple Backlog spaces              | **Backlog連携** - 複数のBacklogスペースから課題を同期                        |
| **Smart organization** - Separate folders for tasks and incidents               | **スマートな整理** - タスクと障害を別フォルダで管理                          |
| **Powerful filtering** - Search and filter by status, type, and folder          | **強力なフィルタリング** - ステータス、種類、フォルダで検索・絞り込み        |
| **Dark mode** - Beautiful dark mode interface                                   | **ダークモード** - 美しいダークモードインターフェース                        |
| **NotebookLM ready** - Perfect for AI-powered knowledge analysis                | **NotebookLM対応** - AI分析に最適なデータ形式                                |
| **Modern UI** - Tailwind CSS powered, responsive design                         | **モダンUI** - Tailwind CSS採用、レスポンシブデザイン                        |

---

## Why mark-flow? / なぜmark-flow？

Traditional task management tools lock your data in proprietary formats. **mark-flow** is different:

従来のタスク管理ツールはデータを独自形式でロックします。**mark-flow**は違います：

| English                                                                                   | 日本語                                                                            |
| ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| **Your data, your format** - Plain markdown files you can read, edit, and version control | **あなたのデータ、あなたの形式** - 読み書き・バージョン管理可能なプレーンテキスト |
| **AI-friendly** - Perfect for NotebookLM and other AI tools                               | **AI親和性** - NotebookLMなどのAIツールに最適                                     |
| **No vendor lock-in** - Markdown files work everywhere                                    | **ベンダーロックインなし** - マークダウンはどこでも使える                         |
| **Knowledge accumulation** - Build a searchable knowledge base over time                  | **知識の蓄積** - 検索可能なナレッジベースを構築                                   |
| **Future-proof** - Markdown will be readable decades from now                             | **将来性** - マークダウンは何十年後も読める                                       |

---

## Quick Start / クイックスタート

### Prerequisites / 前提条件

**For Users / 利用者向け:**

- Google Account / Googleアカウント
- Google Apps Script access / Google Apps Scriptへのアクセス
- (Optional) Backlog account for integration / （任意）Backlog連携用アカウント

**For Developers / 開発者向け:**

- [Nix](https://nixos.org/download.html) with [devenv](https://devenv.sh/)
- Or: [Bun](https://bun.sh/) + [clasp](https://github.com/google/clasp)

---

## Development Setup / 開発環境構築

### Using devenv (Recommended) / devenvを使用（推奨）

```bash
# Enter the development shell / 開発シェルに入る
devenv shell

# Install dependencies / 依存関係をインストール
bun install

# Build the project / プロジェクトをビルド
bun run build

# Type check / 型チェック
bun run typecheck
```

### Manual Setup / 手動セットアップ

```bash
# Install Bun / Bunをインストール
curl -fsSL https://bun.sh/install | bash

# Install clasp globally / claspをグローバルインストール
bun add -g @google/clasp

# Install dependencies / 依存関係をインストール
bun install

# Build / ビルド
bun run build
```

### Available Scripts / 利用可能なスクリプト

| Command                | Description                    | 説明                      |
| ---------------------- | ------------------------------ | ------------------------- |
| `bun run build`        | Build TypeScript to dist/      | TypeScriptをdist/にビルド |
| `bun run build:watch`  | Watch mode build               | ウォッチモードでビルド    |
| `bun run typecheck`    | Run TypeScript type check      | TypeScript型チェック      |
| `bun run lint:html`    | Validate HTML with markuplint  | HTMLをmarkuplintで検証    |
| `bun run lint`         | Run all linters                | 全てのリンター実行        |
| `bun run format`       | Format all files with Prettier | Prettierで全ファイル整形  |
| `bun run format:check` | Check formatting               | フォーマットチェック      |
| `bun run test`         | Run unit tests                 | ユニットテスト実行        |
| `bun run test:watch`   | Run tests in watch mode        | ウォッチモードでテスト    |
| `bun run clean`        | Remove dist/ directory         | dist/ディレクトリを削除   |
| `bun run clasp:login`  | Login to clasp                 | claspにログイン           |
| `bun run clasp:create` | Create new GAS project         | 新規GASプロジェクト作成   |
| `bun run clasp:push`   | Push to GAS                    | GASにプッシュ             |
| `bun run clasp:open`   | Open GAS editor                | GASエディタを開く         |
| `bun run push`         | Build and push to GAS          | ビルドしてGASにプッシュ   |
| `bun run deploy`       | Alias for push                 | pushのエイリアス          |

---

## Deployment / デプロイ

### 1. Login to clasp / claspにログイン

```bash
bun run clasp:login
```

### 2. Create a new GAS project / 新しいGASプロジェクトを作成

```bash
bun run clasp:create
```

> **Note**: This generates `.clasp.json` containing your GAS script ID. This file is excluded from git (`.gitignore`). Do not commit it.
>
> **注意**: このコマンドで生成される `.clasp.json` にはGASのスクリプトIDが含まれます。`.gitignore` で除外済みのためコミットされませんが、意図的に追加しないよう注意してください。

### 3. Build and push / ビルドしてプッシュ

```bash
bun run push
# or / または
bun run deploy
```

### 4. Deploy as web app / Webアプリとしてデプロイ

1. Open the script editor / スクリプトエディタを開く: `clasp open`
2. Click "Deploy" → "New deployment" / 「デプロイ」→「新しいデプロイ」
3. Select "Web app" / 「ウェブアプリ」を選択
4. Configure: / 設定：
   - Execute as: **Yourself** / 実行ユーザー：**自分**
   - Who has access: Your choice / アクセスできるユーザー：任意
5. Click "Deploy" / 「デプロイ」をクリック

> **Note**: The default access setting in `static/appsscript.json` is `"MYSELF"` (yourself only). Change it to `"DOMAIN"` or `"ANYONE_WITH_GOOGLE_ACCOUNT"` for team use. `appsscript.json` is intentionally tracked in git as it defines the GAS project configuration.
>
> **注意**: `static/appsscript.json` のデフォルトのアクセス設定は `"MYSELF"`（自分のみ）です。チームで使用する場合は `"DOMAIN"` または `"ANYONE_WITH_GOOGLE_ACCOUNT"` に変更してください。なお `appsscript.json` はGASプロジェクトの設定ファイルであるため、意図的にgit管理対象としています。

### 5. Create required folders in Google Drive / Google Driveに必要なフォルダを作成

```
Google Drive (root)
├── tasks/              # Task files / タスクファイル
└── incidents/          # (Optional) Incident files / （任意）障害ファイル
```

---

## Project Structure / プロジェクト構造

```
mark-flow/
├── devenv.nix          # devenv configuration / devenv設定
├── devenv.yaml         # devenv nixpkgs settings / devenv nixpkgs設定
├── package.json        # Bun package config / Bunパッケージ設定
├── tsconfig.json       # TypeScript config / TypeScript設定
├── .claspignore        # clasp ignore file / clasp除外設定
├── scripts/
│   └── build.ts        # Build script (esbuild) / ビルドスクリプト
├── src/
│   ├── __tests__/      # Unit tests / ユニットテスト
│   │   ├── setup.ts    # GAS mock setup / GASモックセットアップ
│   │   ├── config.test.ts
│   │   ├── Code.test.ts
│   │   └── BacklogSyncMulti.test.ts
│   ├── config.ts       # Configuration constants / 設定定数
│   ├── Code.ts         # Main GAS code / メインGASコード
│   ├── BacklogSyncMulti.ts  # Backlog sync / Backlog同期
│   └── main.ts         # Entry point & exports / エントリーポイント
├── static/
│   ├── index.html      # Frontend UI / フロントエンドUI
│   └── appsscript.json # GAS manifest / GASマニフェスト
└── dist/               # Build output (generated) / ビルド出力（生成）
    ├── Code.js         # Bundled JavaScript / バンドルされたJS
    ├── index.html      # Copied from static / staticからコピー
    └── appsscript.json # Copied from static / staticからコピー
```

---

## Google Drive Folder Structure / Google Driveフォルダ構造

```
Google Drive
├── tasks/              # Regular tasks and Backlog-synced tasks
│   ├── my-task.md      # タスクファイル
│   └── BACKLOG-PROJ-123.md  # Backlogから同期された課題
├── incidents/          # System incidents / システム障害
│   └── INCIDENT-OPS-456.md
└── data/               # Auto-generated / 自動生成
    ├── comments/       # Comment files / コメントファイル
    └── comments_data   # Metadata spreadsheet / メタデータスプレッドシート
```

---

## Configuration / 設定

### Backlog Integration (Optional) / Backlog連携（任意）

Configure multiple Backlog spaces in `src/config.ts`:

複数のBacklogスペースを`src/config.ts`で設定：

```typescript
SYNC_CONFIGS: [
  {
    name: "tasks",
    spaceIdKey: "BACKLOG_TASKS_SPACE_ID",
    apiKeyKey: "BACKLOG_TASKS_API_KEY",
    folderName: "tasks",
    categoryFilter: null, // Sync all categories / 全カテゴリを同期
  },
  {
    name: "incidents",
    spaceIdKey: "BACKLOG_INCIDENT_SPACE_ID",
    apiKeyKey: "BACKLOG_INCIDENT_API_KEY",
    folderName: "incidents",
    categoryFilter: ["システム障害", "緊急対応"], // Filter by category / カテゴリでフィルタ
  },
];
```

### Setting Backlog Credentials / Backlog認証情報の設定

1. Open GAS editor / GASエディタを開く: `clasp open`
2. Go to Project Settings → Script Properties / プロジェクト設定→スクリプトプロパティ
3. Add the following properties / 以下のプロパティを追加:
   - `BACKLOG_TASKS_SPACE_ID`: Your Backlog space ID / BacklogスペースID
   - `BACKLOG_TASKS_API_KEY`: Your Backlog API key / Backlog APIキー
   - (For incidents) `BACKLOG_INCIDENT_SPACE_ID`, `BACKLOG_INCIDENT_API_KEY`

Or run `setupMultiBacklogCredentials()` from the script editor for interactive setup.

または、スクリプトエディタから`setupMultiBacklogCredentials()`を実行して対話形式で設定。

---

## Usage / 使い方

### Creating Tasks / タスクの作成

1. Create a `.md` file in the `tasks/` folder in Google Drive
2. Open the web app - your task will appear in the list
3. Click to view and add comments

---

1. Google Driveの`tasks/`フォルダに`.md`ファイルを作成
2. Webアプリを開く - タスクがリストに表示される
3. クリックして詳細表示・コメント追加

### Backlog Sync / Backlog同期

1. Configure Backlog credentials in Script Properties
2. Run `setupMultiAutoSync()` to enable automatic sync (every hour)
3. Or use the "手動同期" button in the UI for manual sync

---

1. スクリプトプロパティでBacklog認証情報を設定
2. `setupMultiAutoSync()`を実行して自動同期を有効化（1時間ごと）
3. または、UIの「手動同期」ボタンで手動同期

### NotebookLM Integration / NotebookLM連携

1. Sync your Backlog issues to Google Drive / BacklogをGoogle Driveに同期
2. Add the folder to NotebookLM as a source / フォルダをNotebookLMのソースに追加
3. Ask questions like: / 質問例：
   - "What are the common issues in our system?" / 「システムでよくある問題は？」
   - "Summarize completed tasks from last month" / 「先月完了したタスクをまとめて」
   - "What solutions were used for database errors?" / 「DBエラーにはどんな解決策が使われた？」

---

## Tech Stack / 技術スタック

| Category        | Technology                                     |
| --------------- | ---------------------------------------------- |
| Language        | TypeScript                                     |
| Runtime         | Google Apps Script (V8)                        |
| Build Tool      | Bun + esbuild                                  |
| GAS Plugin      | esbuild-gas-plugin                             |
| Deployment      | clasp                                          |
| Dev Environment | devenv (Nix)                                   |
| Frontend        | HTML5, Tailwind CSS, Marked.js                 |
| Storage         | Google Drive (files), Google Sheets (metadata) |
| Integration     | Backlog API                                    |

---

## System Architecture / システムアーキテクチャ

```
┌─────────────────┐
│   Backlog API   │
└────────┬────────┘
         │ Sync (every 1h) / 同期（1時間ごと）
         ↓
┌─────────────────┐     ┌──────────────────┐
│ Google Drive    │────→│  NotebookLM      │
│ - tasks/*.md    │     │  (AI Analysis)   │
│ - incidents/*.md│     └──────────────────┘
└────────┬────────┘
         │
         ↓
┌─────────────────┐     ┌──────────────────┐
│ Google Sheets   │←───→│  Web Interface   │
│ (Metadata)      │     │  (GAS Web App)   │
└─────────────────┘     └──────────────────┘
```

---

## Contributing / コントリビューション

Contributions are welcome! / コントリビューション歓迎！

1. Fork the repository / リポジトリをフォーク
2. Create your feature branch / フィーチャーブランチを作成
   ```bash
   git checkout -b feature/AmazingFeature
   ```
3. Make changes and test / 変更を加えてテスト
   ```bash
   bun run build
   bun run typecheck
   bun run test
   ```
4. Commit your changes / 変更をコミット
   ```bash
   git commit -m 'Add some AmazingFeature'
   ```
5. Push to the branch / ブランチにプッシュ
   ```bash
   git push origin feature/AmazingFeature
   ```
6. Open a Pull Request / プルリクエストを作成

---

## Troubleshooting / トラブルシューティング

### Build errors / ビルドエラー

```bash
# Clean and rebuild / クリーンしてリビルド
bun run clean
bun install
bun run build
```

### clasp push fails / clasp pushが失敗する

```bash
# Re-login to clasp / claspに再ログイン
clasp logout
clasp login

# Check .clasp.json exists in project root / .clasp.jsonの確認
cat .clasp.json
```

### Type errors / 型エラー

```bash
# Update GAS type definitions / GAS型定義を更新
bun add -D @types/google-apps-script@latest
```

---

## License / ライセンス

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

このプロジェクトはMITライセンスの下で公開されています。詳細は[LICENSE](LICENSE)ファイルを参照してください。

---

## Acknowledgments / 謝辞

- Built with [Google Apps Script](https://developers.google.com/apps-script)
- Build tooling by [Bun](https://bun.sh) + [esbuild](https://esbuild.github.io)
- GAS bundling by [esbuild-gas-plugin](https://github.com/nicobao/esbuild-gas-plugin)
- UI powered by [Tailwind CSS](https://tailwindcss.com)
- Markdown rendering by [Marked.js](https://marked.js.org)
- Integrates with [Backlog](https://backlog.com)
- Development environment by [devenv](https://devenv.sh)

---

## Contact / お問い合わせ

- Create an issue for bug reports or feature requests
- Pull requests are welcome

---

- バグ報告や機能リクエストはIssueを作成してください
- プルリクエストは歓迎します
