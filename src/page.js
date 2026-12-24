export const PAGE_HTML = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<title>聖誕交換禮物</title>
<link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🎄</text></svg>">
<link rel="apple-touch-icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🎄</text></svg>">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: "PingFang TC", "Microsoft JhengHei", system-ui, sans-serif;
    background: radial-gradient(1200px 800px at 50% -10%, #14532d 0%, #052e16 55%, #02170b 100%);
    color: #fef9ec; min-height: 100vh; overflow-x: hidden;
  }
  .snow { position: fixed; inset: 0; pointer-events: none; z-index: 1; }
  .snow i { position: absolute; top: -10px; background: #fff; border-radius: 50%;
    opacity: .8; animation: fall linear infinite; }
  @keyframes fall { to { transform: translateY(110vh) translateX(4vw); } }
  .lights { position: fixed; top: 0; left: 0; right: 0; height: 26px; z-index: 2;
    display: flex; justify-content: space-around; pointer-events: none; }
  .lights i { width: 10px; height: 10px; border-radius: 50%; margin-top: 10px;
    animation: twinkle 1.2s ease-in-out infinite alternate; }
  @keyframes twinkle { from { opacity: .35; } to { opacity: 1; } }
  main { position: relative; z-index: 3; max-width: 560px; margin: 0 auto;
    padding: 64px 18px 120px; text-align: center; }
  h1 { font-size: 34px; letter-spacing: 4px; color: #fbbf24;
    text-shadow: 0 2px 14px rgba(251,191,36,.45); margin-bottom: 6px; }
  .sub { color: #d6e9d8; margin-bottom: 22px; font-size: 15px; }
  .card { background: rgba(255,255,255,.07); border: 1px solid rgba(251,191,36,.35);
    border-radius: 18px; padding: 18px 16px; margin: 12px 0; backdrop-filter: blur(4px); }
  .big-number { font-size: 84px; font-weight: 900; color: #fbbf24; line-height: 1.1;
    text-shadow: 0 4px 24px rgba(251,191,36,.5); }
  .hint { font-size: 17px; line-height: 1.7; color: #fef9ec; }
  .muted { color: #cfe6d2; font-size: 15px; line-height: 1.6; }
  input[type=text], input[type=password] {
    width: 100%; font-size: 20px; padding: 14px; border-radius: 12px; border: none;
    text-align: center; margin: 10px 0; }
  button { font-family: inherit; cursor: pointer; border: none; border-radius: 14px;
    font-weight: 700; transition: transform .08s; }
  button:active { transform: scale(.97); }
  button:disabled { opacity: .45; cursor: not-allowed; box-shadow: none; }
  button:disabled:active { transform: none; }
  .btn-main { width: 100%; font-size: 22px; padding: 16px; margin: 8px 0;
    background: linear-gradient(180deg, #b91c1c, #7f1d1d); color: #fff;
    box-shadow: 0 6px 20px rgba(185,28,28,.45); }
  .btn-gold { width: 100%; font-size: 20px; padding: 15px; margin: 8px 0;
    background: linear-gradient(180deg, #f59e0b, #b45309); color: #fff; }
  .btn-sub { width: 100%; font-size: 17px; padding: 13px; margin: 6px 0;
    background: rgba(255,255,255,.12); color: #fef9ec;
    border: 1px solid rgba(255,255,255,.3); }
  .btn-small { font-size: 15px; padding: 10px 16px; min-height: 42px; background: rgba(255,255,255,.14);
    color: #fef9ec; border-radius: 9px; }
  .btn-danger { background: rgba(185,28,28,.85); color: #fff; }
  .row { display: flex; gap: 8px; } .row > * { flex: 1; }
  .list { text-align: left; max-height: 260px; overflow-y: auto; margin: 8px 0; padding-right: 2px; }
  .list .item { display: flex; justify-content: space-between; align-items: center;
    padding: 8px 4px; min-height: 52px; border-bottom: 1px solid rgba(255,255,255,.12); font-size: 17px; }
  .badge { display: inline-block; background: #b91c1c; color: #fff; border-radius: 999px;
    padding: 2px 12px; font-size: 14px; font-weight: 700; }
  .badge.green { background: #15803d; } .badge.gray { background: #57534e; }
  .progress { font-size: 15px; color: #d6e9d8; margin: 6px 0; }
  .topnav { position: fixed; top: 34px; right: 12px; z-index: 10; display: flex; gap: 6px; }
  .topnav button { opacity: .75; font-size: 13px; padding: 6px 10px; min-height: 32px; }
  .topnav button:hover { opacity: 1; }
  /* 彈幕 */
  .danmaku-layer { position: fixed; inset: 0; pointer-events: none; z-index: 5;
    overflow: hidden; }
  .danmaku { position: absolute; left: 100vw; white-space: nowrap; font-weight: 700;
    font-size: 18px; line-height: 1.3; color: #fff; opacity: 0;
    text-shadow: 0 1px 6px rgba(0,0,0,.8);
    will-change: transform, opacity; transform: translate3d(0,0,0); }
  .danmaku-bar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 20;
    display: flex; gap: 8px; padding: 10px 12px calc(10px + env(safe-area-inset-bottom));
    background: rgba(2,23,11,.92); border-top: 1px solid rgba(251,191,36,.35); }
  .danmaku-bar input { flex: 1; font-size: 17px; padding: 12px; border-radius: 12px;
    border: none; margin: 0; text-align: left; }
  .danmaku-bar button { font-size: 17px; padding: 0 22px; background: #b91c1c;
    color: #fff; border-radius: 12px; }
  /* 投影 */
  body.projection main { max-width: 1100px; padding-top: 60px; }
  body.projection h1 { font-size: 56px; }
  body.projection .proj-big { font-size: 64px; font-weight: 900; line-height: 1.35; }
  body.projection .proj-number { font-size: 170px; }
  body.projection .danmaku { font-size: 32px; }
  body.projection .progress { font-size: 26px; }
  body.projection .hint { font-size: 30px; line-height: 1.8; }
  .qr { background: #fff; padding: 14px; border-radius: 18px; display: inline-block; }
  .qr img { width: min(46vh, 420px); height: auto; display: block; }
  .tree { position: fixed; bottom: 0; left: 2vw; z-index: 2; pointer-events: none;
    font-size: 120px; line-height: 1; filter: drop-shadow(0 6px 18px rgba(0,0,0,.5)); }
  .deer { position: fixed; bottom: 0; right: 2vw; z-index: 2; pointer-events: none;
    font-size: 96px; line-height: 1; }
  .ground { position: fixed; bottom: 0; left: 0; right: 0; height: 46px; z-index: 1;
    background: linear-gradient(180deg, rgba(255,255,255,.0), rgba(255,255,255,.92));
    border-radius: 50% 50% 0 0 / 100% 100% 0 0; pointer-events: none; }
  .countdown { font-size: min(180px, 30vw); font-weight: 900; color: #fbbf24;
    text-shadow: 0 6px 40px rgba(251,191,36,.6); }
  details summary { cursor: pointer; padding: 10px 0; font-size: 16px; }
  .error { color: #fca5a5; min-height: 22px; margin-top: 8px; font-size: 15px; }
  /* 梗圖輪播（A 版）：單張大圖置中，3 張每 2.5 秒淡入淡出，純 CSS 不靠輪詢 */
  .meme-carousel { position: relative; width: min(52vh, 88vw); aspect-ratio: 1;
    margin: 18px auto 6px; }
  .meme-carousel.small { width: min(240px, 70vw); margin-top: 12px; }
  .meme-carousel img { position: absolute; inset: 0; width: 100%; height: 100%;
    object-fit: cover; border-radius: 22px; opacity: 0;
    box-shadow: 0 14px 44px rgba(0,0,0,.55);
    animation: memeFade 7.5s ease-in-out infinite; }
  .meme-carousel img:nth-child(2) { animation-delay: 2.5s; }
  .meme-carousel img:nth-child(3) { animation-delay: 5s; }
  @keyframes memeFade {
    0% { opacity: 0; } 6% { opacity: 1; } 33% { opacity: 1; }
    40%, 100% { opacity: 0; }
  }
  .meme-dots { margin-top: 12px; font-size: 18px; letter-spacing: 10px;
    color: rgba(251,191,36,.35); }
  .meme-dots i { font-style: normal; animation: memeDot 7.5s ease-in-out infinite; }
  .meme-dots i:nth-child(2) { animation-delay: 2.5s; }
  .meme-dots i:nth-child(3) { animation-delay: 5s; }
  @keyframes memeDot {
    0%, 40%, 100% { color: rgba(251,191,36,.35); }
    6%, 33% { color: #fbbf24; }
  }
</style>
</head>
<body>
<div class="lights" id="lights"></div>
<div class="snow" id="snow"></div>
<div class="danmaku-layer" id="danmakuLayer"></div>
<div class="topnav" id="topnav"></div>
<main id="app"></main>
<div id="danmakuBar"></div>

<script>
"use strict";
// ---------- 基本狀態 ----------
const $app = document.getElementById("app");
let view = location.hash === "#host" ? "host"
  : location.hash === "#projection" ? "projection" : "participant";
let state = null;
let hostPin = sessionStorage.getItem("hostPin") || "";
let hostAuthed = false;
let rolling = null; // {kind, until} 號碼跳動揭曉中
let seenMsgId = null; // null = 尚未載入，第一次抓到的歷史彈幕只標已讀、不重播
let dmSkipHistory = false;
let serverOffset = 0;

let token = localStorage.getItem("giftToken");
if (!token) {
  token = Math.random().toString(36).slice(2) + Date.now().toString(36);
  localStorage.setItem("giftToken", token);
}

// 聖誕裝飾
(function decorate() {
  const colors = ["#ef4444", "#f59e0b", "#22c55e", "#38bdf8", "#f472b6"];
  const lights = document.getElementById("lights");
  for (let i = 0; i < 28; i++) {
    const d = document.createElement("i");
    d.style.background = colors[i % colors.length];
    d.style.boxShadow = "0 0 12px " + colors[i % colors.length];
    d.style.animationDelay = (i * 0.13) + "s";
    lights.appendChild(d);
  }
  const snow = document.getElementById("snow");
  for (let i = 0; i < 70; i++) {
    const f = document.createElement("i");
    const size = 3 + Math.random() * 6;
    f.style.width = f.style.height = size + "px";
    f.style.left = Math.random() * 100 + "vw";
    f.style.animationDuration = 7 + Math.random() * 9 + "s";
    f.style.animationDelay = -Math.random() * 12 + "s";
    snow.appendChild(f);
  }
})();

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

async function api(path, body, isHost) {
  const headers = { "content-type": "application/json" };
  if (isHost) headers["x-host-pin"] = hostPin;
  const res = await fetch(path, {
    method: body ? "POST" : "GET",
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "發生錯誤");
  return data;
}

let lastChangedAt = Date.now();
async function refresh(force) {
  try {
    const q = "?token=" + encodeURIComponent(token) +
      "&since=" + (seenMsgId === null ? -1 : seenMsgId);
    const data = view === "host" && hostAuthed
      ? await api("/api/state" + q, null, true)
      : await api("/api/state" + q);
    serverOffset = data.serverNow - Date.now();
    const changed = !state || data.version !== state.version;
    if (changed) lastChangedAt = Date.now();
    state = data;
    playNewDanmaku();
    if ((changed || force) && !rolling) render();
    else if (state.bad.countdownStart) renderCountdownTick();
  } catch (e) { /* 斷線時下一輪自動重抓 */ }
}
// 自適應輪詢（免費額度）：投影 0.9 秒、主持人 1 秒、參加者 2.5 秒
// 自己操作（加入/抽籤/彈幕/主持人動作）都直接用回傳狀態，不等輪詢
// 背景分頁拉長到 15 秒；狀態久無變化逐步放慢，有變化立刻恢復快頻率
// 26 位參加者 + 主持人 + 投影開 1.5 小時，最忙情況約 6.8 萬次 < 免費版每日 10 萬次
function pollDelay() {
  if (document.hidden) return 15000;
  const base = view === "projection" ? 900 : view === "host" ? 1000 : 2500;
  const idleSec = (Date.now() - lastChangedAt) / 1000;
  const inGame = state && state.locked;
  if (idleSec > 120) return inGame ? base * 2 : base * 3;
  if (idleSec > 30) return Math.round(base * 1.6);
  return base;
}
(function pollLoop() {
  refresh().finally(() => setTimeout(pollLoop, pollDelay()));
})();
document.addEventListener("visibilitychange", () => {
  if (document.hidden) dmSkipHistory = true; // 切回前景時不重播背景期間的彈幕
  else refresh();
});
window.addEventListener("hashchange", () => {
  view = location.hash === "#host" ? "host"
    : location.hash === "#projection" ? "projection" : "participant";
  if (view !== "host") { hostAuthed = false; }
  render(); refresh();
});

// ---------- 彈幕 ----------
// 可以洗版、送出不限速；顯示端排隊分流：同時最多 12 則、分 8 條軌道同軌不重疊，
// 避免擋住抽籤內容。載入/重新整理/切回前景時歷史彈幕只標已讀，不重播。
const DM_MAX_ON_SCREEN = view === "projection" ? 12 : 8;
const DM_LANES = 8;
const DM_QUEUE_MAX = 300; // 30 人同時各送 3–4 則約 105 則，佇列要裝得下不丟
const dmQueue = [];
const dmLaneFreeAt = new Array(DM_LANES).fill(0);
let dmOnScreen = 0;

function playNewDanmaku() {
  if (!state) return;
  const msgs = state.messages || [];
  const maxId = state.latestMsgId ??
    (msgs.length ? msgs[msgs.length - 1].id : 0);
  if (seenMsgId === null || document.hidden || dmSkipHistory) {
    // 第一次載入或背景期間累積的：全部標已讀，不噴出來
    dmSkipHistory = false;
    dmQueue.length = 0;
    seenMsgId = Math.max(seenMsgId || 0, maxId);
    return;
  }
  if (maxId < seenMsgId) seenMsgId = 0; // 主持人重置後 id 重新編號
  for (const m of msgs) {
    if (m.id > seenMsgId) {
      dmQueue.push(m);
      seenMsgId = m.id;
    }
  }
  while (dmQueue.length > DM_QUEUE_MAX) dmQueue.shift();
  pumpDanmaku();
}

function pumpDanmaku() {
  const now = Date.now();
  while (dmQueue.length && dmOnScreen < DM_MAX_ON_SCREEN) {
    // 隨機挑一條空軌道，避免永遠由上往下排、看起來很機械
    const free = [];
    for (let i = 0; i < DM_LANES; i++) if (dmLaneFreeAt[i] <= now) free.push(i);
    if (!free.length) break; // 軌道全忙，等下一輪
    const lane = free[Math.floor(Math.random() * free.length)];
    spawnDanmaku(dmQueue.shift(), lane, now);
  }
}
setInterval(pumpDanmaku, 60); // 細粒度放行，進場時機不被 300ms 節拍卡住

function spawnDanmaku(m, lane, now) {
  const layer = document.getElementById("danmakuLayer");
  const el = document.createElement("div");
  el.className = "danmaku";
  el.textContent = m.name + "：" + m.text;
  const fontSize = view === "projection" ? 32 : 18;
  el.style.fontSize = fontSize + "px";
  // 軌道在畫面上半部，避開中央號碼與下方按鈕/彈幕輸入列；加一點隨機偏移不死板
  const jitter = view === "projection" ? 8 : 6;
  el.style.top = "calc(" + (10 + lane * 5.2) + "vh + " +
    Math.round(Math.random() * jitter * 2 - jitter) + "px)";
  layer.appendChild(el);
  dmOnScreen++;
  const textWidth = el.offsetWidth || (m.name.length + m.text.length + 1) * fontSize;
  const distance = window.innerWidth + textWidth + 40;
  // 速度以 px/秒計（舊版固定 9 秒，手機畫面窄就變龜速爬行）；
  // 長文稍快、每則 ±15% 隨機，像 Bilibili 彈幕自然錯開
  const base = view === "projection" ? 280 : 160;
  const speed = base * (1 + Math.min(textWidth / window.innerWidth, 1) * 0.45) *
    (0.88 + Math.random() * 0.24); // px/s
  const duration = distance / speed * 1000;
  // transform 位移（GPU 加速）+ 淡入淡出，右邊平滑滑入、不突然跳出
  el.animate([
    { transform: "translate3d(0,0,0)", opacity: 0 },
    { opacity: 1, offset: 0.04 },
    { opacity: 1, offset: 0.92 },
    { transform: "translate3d(-" + distance + "px,0,0)", opacity: 0 },
  ], { duration, easing: "linear", fill: "forwards" });
  // 同軌道等這則尾巴進畫面留一點間距就能放下一則
  dmLaneFreeAt[lane] = now + (textWidth + 60) / speed * 1000;
  setTimeout(() => { el.remove(); dmOnScreen--; pumpDanmaku(); }, duration + 100);
}
function renderDanmakuBar() {
  const bar = document.getElementById("danmakuBar");
  if (view === "projection" || !state || !state.danmakuEnabled) {
    bar.innerHTML = ""; return;
  }
  if (bar.dataset.on) return;
  bar.dataset.on = "1";
  bar.innerHTML = '<div class="danmaku-bar">' +
    '<input id="dmInput" type="text" maxlength="40" placeholder="打彈幕…" autocomplete="off">' +
    '<button id="dmSend" type="button">送出</button></div>';
  const input = document.getElementById("dmInput");
  let sending = false;
  const send = async () => {
    if (sending) return; // 防 Enter/點擊重複觸發送兩次
    const text = input.value.trim();
    if (!text) return;
    sending = true;
    setTimeout(() => { sending = false; }, 400);
    input.value = "";
    input.focus(); // 鍵盤不收起，可連發
    try { await api("/api/message", { token, text }); refresh(); }
    catch (e) { /* 彈幕被關閉等，靜默 */ }
  };
  document.getElementById("dmSend").addEventListener("mousedown", (e) => e.preventDefault());
  document.getElementById("dmSend").addEventListener("click", send);
  input.addEventListener("keydown", (e) => {
    // 中文輸入法選字按 Enter 是確認候選字，不是送出；忽略組字中的 Enter
    if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      send();
    }
  });
}

// ---------- 共用片段 ----------
function countdownText() {
  if (!state || !state.bad.countdownStart) return null;
  const elapsed = (Date.now() + serverOffset - state.bad.countdownStart) / 1000;
  if (elapsed < -3 || elapsed > 6) return null;
  if (elapsed < 0) return "準備…";
  if (elapsed < 1) return "3";
  if (elapsed < 2) return "2";
  if (elapsed < 3) return "1";
  return "拆！";
}
// 壞禮物拆完：與伺服器同一套時間推導（拆！顯示 3 秒後完成），
// 不必等輪詢抓到新版本，倒數一結束三畫面就切到完成狀態。
function badDone() {
  if (!state) return false;
  if (state.bad.countdownStart)
    return Date.now() + serverOffset > state.bad.countdownStart + 6000;
  return !!state.bad.done;
}
function canEnd() {
  return state && !state.ended &&
    (state.good.stage === "done" || badDone());
}
let cdDoneRenderedFor = null;
function renderCountdownTick() {
  const el = document.getElementById("countdownEl");
  const t = countdownText();
  if (t) {
    cdDoneRenderedFor = null;
    if (el) el.textContent = t;
    else if (!rolling) render();
  } else if (el) {
    render(); // 倒數剛結束，切到「拆完了」狀態
  } else if (state && state.bad.countdownStart && badDone() &&
             cdDoneRenderedFor !== state.bad.countdownStart) {
    cdDoneRenderedFor = state.bad.countdownStart;
    render();
  }
}
setInterval(renderCountdownTick, 200);

function goodStatusText() {
  const g = state.good;
  if (!g.open && g.stage === "idle") return "好禮物還沒開始";
  if (g.stage === "done") return "好禮物抽完了！";
  const c = g.current;
  if (!c) return "";
  if (g.stage === "intro") return "現在輪到 " + c.drawerName + " 自我介紹";
  if (g.stage === "ready") return c.drawerName + " 準備抽好禮物";
  if (g.stage === "drawn") return c.drawerName + " 拆禮物、唸小卡中";
  return "";
}

// 梗圖輪播：黑人問號、無言小貓、藏狐，圖片走 /memes/ 長快取
function memeCarousel(small) {
  return '<div class="meme-carousel' + (small ? " small" : "") + '">' +
    '<img src="/memes/black-question.jpg" alt="黑人問號梗圖">' +
    '<img src="/memes/speechless-cat.jpg" alt="無言小貓梗圖">' +
    '<img src="/memes/tibetan-fox.jpg" alt="藏狐梗圖"></div>' +
    '<div class="meme-dots"><i>●</i><i>●</i><i>●</i></div>';
}

// ---------- 參加者 ----------
function renderParticipant() {
  const s = state;
  let html = "<h1>聖誕交換禮物</h1>";
  const cd = countdownText();
  if (cd) html += '<div class="countdown" id="countdownEl">' + cd + "</div>";

  if (s.ended) {
    html += '<div class="card"><p class="hint">🎄 Merry Christmas！</p>' +
      '<p class="hint">活動結束，謝謝大家！</p></div>';
    if (s.me) {
      html += '<div class="card"><p class="muted">' + esc(s.me.name) +
        '，你抽到的禮物</p>' +
        '<p class="hint">好禮物：' + (s.myGood
          ? "白色貼紙 " + s.myGood.giftNumber + " 號" : "未進行") + "</p>" +
        '<p class="hint">壞禮物：' + (s.myBad
          ? "紅色貼紙 " + s.myBad.giftNumber + " 號" : "未進行") + "</p></div>";
    }
    html += memeCarousel(true);
  } else if (!s.me) {
    if (s.locked) {
      html += '<div class="card"><p class="hint">遊戲已經開始，不能再加入了。</p>' +
        '<p class="muted">可以看投影畫面和打彈幕同樂！</p></div>';
    } else {
      html += '<div class="card"><p class="hint">輸入姓名加入抽籤</p>' +
        '<input id="joinName" type="text" maxlength="20" placeholder="你的名字">' +
        '<button class="btn-main" id="joinBtn">加入</button>' +
        '<p class="muted">已加入 ' + s.participants.length + " 人</p>" +
        '<p class="error" id="joinErr"></p></div>';
    }
  } else {
    html += '<div class="card"><p class="muted">' + esc(s.me.name) + '，你的號碼是</p>' +
      '<div class="big-number">' + s.me.number + "</div>" +
      '<p class="hint">白色貼紙寫 ' + s.me.number + "，貼在好禮物上<br>紅色貼紙寫 " +
      s.me.number + "，貼在壞禮物上</p></div>";

    const g = s.good, b = s.bad;
    // 好禮物區
    html += '<div class="card"><p><span class="badge green">好禮物</span></p>';
    if (s.myGood) {
      html += '<p class="hint">你抽到白色貼紙</p><div class="big-number">' +
        s.myGood.giftNumber + '</div><p class="muted">拆禮物，唸送禮人的小卡</p>';
    } else if (g.open && g.current && g.current.drawerId === s.me.id &&
               g.stage === "intro") {
      html += '<p class="hint">輪到你了！先自我介紹：名字＋興趣</p>' +
        '<p class="muted">介紹完等主持人開放抽籤</p>';
    } else if (g.open && g.current && g.current.drawerId === s.me.id &&
               g.stage === "ready") {
      html += '<p class="hint">輪到你抽好禮物！</p>' +
        '<button class="btn-main" id="drawGood">抽好禮物</button>';
    } else if (g.open) {
      html += '<p class="hint">' + esc(goodStatusText()) + "</p>" +
        '<p class="progress">已抽 ' + g.drawnCount + " / " + g.total + "</p>";
    } else {
      html += '<p class="muted">還沒開始，等主持人</p>';
    }
    html += "</div>";

    // 壞禮物區
    html += '<div class="card"><p><span class="badge">壞禮物</span></p>';
    if (s.myBad) {
      html += '<p class="hint">你抽到紅色貼紙</p><div class="big-number">' +
        s.myBad.giftNumber + "</div>" + (badDone()
          ? '<p class="hint">壞禮物拆完了！</p>' + memeCarousel(true)
          : '<p class="muted">去拿紅色貼紙 ' + s.myBad.giftNumber +
            " 號，等主持人倒數同時拆</p>");
    } else if (badDone()) {
      html += '<p class="hint">壞禮物拆完了！</p>' + memeCarousel(true);
    } else if (b.open) {
      html += '<p class="hint">壞禮物開放抽籤！</p>' +
        '<button class="btn-main" id="drawBad">抽壞禮物</button>' +
        '<p class="progress">已抽 ' + b.drawnCount + " / " + b.total + "</p>";
    } else {
      html += '<p class="muted">還沒開放，等主持人</p>';
    }
    html += "</div>";
  }
  $app.innerHTML = html;

  const joinBtn = document.getElementById("joinBtn");
  if (joinBtn) {
    const nameInput = document.getElementById("joinName");
    nameInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) joinBtn.click();
    });
    joinBtn.onclick = async () => {
    const name = nameInput.value.trim();
    if (!name) {
      document.getElementById("joinErr").textContent = "先輸入你的名字";
      nameInput.focus(); return;
    }
    try {
      state = await api("/api/join", { name, token });
      render();
    } catch (e) {
      document.getElementById("joinErr").textContent = e.message;
    }
    };
  }
  const dg = document.getElementById("drawGood");
  if (dg) dg.onclick = () => drawWithReveal("good");
  const db = document.getElementById("drawBad");
  if (db) db.onclick = () => drawWithReveal("bad");
}

async function drawWithReveal(kind) {
  if (rolling) return;
  rolling = { kind };
  // 號碼跳動約 1 秒
  $app.innerHTML = "<h1>聖誕交換禮物</h1>" +
    '<div class="card"><p class="hint">馬上揭曉…</p>' +
    '<div class="big-number" id="rollNum">?</div></div>';
  const rollEl = document.getElementById("rollNum");
  const total = Math.max(state.participants.length, 2);
  const timer = setInterval(() => {
    rollEl.textContent = 1 + Math.floor(Math.random() * total);
  }, 70);
  try {
    const [data] = await Promise.all([
      api("/api/draw", { token, kind }),
      new Promise((r) => setTimeout(r, 1050)),
    ]);
    clearInterval(timer);
    state = data;
    const result = kind === "good" ? data.myGood : data.myBad;
    rollEl.textContent = result ? result.giftNumber : "?";
    if (navigator.vibrate) { try { navigator.vibrate(120); } catch (e) {} }
    setTimeout(() => { rolling = null; render(); }, 900);
  } catch (e) {
    clearInterval(timer);
    rolling = null;
    refresh();
  }
}

// ---------- 主持人 ----------
function renderHost() {
  if (!hostAuthed) {
    $app.innerHTML = "<h1>主持人</h1>" +
      '<div class="card"><p class="hint">輸入主持人密碼</p>' +
      '<input id="pinInput" type="password" inputmode="numeric" placeholder="密碼">' +
      '<button class="btn-main" id="pinBtn">進入後台</button>' +
      '<p class="error" id="pinErr"></p></div>';
    document.getElementById("pinInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") document.getElementById("pinBtn").click();
    });
    document.getElementById("pinBtn").onclick = async () => {
      hostPin = document.getElementById("pinInput").value;
      try {
        await api("/api/host/login", {}, true);
        hostAuthed = true;
        sessionStorage.setItem("hostPin", hostPin);
        refresh(true);
      } catch (e) {
        document.getElementById("pinErr").textContent = "密碼錯誤";
      }
    };
    return;
  }
  const s = state;
  const g = s.good, b = s.bad;
  let html = "<h1>主持人後台</h1>";

  if (!s.locked) {
    html += '<div class="card"><p class="hint">第 1 步：確認全員加入（' +
      s.participants.length + ' 人）</p><div class="list">' +
      s.participants.map((p) =>
        '<div class="item"><span>' + p.number + " 號　" + esc(p.name) +
        '</span><button class="btn-small btn-danger" data-remove="' + p.id +
        '">刪除</button></div>').join("") +
      '</div><p class="muted">重複加入的人在這裡刪掉。確認沒問題後開始抽選，開始後就不能再加入。</p></div>';
  } else {
    html += '<div class="card"><p class="progress">共 ' + s.participants.length +
      " 人・加入已鎖定</p></div>";
  }

  if (s.ended) {
    html += '<div class="card"><p class="hint">🎄 活動已結束</p>' +
      '<p class="muted">投影與大家手機正在顯示結束畫面。' +
      '按錯了可用下方「撤銷上一步」回到結束前；下一場請重置活動（保留名單）。</p></div>';
    if (b.results && b.results.length) {
      html += '<div class="card"><p><span class="badge">壞禮物結果</span></p>' +
        '<div class="list">' + b.results.map((r) =>
          '<div class="item"><span>' + esc(r.name) + '</span><span>紅色貼紙 ' +
          r.giftNumber + " 號</span></div>").join("") + "</div></div>";
    }
  } else {
  // 好禮物控制
  html += '<div class="card"><p><span class="badge green">好禮物接龍</span> ' +
    '<span class="progress">已抽 ' + g.drawnCount + " / " + g.total + "</span></p>";
  if (!g.open && g.stage === "idle") {
    html += '<button class="btn-gold" id="randomFirst">隨機抽第一位並開始</button>' +
      '<p class="muted">按下去就開始抽選、鎖定加入。</p>' +
      '<details><summary class="muted">或手動點選第一位</summary><div class="list">' +
      s.participants.map((p) =>
        '<div class="item"><span>' + p.number + " 號　" + esc(p.name) +
        '</span><button class="btn-small" data-first="' + p.id +
        '">選他並開始</button></div>').join("") + "</div></details>";
  } else if (g.stage === "done") {
    html += '<p class="hint">好禮物全部抽完了！</p>';
  } else if (g.current) {
    html += '<p class="hint">' + esc(goodStatusText()) + "</p>";
    if (g.stage === "intro") {
      html += '<button class="btn-main" id="releaseBtn">介紹完了，換' +
        esc(g.current.drawerName) + '抽</button>' +
        '<div class="row"><button class="btn-sub" id="proxyBtn">幫他抽</button>' +
        '<button class="btn-sub" id="skipBtn">他不在，隨機換一位</button></div>';
    } else if (g.stage === "ready") {
      html += '<p class="muted">等 ' + esc(g.current.drawerName) + ' 按手機抽籤</p>' +
        '<button class="btn-sub" id="proxyBtn">他手機不能點，幫他抽</button>';
    } else if (g.stage === "drawn") {
      html += '<p class="hint">抽到白色貼紙 ' + g.current.giftNumber + " 號" +
        (g.current.giverName ? "（送禮人：" + esc(g.current.giverName) + "）" : "") +
        "</p>" +
        '<button class="btn-main" id="confirmBtn">小卡唸完了，換送禮人自我介紹</button>';
    }
    if (g.open) html += '<button class="btn-sub" id="closeGood">暫停好禮物</button>';
    else html += '<button class="btn-gold" id="resumeGood">繼續好禮物</button>';
  }
  html += "</div>";

  // 壞禮物控制
  html += '<div class="card"><p><span class="badge">壞禮物</span> ' +
    '<span class="progress">已抽 ' + b.drawnCount + " / " + b.total + "</span></p>";
  const cdHost = countdownText();
  if (cdHost)
    html += '<div class="countdown" id="countdownEl">' + cdHost + "</div>";
  if (badDone()) {
    html += '<p class="hint">壞禮物拆完了！</p>' +
      '<p class="muted">有人沒跟上可以再倒數一次；' +
      '都好了就結束活動，或繼續另一個環節。</p>' +
      '<button class="btn-gold" id="countdownBtn">再倒數一次</button>' +
      '<button class="btn-main" id="endBtnBad">結束活動</button>';
  } else if (!b.open && b.drawnCount === 0) {
    html += '<button class="btn-main" id="startBad">開放壞禮物抽籤</button>';
  } else {
    const badRemaining = b.total - b.drawnCount;
    const countdownBtn = badRemaining > 0
      ? '<button class="btn-main" id="countdownBtn" disabled>' +
        '倒數拆禮物（還有 ' + badRemaining + ' 人沒抽）</button>' +
        '<p class="muted">全員抽完或一鍵分配後才能倒數拆</p>'
      : '<button class="btn-main" id="countdownBtn">倒數拆禮物</button>';
    if (b.open) {
      html += '<p class="muted">全場自己按手機抽</p>' +
        '<button class="btn-gold" id="assignBtn">幫沒抽的人一鍵分配</button>' +
        countdownBtn +
        '<button class="btn-sub" id="closeBad">暫停壞禮物</button>';
    } else {
      html += '<button class="btn-gold" id="resumeBad">繼續壞禮物</button>' +
        countdownBtn;
    }
  }
  if (b.results && b.results.length) {
    html += '<div class="list">' + b.results.map((r) =>
      '<div class="item"><span>' + esc(r.name) + '</span><span>紅色貼紙 ' +
      r.giftNumber + " 號</span></div>").join("") + "</div>";
  }
  html += "</div>";
  }

  // 其他
  html += '<div class="card">' +
    (canEnd() && !badDone()
      ? '<button class="btn-main" id="endBtn">結束活動</button>' +
        '<p class="muted">投影與大家手機會顯示結束畫面</p>'
      : "") +
    '<div class="row">' +
    '<button class="btn-sub" id="danmakuToggle">彈幕：' +
    (s.danmakuEnabled ? "開" : "關") + "</button>" +
    '<button class="btn-sub" id="undoBtn">撤銷上一步</button></div>' +
    '<button class="btn-sub btn-danger" id="resetBtn">重置活動（保留名單）</button>' +
    '<button class="btn-sub btn-danger" id="resetAllBtn">全部清空（名單也清掉）</button></div>';

  $app.innerHTML = html;

  const host = async (action, body) => {
    try {
      state = await api("/api/host/" + action, body || {}, true);
      render();
    } catch (e) { alert(e.message); }
  };
  document.querySelectorAll("[data-remove]").forEach((el) =>
    el.onclick = () => host("remove", { id: Number(el.dataset.remove) }));
  document.querySelectorAll("[data-first]").forEach((el) =>
    el.onclick = () => host("start-good", { firstId: Number(el.dataset.first) }));
  const rf = document.getElementById("randomFirst");
  if (rf) rf.onclick = async () => {
    // 一步到位：隨機選第一位後直接開始（鎖定加入），不要兩段確認
    rf.disabled = true;
    try {
      const pick = await api("/api/host/random-first", {}, true);
      await host("start-good", { firstId: pick.id });
    } catch (e) { alert(e.message); rf.disabled = false; }
  };
  const bind = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  bind("releaseBtn", () => host("release"));
  bind("proxyBtn", () => host("proxy-draw"));
  bind("skipBtn", () => host("skip-to-random"));
  bind("confirmBtn", () => host("confirm-card"));
  bind("closeGood", () => host("close-good"));
  bind("resumeGood", () => host("start-good", {}));
  bind("startBad", () => host("start-bad"));
  bind("resumeBad", () => host("start-bad"));
  bind("closeBad", () => host("close-bad"));
  bind("assignBtn", () => host("assign-remaining"));
  bind("countdownBtn", () => host("countdown"));
  const endActivity = () => {
    if (confirm("確定結束活動？投影與大家手機會顯示結束畫面。"))
      host("end-activity");
  };
  bind("endBtn", endActivity);
  bind("endBtnBad", endActivity);
  bind("danmakuToggle", () => host("danmaku", { enabled: !state.danmakuEnabled }));
  bind("undoBtn", () => host("undo"));
  bind("resetBtn", () => {
    if (confirm("確定重置活動？名單與編號會保留，抽籤結果、倒數和彈幕會清掉。")) host("reset");
  });
  bind("resetAllBtn", () => {
    if (confirm("確定全部清空？參加者名單、編號、抽籤結果和彈幕全部清掉，回到 0 人。")) host("reset-all");
  });
}

// ---------- 投影 ----------
function renderProjection() {
  const s = state;
  let html = "<h1>聖誕交換禮物</h1>";
  const cd = countdownText();
  if (s.ended) {
    html += '<p class="proj-big">Merry Christmas 🎄</p>' +
      '<p class="proj-big">謝謝大家！</p>' + memeCarousel(false);
  } else if (cd) {
    html += '<div class="countdown" id="countdownEl">' + cd + "</div>" +
      '<p class="proj-big">壞禮物倒數拆！</p>';
  } else if (!s.locked) {
    html += '<p class="proj-big">掃 QR Code 加入抽籤</p>' +
      '<div class="qr"><img alt="加入 QR Code" src="/api/qr?text=' +
      encodeURIComponent(location.origin + "/") + '"></div>' +
      '<p class="proj-big">已加入 ' + s.participants.length + " 人</p>" +
      '<p class="hint">' + s.participants.map((p) =>
        p.number + " " + esc(p.name)).join("　") + "</p>";
  } else {
    const g = s.good, b = s.bad;
    // 壞禮物開始後投影只聚焦壞禮物，好禮物抽完那行不再顯示
    if ((g.open || g.stage === "done") && !(g.stage === "done" && (b.open || badDone()))) {
      html += '<p class="proj-big">' + esc(goodStatusText()) + "</p>";
      if (g.stage === "drawn" && g.current)
        html += '<div class="big-number proj-number">' + g.current.giftNumber +
          '</div><p class="hint">白色貼紙 ' + g.current.giftNumber + " 號</p>";
      html += '<p class="progress">好禮物已抽 ' + g.drawnCount + " / " + g.total + "</p>";
    }
    if (badDone()) {
      html += '<p class="proj-big">壞禮物拆完了！</p>' + memeCarousel(false);
    } else if (b.open) {
      html += '<p class="proj-big">壞禮物開放抽籤！</p>' +
        '<p class="progress">已抽 ' + b.drawnCount + " / " + b.total + "</p>";
    }
    if (!g.open && !b.open && g.stage !== "done" && !badDone())
      html += '<p class="proj-big">等主持人開始…</p>';
  }
  html += '<div class="tree">🎄</div><div class="deer">🦌🎁</div><div class="ground"></div>';
  $app.innerHTML = html;
}

// ---------- 主渲染 ----------
function render() {
  if (!state) { $app.innerHTML = "<h1>聖誕交換禮物</h1><p class='muted'>載入中…</p>"; return; }
  document.body.className = view === "projection" ? "projection" : "";
  const nav = document.getElementById("topnav");
  if (view === "projection") {
    nav.innerHTML = '<button class="btn-small" id="exitProj">← 離開投影</button>';
    document.getElementById("exitProj").onclick = () => history.back();
  } else if (view === "host") {
    nav.innerHTML = '<button class="btn-small" id="toPart">我要抽籤</button>' +
      '<button class="btn-small" id="toProj">投影模式</button>';
    document.getElementById("toPart").onclick = () => { location.hash = ""; };
    document.getElementById("toProj").onclick = () => { location.hash = "#projection"; };
  } else {
    nav.innerHTML = '<button class="btn-small" id="toHost">主持人</button>' +
      '<button class="btn-small" id="toProj">投影模式</button>';
    document.getElementById("toHost").onclick = () => { location.hash = "#host"; };
    document.getElementById("toProj").onclick = () => { location.hash = "#projection"; };
  }
  if (view === "host") renderHost();
  else if (view === "projection") renderProjection();
  else renderParticipant();
  renderDanmakuBar();
}

render();
refresh();
</script>
</body>
</html>
`;
