# Chrome 拡張機能の E2E テスト

プロジェクトのルートから Windows PowerShell で実行します。

```powershell
cd e2e
npm.cmd ci
npx.cmd playwright install chromium
npm.cmd test
```

依存関係と Chromium が導入済みの場合は、`e2e` で `npm.cmd test` を実行できます。

Playwright 付属の Chromium がウィンドウを表示して起動します。テストごとに OS の一時ディレクトリに専用プロファイルを作成し、永続コンテキストにプロジェクト直下の拡張機能を読み込みます。終了時に Chromium を閉じて一時プロファイルを削除します。

テストでは拡張機能の登録、新しいタブの時計表示、現在の日付と時刻、実時間での秒の更新、分の繰り上がり、JavaScript エラーの有無を確認します。分の繰り上がりには Playwright の仮想時計を使用します。

テスト結果はターミナルと `playwright-report/index.html` で確認できます。失敗時のコンソールログと、取得できた場合のスクリーンショットは HTML レポートに添付されます。ブラウザの起動に失敗した場合は起動エラーが記録されます。

```powershell
npx.cmd playwright show-report
```

`node_modules/`、`test-results/`、`playwright-report/` は Git 管理対象外です。


## Chromium で手動確認する

プロジェクトのルートから PowerShell で実行します。

```powershell
cd e2e
npm.cmd run preview
```

Playwright 付属の Chromium が、開発中の拡張機能を読み込んだ新しいタブを表示します。起動後は自由に操作でき、ブラウザを閉じるとコマンドが終了します。

手動確認専用の永続プロファイルは `e2e/.preview-profile/` に保存され、メモなどのデータは次回起動時も使えます。通常の Chrome と自動テストはそれぞれ別のプロファイルを使用します。このディレクトリは Git と配布用 ZIP の対象外です。

同じプロファイルで起動できる手動確認用 Chromium は1つです。`0x20` やプロファイルの使用中を示すエラーが出た場合は、すでに開いている手動確認用 Chromium を閉じ、コマンドが終了してから再実行してください。
