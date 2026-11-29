const path = require('node:path');
const { chromium } = require('@playwright/test');

const extensionPath = path.resolve(__dirname, '..');
const profilePath = path.join(__dirname, '.preview-profile');

async function preview() {
  const context = await chromium.launchPersistentContext(profilePath, {
    channel: 'chromium',
    headless: false,
    viewport: null,
    args: [
      `--disable-extensions-except=${extensionPath}`,
      `--load-extension=${extensionPath}`,
    ],
  });

  try {
    const closed = new Promise(resolve => context.once('close', resolve));
    const page = context.pages()[0] ?? await context.newPage();
    await page.goto('chrome://newtab/');
    console.log('手動確認用 Chromium を起動しました。ブラウザを閉じると終了します。');
    await closed;
  } finally {
    await context.close();
  }
}

preview().catch(error => {
  // Windows では既存セッションに引き渡して正常終了する場合がある。
  const handedOff = error.message.includes('launchPersistentContext: Target page, context or browser has been closed') &&
    error.message.includes('process did exit: exitCode=0');
  if (handedOff || /0x20\b|ProcessSingleton|profile.*in use|user data directory.*in use/i.test(error.message)) {
    console.error('手動確認用のプロファイルが使用中の可能性があります。手動確認用 Chromium が開いていれば、閉じてから再実行してください。');
  }
  console.error(error);
  process.exitCode = 1;
});
