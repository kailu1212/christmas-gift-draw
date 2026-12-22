// 多角色現場模擬：8 位參加者（各自獨立 context＝8 支手機）＋主持人＋投影電腦
// 真的點 UI 按鈕，不直接打操作 API（只用 API 讀狀態輔助驗證與重置）
import { chromium } from "playwright-core";

const BASE = process.env.BASE || "http://localhost:8787";
const PIN = process.env.HOST_PIN || "testpin1234";
const exe = process.env.CHROME ||
  "/home/hatch/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome";
let pass = 0, fail = 0;
const ok = (c, label) => { console.log((c ? "PASS " : "FAIL ") + label); c ? pass++ : fail++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function state(host) {
  const r = await fetch(BASE + "/api/state", { headers: host ? { "x-host-pin": PIN } : {} });
  return r.json();
}
async function reset() {
  await fetch(BASE + "/api/host/reset", {
    method: "POST", headers: { "content-type": "application/json", "x-host-pin": PIN }, body: "{}",
  });
}
const text = async (page) => (await page.locator("body").innerText()).replace(/\s+/g, " ");
async function waitText(page, sub, timeout = 6000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if ((await text(page)).includes(sub)) return Date.now() - t0;
    await sleep(150);
  }
  return -1;
}

await reset();
const browser = await chromium.launch({ executablePath: exe });

// 投影電腦
const projCtx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
const proj = await projCtx.newPage();
await proj.goto(BASE + "/#projection");
ok(await waitText(proj, "掃 QR Code 加入抽籤") >= 0, "投影：QR Code 加入畫面");
ok(await proj.locator(".qr img").count() === 1, "投影：QR Code 圖片存在");
await proj.screenshot({ path: "screenshots/sim-01-projection-join.png" });

// 8 位參加者各自獨立 context 加入
const names = ["文凱", "Karin", "Adam", "亞璇", "岱瑋", "靜儀", "立堅", "小明"];
const phones = [];
for (let i = 0; i < names.length; i++) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  });
  const page = await ctx.newPage();
  await page.goto(BASE + "/");
  await page.fill("#joinName", names[i]);
  await page.click("#joinBtn");
  const n = i + 1;
  const shown = await waitText(page, "白色貼紙寫 " + n + "，貼在好禮物上");
  const t = await text(page);
  ok(shown >= 0 && t.includes("紅色貼紙寫 " + n + "，貼在壞禮物上"),
    `參加者 ${names[i]} 加入自動編號 ${n}，白/紅色貼紙同號提示`);
  phones.push({ name: names[i], number: n, page });
  if (i === 0) await page.screenshot({ path: "screenshots/sim-02-participant-joined.png" });
}
ok(await waitText(proj, "已加入 8 人") >= 0, "投影：已加入人數即時更新到 8");
await proj.screenshot({ path: "screenshots/sim-03-projection-8joined.png" });

// 主持人
const hostCtx = await browser.newContext({
  viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
});
const host = await hostCtx.newPage();
await host.goto(BASE + "/#host");
await host.fill("#pinInput", PIN);
await host.click("#pinBtn");
ok(await waitText(host, "確認全員加入（8 人）") >= 0, "主持人：輸密碼進後台，名單 8 人");
await host.screenshot({ path: "screenshots/sim-04-host-checklist.png" });

// 主持人真的按「隨機抽第一位並開始」
const t0 = Date.now();
await host.click("#randomFirst");
let s = await state();
for (let i = 0; i < 40 && !s.locked; i++) { await sleep(150); s = await state(); }
console.log("主持人按下到鎖定加入約 " + (Date.now() - t0) + "ms");
const first = s.good.current;
ok(s.locked === true && s.good.stage === "intro" && first,
  `主持人按開始：鎖定加入，第一位 ${first?.drawerName} 自我介紹`);
const projMs = await waitText(proj, "現在輪到 " + first.drawerName + " 自我介紹", 4000);
ok(projMs >= 0, `投影切離 QR Code 顯示輪到 ${first.drawerName}（約 ${projMs}ms 內）`);
ok(!(await text(proj)).includes("掃 QR Code"), "投影不再顯示 QR Code");
await proj.screenshot({ path: "screenshots/sim-05-projection-intro.png" });
await host.screenshot({ path: "screenshots/sim-06-host-intro.png" });

// 所有參加者手機同步
let syncAll = true;
for (const p of phones) {
  const want = p.name === first.drawerName ? "輪到你了" : "現在輪到 " + first.drawerName;
  if (await waitText(p.page, want, 5000) < 0) syncAll = false;
}
ok(syncAll, "8 支手機同步顯示現在輪到誰");
const firstPhone = phones.find((p) => p.name === first.drawerName);
await firstPhone.page.screenshot({ path: "screenshots/sim-07-participant-yourturn.png" });

// 好禮物接龍跑 4 輪：第 3 輪主持人代抽
const goodDrawn = {};
for (let round = 1; round <= 4; round++) {
  s = await state();
  const drawerName = s.good.current.drawerName;
  const drawer = phones.find((p) => p.name === drawerName);
  ok(s.good.stage === "intro", `第 ${round} 輪 ${drawerName} 自我介紹階段`);
  await host.click("#releaseBtn"); // 介紹完了，換○○抽
  if (round === 3) {
    await sleep(600);
    await host.click("#proxyBtn"); // 主持人代抽
    ok(true, `第 ${round} 輪主持人代抽（${drawerName}）`);
  } else {
    const btnMs = await waitText(drawer.page, "輪到你抽好禮物", 5000);
    ok(btnMs >= 0 && await drawer.page.locator("#drawGood").count() === 1,
      `第 ${round} 輪 ${drawerName} 手機出現抽籤按鈕`);
    if (round === 1) await drawer.page.screenshot({ path: "screenshots/sim-08-participant-drawbtn.png" });
    await drawer.page.click("#drawGood"); // 自己按抽
    await sleep(400);
    const rolling = await text(drawer.page);
    ok(rolling.includes("馬上揭曉"), `第 ${round} 輪號碼跳動揭曉中`);
    await sleep(2200);
  }
  s = await state();
  ok(s.good.stage === "drawn" && s.good.current.giftNumber !== drawer.number,
    `第 ${round} 輪 ${drawerName} 抽到白色貼紙 ${s.good.current.giftNumber} 號（沒抽到自己）`);
  goodDrawn[drawerName] = s.good.current.giftNumber;
  if (round === 1) {
    await proj.screenshot({ path: "screenshots/sim-09-projection-drawn.png" });
    await drawer.page.screenshot({ path: "screenshots/sim-10-participant-drawn.png" });
    await host.screenshot({ path: "screenshots/sim-11-host-drawn.png" });
  }
  await host.click("#confirmBtn"); // 小卡唸完了，換送禮人自我介紹
  await sleep(700);
  s = await state();
  ok(s.good.current.drawerNumber === goodDrawn[drawerName],
    `第 ${round} 輪送禮人（白色貼紙 ${goodDrawn[drawerName]} 號）成為下一位`);
}
ok(new Set(Object.values(goodDrawn)).size === 4, "好禮物 4 輪號碼不重複");

// 彈幕
for (const [p, msg] of [[phones[0], "聖誕快樂🎄"], [phones[1], "抽到大獎！"], [phones[2], "哈哈哈哈"]]) {
  await p.page.fill("#dmInput", msg);
  await p.page.click("#dmSend");
  await sleep(350);
}
await sleep(1500);
s = await state();
ok(s.messages.length >= 3, "彈幕送出 3 則");
await proj.screenshot({ path: "screenshots/sim-12-projection-danmaku.png" });

// 壞禮物：主持人開放，6 人自己抽，留 2 位沒抽
await host.click("#startBad");
ok(await waitText(proj, "壞禮物開放抽籤") >= 0, "投影顯示壞禮物開放抽籤");
const badBefore = {};
for (let i = 0; i < 6; i++) {
  const p = phones[i];
  ok(await waitText(p.page, "壞禮物開放抽籤", 5000) >= 0, `${p.name} 手機顯示壞禮物開放`);
  await p.page.click("#drawBad");
  await sleep(2400);
  const t = await text(p.page);
  const m = t.match(/你抽到紅色貼紙\s*(\d+)/);
  badBefore[p.name] = m ? Number(m[1]) : null;
  ok(badBefore[p.name] !== null && badBefore[p.name] !== p.number,
    `${p.name} 自己抽壞禮物紅色貼紙 ${badBefore[p.name]} 號`);
  if (i === 0) await p.page.screenshot({ path: "screenshots/sim-13-participant-bad.png" });
}
await host.screenshot({ path: "screenshots/sim-14-host-bad.png" });

// 主持人一鍵分配沒抽的 2 位
await host.click("#assignBtn");
await sleep(1200);
s = await state(true);
ok(s.bad.drawnCount === 8, "一鍵分配補齊全員 8 人");
const results = Object.fromEntries(s.bad.results.map((r) => [r.name, r.giftNumber]));
ok(Object.keys(badBefore).every((n) => results[n] === badBefore[n]), "已抽 6 人號碼不換");
ok(new Set(Object.values(results)).size === 8, "壞禮物號碼不重複");
ok(phones.every((p) => results[p.name] !== p.number), "壞禮物沒人抽到自己");
for (const p of phones.slice(6)) {
  ok(await waitText(p.page, "你抽到紅色貼紙", 5000) >= 0, `沒抽的 ${p.name} 手機收到分配號碼`);
}

// 倒數拆：投影與手機同步
await host.click("#countdownBtn");
ok(await waitText(proj, "準備…", 4000) >= 0, "投影先顯示準備（同步預留時間）");
await proj.screenshot({ path: "screenshots/sim-15-projection-countdown.png" });
ok(await waitText(proj, "壞禮物倒數拆", 4000) >= 0, "投影倒數拆顯示");
await sleep(2600); // 進入 3、2、1
const projCd = await text(proj);
const phoneCd = await text(phones[0].page);
ok(/3|2|1|拆/.test(projCd), "投影 3/2/1 倒數中：" + projCd.slice(0, 40));
ok(/準備|3|2|1|拆/.test(phoneCd), "參加者手機同步倒數");
await phones[0].page.screenshot({ path: "screenshots/sim-16-participant-countdown.png" });
await sleep(3500);
await proj.screenshot({ path: "screenshots/sim-17-projection-after-countdown.png" });
await host.screenshot({ path: "screenshots/sim-18-host-final.png" });

await browser.close();
await reset();
console.log(`\n模擬完成：${pass} pass / ${fail} fail（本地狀態已重置）`);
process.exit(fail ? 1 : 0);
