const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { chromium, expect, test: base } = require('@playwright/test');

const extensionPath = path.resolve(__dirname, '../..');
const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  year: 'numeric', month: '2-digit', day: '2-digit',
});
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

const test = base.extend({
  extension: async ({}, use, testInfo) => {
    const profile = await mkdtemp(path.join(tmpdir(), 'newTabPage-e2e-'));
    const logs = [];
    const errors = [];
    let context;
    let page;
    const launch = async () => {
      context = await chromium.launchPersistentContext(profile, {
        channel: 'chromium',
        headless: false,
        args: [
          `--disable-extensions-except=${extensionPath}`,
          `--load-extension=${extensionPath}`,
        ],
      });

      context.on('console', message => {
        logs.push(`[${message.type()}] ${message.text()}`);
        if (message.type() === 'error') errors.push(message.text());
      });
      context.on('weberror', error => {
        const details = error.error().stack || error.error().message;
        errors.push(details);
        logs.push(details);
      });

      page = await context.newPage();
      return page;
    };

    try {
      await launch();
      const restart = async () => {
        await context.close();
        return launch();
      };
      await use({ context, page, errors, restart });
    } catch (error) {
      logs.push(error.stack || error.message);
      throw error;
    } finally {
      try {
        if (testInfo.status !== testInfo.expectedStatus || !page) {
          await testInfo.attach('browser-log', {
            body: [...logs, ...testInfo.errors.map(error => error.stack || error.message)].join('\n') ||
              'ブラウザのログはありません。',
            contentType: 'text/plain; charset=utf-8',
          });
          if (page && !page.isClosed()) {
            try {
              await testInfo.attach('screenshot', {
                body: await page.screenshot({ timeout: 3_000 }),
                contentType: 'image/png',
              });
            } catch (error) {
              await testInfo.attach('screenshot-error', {
                body: error.message,
                contentType: 'text/plain; charset=utf-8',
              });
            }
          }
        }
      } finally {
        try {
          await context?.close();
        } finally {
          await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
        }
      }
    }
  },
});

async function openNewTab(page) {
  await page.goto('chrome://newtab/');
  await expect(page.locator('.clock-time')).toHaveText(/^\d{2}:\d{2}:\d{2}$/);
}

test('拡張機能が読み込まれる', async ({ extension: { context, page } }) => {
  const worker = context.serviceWorkers().find(worker => worker.url().endsWith('/background.js')) ??
    await context.waitForEvent('serviceworker', worker => worker.url().endsWith('/background.js'));
  const manifest = await worker.evaluate(() => chrome.runtime.getManifest());
  expect(manifest.name).toBe('newTabPage_mod');
  expect(manifest.manifest_version).toBe(3);
  expect(manifest.chrome_url_overrides.newtab).toBe('index.html');

  await openNewTab(page);
  const extensionId = new URL(worker.url()).hostname;
  await expect.poll(() => page.evaluate(() => chrome.runtime.id)).toBe(extensionId);
});

test('ツールバーで共通アイコンを使い、通常のページでも有効になる', async ({
  extension: { context, page },
}) => {
  await openNewTab(page);
  const webPage = await context.newPage();
  const url = 'https://toolbar-check.test/';
  await webPage.route(url, route => route.fulfill({ body: 'Toolbar check' }));
  await webPage.goto(url);

  const result = await page.evaluate(async (url) => {
    const manifest = chrome.runtime.getManifest();
    const [tab] = await chrome.tabs.query({ url });
    const currentTab = await chrome.tabs.getCurrent();
    return {
      action: manifest.action,
      icons: manifest.icons,
      enabledOnNewTab: await chrome.action.isEnabled(currentTab.id),
      enabledOnWebPage: await chrome.action.isEnabled(tab.id),
      popup: await chrome.action.getPopup({ tabId: tab.id }),
    };
  }, url);

  expect(result.action).toEqual({ default_icon: result.icons });
  expect(result.enabledOnNewTab).toBe(true);
  expect(result.enabledOnWebPage).toBe(true);
  expect(result.popup).toBe('');
});

test('新しいタブに時計が表示される', async ({ extension: { page } }) => {
  await openNewTab(page);
  await expect(page.locator('.clock-date')).toBeVisible();
  await expect(page.locator('.clock-date')).toHaveText(/^\d{4}\.\d{2}\.\d{2} [A-Z]{3}$/);
  await expect(page.locator('.clock-time')).toBeVisible();
});

test('端末の現在の日付と時刻が表示される', async ({ extension: { page } }) => {
  await openNewTab(page);
  await expect.poll(async () => {
    const { now, date, time } = await page.evaluate(() => ({
      now: Date.now(),
      date: document.querySelector('.clock-date').textContent,
      time: document.querySelector('.clock-time').textContent,
    }));
    const current = new Date(now);
    const previous = new Date(now - 1_000);

    return [current, previous].some(candidate => {
      const [day, month, year] = dateFormat.format(candidate).split('/');
      return date === `${year}.${month}.${day} ${weekday.format(candidate).toUpperCase()}` &&
        time === timeFormat.format(candidate);
    });
  }).toBe(true);
});

test('実時間の経過に合わせて秒が更新される', async ({ extension: { page } }) => {
  await openNewTab(page);
  const clock = page.locator('.clock-time');
  const [hour, minute, second] = (await clock.innerText()).split(':').map(Number);
  const next = new Date(2026, 0, 15, hour, minute, second + 1);
  await expect(clock).toHaveText(timeFormat.format(next), { timeout: 3_000 });
});

test('59秒の次に分が繰り上がる', async ({ extension: { page } }) => {
  await page.clock.install({ time: new Date(2026, 0, 15, 12, 34, 0) });
  await page.clock.pauseAt(new Date(2026, 0, 15, 12, 34, 59, 500));
  await openNewTab(page);
  const clock = page.locator('.clock-time');

  await expect(clock).toHaveText('12:34:59');
  await page.clock.runFor(499);
  await expect(clock).toHaveText('12:34:59');
  await page.clock.runFor(1);
  await expect(clock).toHaveText('12:35:00');
});

test('時計の起動から秒の更新まで JavaScript エラーが発生しない', async ({
  extension: { page, errors },
}) => {
  await openNewTab(page);
  const clock = page.locator('.clock-time');
  const initialTime = await clock.innerText();
  await expect(clock).not.toHaveText(initialTime);
  expect(errors).toEqual([]);
});

test('メモは入力時に保存され、再読み込みと Chromium の再起動後も保持される', async ({
  extension: { page, restart },
}) => {
  await openNewTab(page);
  const memo = page.getByRole('textbox', { name: 'メモ' });
  await expect(memo).toBeVisible();
  await expect(memo).toHaveValue('');

  const text = '買い物リスト\n牛乳とパン';
  await memo.fill(text);
  await page.reload();
  await expect(memo).toHaveValue(text);

  const reopenedPage = await restart();
  await openNewTab(reopenedPage);
  await expect(reopenedPage.getByRole('textbox', { name: 'メモ' })).toHaveValue(text);
});

test('メモの編集と消去が開いている新しいタブに反映される', async ({
  extension: { context, page },
}) => {
  await openNewTab(page);
  const memo = page.getByRole('textbox', { name: 'メモ' });
  await memo.fill('最初のメモ');

  const secondPage = await context.newPage();
  await openNewTab(secondPage);
  const secondMemo = secondPage.getByRole('textbox', { name: 'メモ' });
  await expect(secondMemo).toHaveValue('最初のメモ');

  await secondMemo.fill('別のタブから編集');
  await expect(memo).toHaveValue('別のタブから編集');
  await memo.clear();
  await expect(secondMemo).toHaveValue('');
  await secondPage.reload();
  await expect(secondMemo).toHaveValue('');
});
