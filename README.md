# newTabPage_mod

Chrome の新しいタブに時計とメモを表示します。

## 開発環境

Node.js と npm を用意し、Windows PowerShell でプロジェクトのルートから実行します。

```powershell
npm.cmd --prefix e2e ci
Set-Location e2e
npx.cmd playwright install chromium
Set-Location ..
npm.cmd --prefix e2e test
```

`npm.cmd --prefix e2e run preview` で確認用の Chromium を開きます。終了時はブラウザを閉じます。普段利用する Chrome に開発版を読み込む場合は、`chrome://extensions/` のデベロッパー モードで、このリポジトリのルートを指定します。

詳細は [テストと preview の手順](e2e/README.md)、[開発ルール](AGENTS.md)、[残課題](TASKS.md) を参照してください。
