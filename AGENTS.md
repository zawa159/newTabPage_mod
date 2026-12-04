# newTabPage_mod 固有の開発ルール

作業前に [AddonPrograms の共通ルール](../AGENTS.md) を開いて確認し、このファイルの固有ルールと併せて適用する。

Git 運用は [共通ルールの Git と作業報告](../AGENTS.md#git-と作業報告) に従う。開発・修正と自動テストの後に `TASKS.md` を更新し、個別承認なしで `dev` へのコミットと `origin/dev` への push まで行う。実機確認は公開後に依頼する。今後の個別指示に明示された push 禁止は優先する。正式版の `main` / `master` への反映はユーザーの実機確認と明示承認の後に行う。

## プロジェクト構成

- `manifest.json` は Chrome 拡張機能の設定を定義する。新しいタブの表示には `index.html`、`main_content.js`、`style.css` を使用する。`background.js` は拡張機能の更新後に既存の新しいタブを復元する。
- `e2e/playwright.config.js` は Playwright の設定、`e2e/tests/` はテストコード、`e2e/README.md` はテスト環境のセットアップ手順を管理する。

## 自動テスト

- テスト失敗に伴う再修正は最大5回までとする。

プロジェクトのルートから、PowerShell で実行する。

```powershell
npm.cmd --prefix e2e test
```

直近の実行結果は `e2e/test-results/.last-run.json`、各テストの詳細と失敗時の添付は `e2e/playwright-report/index.html` で確認できる。

## 実行環境

- `e2e/` の既存の Playwright 環境を利用する。テストでは Playwright 付属の Chromium を、専用の一時プロファイルを使った永続コンテキストで起動する。
- テスト関連ファイルは配布用 ZIP に含めない。`e2e/` 配下のテストコード、設定、依存関係、実行結果、レポートも除外する。

## 手動確認

- プロジェクトのルートから PowerShell で `cd e2e`、続けて `npm.cmd run preview` を実行する。
- 開発中の拡張機能を読み込んだ新しいタブが Playwright 付属の Chromium に表示される。自由に操作でき、ブラウザを閉じると終了する。
- 手動確認には永続プロファイル `e2e/.preview-profile/` を使用する。通常の Chrome と自動テストはそれぞれ別のプロファイルを使用する。手動確認用のプロファイルは Git と配布用 ZIP の対象外とする。

