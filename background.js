// 拡張機能の更新後、既存の新しいタブを復元する
chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason !== "update") return;

  // 拡張機能の再有効化を待つ
  await new Promise(resolve => setTimeout(resolve, 1000));

  const tabs = await chrome.tabs.query({});
  const newTabUrls = [
    "chrome://newtab/",
    "chrome://new-tab-page/",
    chrome.runtime.getURL("index.html")
  ];

  for (const tab of tabs) {
    const url = tab.pendingUrl || tab.url;

    if (tab.id == null || !newTabUrls.includes(url)) {
      continue;
    }

    try {
      await chrome.tabs.update(tab.id, {
        url: "chrome://newtab/"
      });

      console.log("新しいタブの復元処理:", tab.id);
    } catch (error) {
      console.warn("復元失敗:", error);
    }
  }
});
