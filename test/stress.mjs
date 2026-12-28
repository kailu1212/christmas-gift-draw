// 30 人壓力測試（混合式）：
// - 30 位參加者以 API 同時加入、四波同時送彈幕（模擬 30 支真手機各自 CPU）
// - 投影＋主持人＋2 支參加者手機用真瀏覽器 context，量測同步、顯示遺失、爆版與卡頓
// 預設打本地 wrangler dev；BASE 可覆寫。HOST_PIN 未給時讀 .dev.vars（不印出）。
import { chromium } from "playwright-core";
import { readFileSync, writeFileSync } from "node:fs";

const BASE = process.env.BASE || "http://127.0.0.1:8787";
let PIN = process.env.HOST_PIN;
if (!PIN) {
  try {
    PIN = readFileSync(".dev.vars", "utf8").match(/^HOST_PIN=(.+)$/m)?.[1]?.trim();
  } catch {}
}
PIN ||= "testpin1234";
const exe = process.env.CHROME ||
  "/home/hatch/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome";
const N = Number(process.env.PEOPLE || 30);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pct = (arr, p) => {
  const a = [...arr].sort((x, y) => x - y);
  return a[Math.min(a.length - 1, Math.floor((p / 100) * a.length))];
};
const stats = (arr) => arr.length ? {
  n: arr.length,
  min: Math.round(Math.min(...arr)),
  median: Math.round(pct(arr, 50)),
  p95: Math.round(pct(arr, 95)),
  max: Math.round(Math.max(...arr)),
} : null;

async function api(path, body, host = false) {
  const t0 = Date.now();
  const r = await fetch(BASE + path, {
    method: body ? "POST" : "GET",
    headers: {
      "content-type": "application/json",
      ...(host ? { "x-host-pin": PIN } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json().catch(() => ({}));
  return { status: r.status, data, ms: Date.now() - t0, bytes: JSON.stringify(data).length };
}

const requestCounts = new Map();
function instrument(page, role) {
  const add = (url, status) => {
    let path = url;
    try { path = new URL(url).pathname; } catch {}
    const key = `${role} ${path} ${status}`;
    requestCounts.set(key, (requestCounts.get(key) || 0) + 1);
  };
  page.on("response", (res) => add(res.url(), res.status()));
  page.on("requestfailed", (req) => add(req.url(), "FAILED"));
}

const observerScript = () => {
  window.__dmSeen = [];
  window.__frameGaps = [];
  window.__longTasks = [];
  const record = (el) => {
    if (el?.classList?.contains("danmaku")) {
      window.__dmSeen.push({ text: el.textContent, at: Date.now() });
    }
  };
  new MutationObserver((records) => {
    for (const r of records) for (const n of r.addedNodes) {
      if (n.nodeType === 1) {
        record(n);
        n.querySelectorAll?.(".danmaku").forEach(record);
      }
    }
  }).observe(document, { childList: true, subtree: true });
  let last = performance.now();
  const raf = (t) => {
    window.__frameGaps.push(t - last);
    if (window.__frameGaps.length > 10000) window.__frameGaps.shift();
    last = t;
    requestAnimationFrame(raf);
  };
  requestAnimationFrame(raf);
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__longTasks.push(e.duration);
    }).observe({ entryTypes: ["longtask"] });
  } catch {}
};

await api("/api/host/reset", {}, true);
const browser = await chromium.launch({ executablePath: exe });
const result = { base: BASE, people: N, startedAt: new Date().toISOString() };
const people = Array.from({ length: N }, (_, i) => ({
  i,
  name: `壓力${String(i + 1).padStart(2, "0")}`,
  token: `stress-token-${i + 1}-${Date.now()}`,
}));

try {
  const projCtx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const proj = await projCtx.newPage();
  instrument(proj, "projection");
  await proj.addInitScript(observerScript);
  await proj.goto(BASE + "/#projection", { waitUntil: "domcontentloaded" });

  const hostCtx = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  });
  const host = await hostCtx.newPage();
  instrument(host, "host");
  await host.addInitScript(observerScript);
  await host.goto(BASE + "/#host", { waitUntil: "domcontentloaded" });

  // 30 人同時加入（API，模擬 30 支手機同時按加入）
  const joinT0 = Date.now();
  const joins = await Promise.all(people.map(async (p) => {
    const r = await api("/api/join", { name: p.name, token: p.token });
    p.number = r.data.me?.number;
    return r;
  }));
  result.join = {
    attempted: N,
    succeeded: joins.filter((r) => r.status === 200 && r.data.me).length,
    wallMs: Date.now() - joinT0,
    latencyMs: stats(joins.map((r) => r.ms)),
    uniqueNumbers: new Set(people.map((p) => p.number)).size,
  };
  let s = (await api("/api/state")).data;
  result.join.serverParticipants = s.participants.length;
  const projJoinT0 = Date.now();
  await proj.waitForFunction(
    (n) => document.body.innerText.includes(`已加入 ${n} 人`),
    N,
    { timeout: 10000 },
  );
  result.join.projectionSyncMsAfterJoin = Date.now() - projJoinT0;
  await proj.screenshot({ path: "screenshots/stress-01-projection-30joined.png" });

  // 2 支真手機瀏覽器（已加入身分）
  const phones = [];
  for (const p of people.slice(0, 2)) {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    });
    const page = await ctx.newPage();
    instrument(page, "participant-sample");
    await page.addInitScript(observerScript);
    await page.addInitScript((token) => localStorage.setItem("giftToken", token), p.token);
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(
      () => document.body.innerText.includes("白色貼紙寫"),
      null,
      { timeout: 10000 },
    );
    phones.push({ ...p, page });
  }

  // 主持人真的按開始
  await host.fill("#pinInput", PIN);
  await host.click("#pinBtn");
  await host.waitForFunction(
    (n) => document.body.innerText.includes(`確認全員加入（${n} 人）`),
    N,
    { timeout: 10000 },
  );
  const startT0 = Date.now();
  await host.click("#randomFirst");
  await proj.waitForFunction(
    () => document.body.innerText.includes("現在輪到") &&
      document.body.innerText.includes("自我介紹"),
    null,
    { timeout: 10000 },
  );
  const phoneSync = await Promise.all(phones.map(async (p) => {
    await p.page.waitForFunction(
      () => document.body.innerText.includes("自我介紹"),
      null,
      { timeout: 10000 },
    );
    return Date.now() - startT0;
  }));
  s = (await api("/api/state")).data;
  result.start = {
    projectionSyncMs: Date.now() - startT0,
    phoneSyncMs: phoneSync,
    locked: s.locked,
    firstDrawer: s.good.current?.drawerName,
  };

  for (const page of [proj, host, ...phones.map((p) => p.page)]) {
    await page.evaluate(() => {
      window.__dmSeen.length = 0;
      window.__frameGaps.length = 0;
      window.__longTasks.length = 0;
    });
  }

  // 監測 server 實際收到（state 只回最近 N 則，爆發期間高頻抓 union；監測請求不計入瀏覽器數）
  const serverMessages = new Map();
  let monitoring = true;
  let monitorRequests = 0;
  let maxStateBytes = 0;
  const monitor = (async () => {
    while (monitoring) {
      const r = await api("/api/state");
      monitorRequests++;
      maxStateBytes = Math.max(maxStateBytes, r.bytes);
      for (const m of r.data.messages || []) {
        if (m.text.startsWith("STRESS-")) serverMessages.set(m.text, m);
      }
      await sleep(40);
    }
  })();

  const maxSamples = { projection: 0, phone: 0 };
  let sampling = true;
  const sampler = (async () => {
    while (sampling) {
      const [a, b] = await Promise.all([
        proj.locator(".danmaku").count().catch(() => 0),
        phones[0].page.locator(".danmaku").count().catch(() => 0),
      ]);
      maxSamples.projection = Math.max(maxSamples.projection, a);
      maxSamples.phone = Math.max(maxSamples.phone, b);
      await sleep(80);
    }
  })();

  // 每人 3–4 則：四波同時送（30+30+30+15=105），波距 450ms 對齊前端防重複鎖
  const sent = [];
  const sendResults = [];
  const burstT0 = Date.now();
  for (let j = 0; j < 4; j++) {
    const wave = people.filter((p) => j < 3 || p.i < 15);
    const waveAt = Date.now();
    const results = await Promise.all(wave.map(async (p) => {
      const text = `STRESS-${String(p.i + 1).padStart(2, "0")}-${j + 1} 🎉`;
      sent.push({ text, name: p.name, clickAt: waveAt });
      const r = await api("/api/message", { token: p.token, text });
      return { text, status: r.status, ms: r.ms };
    }));
    sendResults.push(...results);
    if (j < 3) await sleep(Math.max(0, 450 - (Date.now() - waveAt)));
  }
  const burstWallMs = Date.now() - burstT0;
  await sleep(1000);
  monitoring = false;
  await monitor;
  await proj.screenshot({ path: "screenshots/stress-02-projection-burst.png" });
  await phones[0].page.screenshot({ path: "screenshots/stress-03-phone-burst.png" });

  // 等佇列播完或穩定
  let lastSeen = -1, stableSince = Date.now();
  const drainT0 = Date.now();
  while (Date.now() - drainT0 < 120000) {
    const seen = await proj.evaluate(() => window.__dmSeen.length).catch(() => 0);
    if (seen !== lastSeen) {
      lastSeen = seen;
      stableSince = Date.now();
    } else if (Date.now() - stableSince > 7000 && Date.now() - drainT0 > 12000) {
      break;
    }
    await sleep(1000);
  }
  sampling = false;
  await sampler;

  const collect = async (page) => page.evaluate(() => ({
    seen: window.__dmSeen,
    frameGaps: window.__frameGaps,
    longTasks: window.__longTasks,
  }));
  const projObs = await collect(proj);
  const phoneObs = await collect(phones[0].page);
  const phone2Obs = await collect(phones[1].page);
  const hostObs = await collect(host);
  const uniqueSeen = (obs) => {
    const map = new Map();
    for (const x of obs.seen) {
      const m = x.text.match(/STRESS-\d+-\d+/);
      if (m && !map.has(m[0])) map.set(m[0], x.at);
    }
    return map;
  };
  const projSeen = uniqueSeen(projObs);
  const phoneSeen = uniqueSeen(phoneObs);
  const phone2Seen = uniqueSeen(phone2Obs);
  const hostSeen = uniqueSeen(hostObs);
  const sentByKey = new Map(sent.map((x) => [x.text.replace(" 🎉", ""), x]));
  const delayStats = (seen) => {
    const fromClick = [], fromServer = [];
    for (const [key, at] of seen) {
      const src = sentByKey.get(key);
      if (src) fromClick.push(at - src.clickAt);
      const server = [...serverMessages.values()].find((m) => m.text.startsWith(key));
      if (server) fromServer.push(at - server.ts);
    }
    return { fromClickMs: stats(fromClick), fromServerMs: stats(fromServer) };
  };

  s = (await api("/api/state")).data;
  result.danmaku = {
    attempted: sent.length,
    burstWallMs,
    sendSucceeded: sendResults.filter((r) => r.status === 200).length,
    sendFailed: sendResults.filter((r) => r.status !== 200).length,
    sendLatencyMs: stats(sendResults.map((r) => r.ms)),
    serverReceivedUnique: serverMessages.size,
    serverLost: sent.length - serverMessages.size,
    finalStateReturnedMessages: (s.messages || []).length,
    maxStateBytesDuringBurst: maxStateBytes,
    projectionDisplayedUnique: projSeen.size,
    projectionNeverDisplayed: sent.length - projSeen.size,
    phone1DisplayedUnique: phoneSeen.size,
    phone1NeverDisplayed: sent.length - phoneSeen.size,
    phone2DisplayedUnique: phone2Seen.size,
    hostDisplayedUnique: hostSeen.size,
    maxOnScreen: maxSamples,
    drainWaitMs: Date.now() - drainT0,
    projectionDelay: delayStats(projSeen),
    phoneDelay: delayStats(phoneSeen),
    monitorRequestsExcluded: monitorRequests,
  };
  const perf = (obs) => ({
    frameGapMs: stats(obs.frameGaps.filter((x) => x > 0 && x < 1000)),
    longTaskCount: obs.longTasks.length,
    longTaskMaxMs: obs.longTasks.length ? Math.round(Math.max(...obs.longTasks)) : 0,
  });
  result.performance = {
    projection: perf(projObs),
    phone1: perf(phoneObs),
  };
  await proj.screenshot({ path: "screenshots/stress-04-projection-after-drain.png" });
} finally {
  result.browserRequests = Object.fromEntries([...requestCounts.entries()].sort());
  result.browserRequestTotal = [...requestCounts.values()].reduce((a, b) => a + b, 0);
  await browser.close().catch(() => {});
  const reset = await api("/api/host/reset", {}, true);
  const clean = (await api("/api/state")).data;
  result.reset = {
    status: reset.status,
    participants: clean.participants.length,
    locked: clean.locked,
    ended: clean.ended,
    messages: clean.messages.length,
  };
  result.finishedAt = new Date().toISOString();
  writeFileSync("screenshots/stress-result.json", JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
}
