# newTabPage_mod 固有の開発ルール

作業前にこのファイルと [TASKS.md](TASKS.md) を読み、親の [AddonPrograms 共通ルール](../AGENTS.md) がある場合は併せて確認する。メインPCとサブPCのどちらでも開発し、`origin/dev` と個別の `TASKS.md` を使って作業を引き継ぐ。

## Git と PC 間の引き継ぎ

1. `git fetch origin`、`git status --short --branch`、`git diff`、`git diff --cached` で作業ブランチ、未コミット変更、未追跡ファイルを確認する。`git rev-list --left-right --count dev...origin/dev` で先行・遅れを確認する。
2. `dev` が `origin/dev` に対して遅れているだけで、安全に取り込める場合は、`dev` 上で `git merge --ff-only origin/dev` を実行する。既存の変更を保全し、分岐や競合があれば状況を報告する。初回セットアップでは既存の `dev` を取得し、[README.md](README.md) の開発手順を使う。
3. 実装とテスト結果を確認し、実機確認の結果と区別して `TASKS.md` を更新する。必要に応じて `AGENTS.md` と `README.md` も更新する。未完了を引き継ぐ場合は、安全にコミットできる差分を選び、未完了の状態、確認済みの範囲、残作業、再開コマンドを記録する。
4. 対象ファイルとステージ差分を確認して `dev` にコミットし、公開するコミットを点検して `git push origin dev` を実行する。個別承認は不要。push 不要・禁止の個別指示があれば優先する。push 後に `git fetch origin` と `git rev-list --left-right --count dev...origin/dev` で両方向 0 件を確認し、コミット ID、版、テスト、残課題を報告する。
5. `main` / `master` への反映はユーザーの実機確認と明示承認後に行う。強制 push、履歴の書き換え、`reset --hard`、`git clean` は禁止する。

本体、開発文書、テスト・診断・preview、依存関係定義とロックファイルを `dev` に保持する。未追跡ファイルは内容を確認してから個別に追加する。依存関係の実体、仮想環境、プロファイル、テスト成果物、診断ログ、ZIP、一時ファイル、PC 固有設定、Cookie・API キー・Webhook URL などの認証情報や環境変数の実値は Git の対象外とする。必要な設定は手順や実値を含まないサンプルに記載する。

拡張機能本体を変更する場合は、テスト後に `manifest.json` の `version` を正式版基準の `X.Y.Z.B` とし、既知の最大 BUILD の次を使用する。`version_name` は `X.Y.Z.B (dev)` とする。文書・テスト・開発設定だけの変更は採番対象外とする。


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

