const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

// 数値を2桁の文字列に変換
const pad2 = value => String(value).padStart(2, "0");

// 現在の日付・時刻を表示用の文字列に変換
const clock = (now = new Date()) => {
  const year = now.getFullYear();
  const month = pad2(now.getMonth() + 1);
  const date = pad2(now.getDate());
  const day = WEEKDAYS[now.getDay()];
  const hour = pad2(now.getHours());
  const min = pad2(now.getMinutes());
  const sec = pad2(now.getSeconds());

  return [
    `${year}.${month}.${date} ${day}`,
    `${hour}:${min}:${sec}`
  ];
};

window.addEventListener("DOMContentLoaded", () => {
  const dateElement = document.querySelector(".clock-date");
  const timeElement = document.querySelector(".clock-time");
  const memo = document.querySelector(".memo");
  const memoKey = "memo";
  let timerId;

  const loadMemo = () => {
    const savedMemo = localStorage.getItem(memoKey) ?? "";
    if (memo.value !== savedMemo) {
      memo.value = savedMemo;
    }
  };

  memo.addEventListener("input", () => {
    localStorage.setItem(memoKey, memo.value);
  });

  window.addEventListener("storage", event => {
    if (event.storageArea !== localStorage || (event.key !== memoKey && event.key !== null)) {
      return;
    }

    // 通知が遅れて届く場合があるため、表示を変更する前に最新の保存値を確認する。
    if (memo.value !== (event.newValue ?? "")) {
      loadMemo();
    }
  });

  loadMemo();

  const showTime = () => {
    const now = new Date();
    const [dateText, timeText] = clock(now);

    dateElement.textContent = dateText;
    timeElement.textContent = timeText;

    // 毎回、次の秒の境界に合わせて更新する
    timerId = setTimeout(showTime, 1000 - new Date().getMilliseconds());
  };

  // ページ読み込み直後に時計を表示
  showTime();

  // バックグラウンドから戻った際に、時刻と更新タイミングを同期
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clearTimeout(timerId);
      return;
    }

    clearTimeout(timerId);
    showTime();
  });
});
