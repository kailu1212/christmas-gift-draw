// 最終驗證：8 位參加者＋主持人＋投影，真瀏覽器點 UI 跑完整流程
import { chromium } from "playwright-core";
const BASE = process.env.BASE || "http://localhost:8787";
const PIN = process.env.HOST_PIN || "testpin1234";
const exe = process.env.CHROME || "/home/hatch/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome";
let pass = 0, fail = 0; const fails = [];
const ok = (c, label) => { console.log((c ? "PASS " : "FAIL ") + label); if (c) pass++; else { fail++; fails.push(label); } };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function state(host) {
  const r = await fetch(BASE + "/api/state", { headers: host ? { "x-host-pin": PIN } : {} });
  return r.json();
}
async function reset() {
  await fetch(BASE + "/api/host/reset", { method: "POST", headers: { "content-type": "application/json", "x-host-pin": PIN }, body: "{}" });
}
const text = async (p) => (await p.locator("body").innerText()).replace(/\s+/g, " ");
async function waitText(p, sub, timeout = 9000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { if ((await text(p)).includes(sub)) return true; await sleep(150); }
  return false;
}
async function waitState(fn, timeout = 9000) {
  const t0 = Date.now(); let s = await state(true);
  while (Date.now() - t0 < timeout) { if (fn(s)) return s; await sleep(200); s = await state(true); }
  return s;
}
const shot = (p, n) => p.screenshot({ path: "screenshots/final-" + n + ".png" });

await reset();
const browser = await chromium.launch({ executablePath: exe });
const mkPhone = async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage(); page.on("dialog", d => d.accept()); return page;
};

// 投影
const projCtx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
const proj = await projCtx.newPage(); proj.on("dialog", d => d.accept());
await proj.goto(BASE + "/#projection");
ok(await waitText(proj, "掃 QR Code 加入抽籤"), "投影 QR Code 加入畫面");
ok(await proj.locator(".qr img").count() === 1, "投影 QR Code 圖片");
await shot(proj, "01-projection-join");

// 主持人密碼錯誤→正確
const host = await mkPhone();
await host.goto(BASE + "/#host");
await host.fill("#pinInput", "wrongpin"); await host.click("#pinBtn");
ok(await waitText(host, "密碼錯誤"), "主持人密碼錯誤提示");
await shot(host, "02-host-pin");
await host.fill("#pinInput", PIN); await host.click("#pinBtn");
ok(await waitText(host, "確認全員加入（0 人）"), "主持人密碼正確進後台");

// 8 人加入 + 1 重複
const names = ["文凱", "Karin", "Adam", "亞璇", "岱瑋", "靜儀", "立堅", "小明"];
const phones = [];
for (let i = 0; i < 8; i++) {
  const page = await mkPhone(); await page.goto(BASE + "/");
  await page.fill("#joinName", names[i]); await page.click("#joinBtn");
  const good = await waitText(page, `白色貼紙寫 ${i + 1}，貼在好禮物上`);
  ok(good && (await text(page)).includes(`紅色貼紙寫 ${i + 1}，貼在壞禮物上`), `加入編號 ${i + 1} 好壞同號 ${names[i]}`);
  phones.push({ name: names[i], number: i + 1, page });
}
await shot(phones[0].page, "03-participant-joined");
const dup = await mkPhone(); await dup.goto(BASE + "/");
await dup.fill("#joinName", "文凱"); await dup.click("#joinBtn");
await waitText(dup, "白色貼紙寫 9");
ok((await state(true)).participants.length === 9, "重複加入多一筆（9 人）");
ok(await waitText(proj, "已加入 9 人"), "投影人數即時更新 9");
await shot(proj, "04-projection-9joined");
// 主持人刪除重複（9 號）
await waitText(host, "確認全員加入（9 人）");
await shot(host, "05-host-checklist");
const items = host.locator(".item");
for (let i = 0; i < await items.count(); i++) {
  if ((await items.nth(i).innerText()).includes("9 號")) { await items.nth(i).locator("[data-remove]").click(); break; }
}
let s = await waitState(x => x.participants.length === 8);
ok(s.participants.length === 8, "主持人刪除重複加入，剩 8 人");

// 彈幕：Enter 只送一次、洗版、投影收到、刷新不重播
const before = (await state(true)).latestMsgId;
await phones[0].page.fill("#dmInput", "最終驗證彈幕");
await phones[0].page.press("#dmInput", "Enter");
await sleep(900);
s = await state(true);
ok(s.latestMsgId === before + 1, `彈幕 Enter 只送一次（+${s.latestMsgId - before}）`);
for (let i = 0; i < 10; i++) {
  await phones[1].page.fill("#dmInput", "洗版" + i);
  await phones[1].page.click("#dmSend"); await sleep(450);
}
ok(await waitText(proj, "洗版", 6000) || (await proj.locator(".danmaku").count()) > 0, "投影收到彈幕");
await shot(proj, "06-projection-danmaku");
await phones[2].page.reload(); await sleep(1800);
ok(await phones[2].page.locator(".danmaku").count() === 0, "刷新不重播歷史彈幕");

// 手動第一位 → 撤銷 → 隨機第一位
await host.locator("summary").first().click(); await host.locator("[data-first]").first().click();
s = await waitState(x => x.locked && x.good.stage === "intro");
ok(s.locked && s.good.current.drawerName === "文凱", "手動選第一位並開始、鎖定加入");
await host.click("#undoBtn");
s = await waitState(x => !x.locked && x.good.stage === "idle");
ok(!s.locked, "撤銷開始，回到未鎖定");
await host.click("#randomFirst");
s = await waitState(x => x.locked && x.good.stage === "intro");
ok(s.locked && !!s.good.current, "隨機抽第一位並開始：" + (s.good.current?.drawerName || "?"));
ok(await waitText(proj, "自我介紹"), "投影同步輪到誰自我介紹");
await shot(proj, "07-projection-intro"); await shot(host, "08-host-intro");
// 鎖定後不能加入
const late = await mkPhone(); await late.goto(BASE + "/");
ok(await waitText(late, "遊戲已經開始，不能再加入"), "開始後鎖定加入");

// 好禮物接龍全程（含代抽、跳過、撤銷重抽）
const byName = Object.fromEntries(phones.map(p => [p.name, p]));
let round = 0, didProxy = false, didSkip = false, didUndo = false;
while (true) {
  s = await state(true);
  if (s.good.stage === "done") break;
  if (round > 20) break;
  round++;
  const drawerName = s.good.current.drawerName;
  const drawer = byName[drawerName];
  if (round === 3 && !didSkip) {
    await host.click("#skipBtn"); await sleep(600);
    const s2 = await state(true);
    ok(s2.good.current.drawerName !== drawerName, `跳過不在的人（${drawerName}→${s2.good.current.drawerName}）`);
    didSkip = true; continue;
  }
  if (round === 4 && !didProxy) {
    await host.click("#proxyBtn");
    s = await waitState(x => x.good.stage === "drawn");
    ok(s.good.stage === "drawn", "主持人代抽");
    didProxy = true;
  } else {
    ok(await waitText(drawer.page, "輪到你了", 6000), `第${round}輪 ${drawerName} 手機顯示輪到你自我介紹`);
    if (round === 1) await shot(drawer.page, "09-participant-yourturn");
    await host.click("#releaseBtn");
    ok(await waitText(drawer.page, "抽好禮物", 6000), `第${round}輪放行後出現抽籤按鈕`);
    if (round === 1) await shot(drawer.page, "10-participant-drawbtn");
    await drawer.page.click("#drawGood");
    await sleep(350);
    const rollingTxt = await text(drawer.page);
    if (round === 1) ok(rollingTxt.includes("馬上揭曉"), "號碼跳動揭曉中");
    s = await waitState(x => x.good.stage === "drawn");
    ok(s.good.stage === "drawn", `第${round}輪 ${drawerName} 自己抽完成`);
    if (round === 1) { await sleep(1200); await shot(proj, "11-projection-drawn"); await shot(host, "12-host-drawn"); }
  }
  if (round === 2 && !didUndo) {
    const cnt = s.good.drawnCount;
    await host.click("#undoBtn");
    s = await waitState(x => x.good.drawnCount === cnt - 1);
    ok(s.good.drawnCount === cnt - 1, "撤銷上一步（抽籤退回）");
    didUndo = true;
    // 重抽這一輪
    const d2 = byName[s.good.current.drawerName];
    if (s.good.stage === "intro") await host.click("#releaseBtn");
    await waitText(d2.page, "抽好禮物", 6000);
    await d2.page.click("#drawGood");
    s = await waitState(x => x.good.stage === "drawn");
    ok(s.good.stage === "drawn", "撤銷後重抽成功");
  }
  // 唸小卡換送禮人
  await waitText(host, "小卡唸完了");
  await host.click("#confirmBtn"); await sleep(500);
}
s = await state(true);
ok(s.good.stage === "done" && s.good.drawnCount === 8, "好禮物接龍全程完成 8/8");
// 好禮物不抽到自己、不重複（逐支手機讀 myGood）
const goodNums = [];
for (const p of phones) {
  const t = await text(p.page);
  const m = t.match(/你抽到白色貼紙\s*(\d+)/);
  goodNums.push(m ? Number(m[1]) : null);
}
ok(goodNums.every((n, i) => n && n !== i + 1), "好禮物沒人抽到自己 " + goodNums.join(","));
ok(new Set(goodNums).size === 8, "好禮物號碼不重複");
await shot(proj, "13-projection-good-done");

// 壞禮物：開放、6 人自己抽、一鍵分配
await host.click("#startBad");
s = await waitState(x => x.bad.open);
ok(s.bad.open, "主持人開放壞禮物");
ok(await waitText(proj, "壞禮物開放抽籤"), "投影顯示壞禮物開放");
await shot(host, "14-host-bad-open");
for (let i = 0; i < 6; i++) {
  await waitText(phones[i].page, "抽壞禮物", 6000);
  await phones[i].page.click("#drawBad"); await sleep(2200);
}
s = await state(true);
ok(s.bad.drawnCount === 6, "壞禮物 6 人自己抽（已抽 " + s.bad.drawnCount + "）");
const beforeAssign = { ...Object.fromEntries((s.bad.results || []).map(r => [r.id, r.giftNumber])) };
await host.click("#assignBtn");
s = await waitState(x => x.bad.drawnCount === 8);
ok(s.bad.drawnCount === 8, "一鍵分配補齊 8/8");
const afterAssign = Object.fromEntries((s.bad.results || []).map(r => [r.id, r.giftNumber]));
ok(Object.entries(beforeAssign).every(([id, n]) => afterAssign[id] === n), "一鍵分配不換已抽號碼");
const badNums = phones.map((p, i) => afterAssign[s.participants[i].id]);
ok(badNums.every((n, i) => n !== i + 1) && new Set(badNums).size === 8, "壞禮物不抽到自己、不重複 " + badNums.join(","));

// 倒數同步 → 拆完梗圖輪播
await host.click("#countdownBtn");
ok(await waitText(proj, "壞禮物倒數拆", 6000), "投影倒數拆禮物");
await shot(proj, "15-projection-countdown");
await sleep(9500);
ok(await waitText(proj, "壞禮物拆完了", 6000), "投影拆完狀態");
ok(await proj.locator(".meme-carousel img").count() === 3, "拆完梗圖輪播 3 張");
await shot(proj, "16-projection-bad-done-meme");
await shot(phones[0].page, "17-participant-bad-done");
await shot(host, "18-host-bad-done");
// 再倒數一次
await host.click("#countdownBtn");
ok(await waitText(proj, "壞禮物倒數拆", 6000), "再倒數一次");
await sleep(9500);
ok(await waitText(proj, "壞禮物拆完了", 6000), "再倒數後回到拆完");

// 結束活動 → 回顧 → 撤銷結束 → 再結束
await host.click("#endBtnBad");
s = await waitState(x => x.ended);
ok(s.ended, "結束活動");
ok(await waitText(proj, "Merry Christmas"), "投影結束畫面");
ok(await waitText(phones[0].page, "活動結束"), "參加者結束回顧");
await shot(proj, "19-projection-ended"); await shot(phones[0].page, "20-participant-ended"); await shot(host, "21-host-ended");
await host.click("#undoBtn");
s = await waitState(x => !x.ended);
ok(!s.ended, "撤銷結束活動");
await waitText(host, "結束活動"); await host.click("#endBtnBad");
s = await waitState(x => x.ended);
ok(s.ended, "再次結束活動");

// 投影離開
await proj.goto(BASE + "/"); await sleep(800);
await proj.evaluate(() => { location.hash = "#projection"; }); await sleep(1200);
await proj.click("#exitProj"); await sleep(1200);
ok(!proj.url().includes("#projection"), "離開投影回上一頁");

// 重置
await host.click("#resetBtn");
s = await waitState(x => x.participants.length === 8 && !x.locked && !x.ended && x.messages.length === 0);
ok(s.participants.length === 8 && !s.locked, "重置活動保留名單、回到可重新開始");
await shot(host, "22-host-reset");

console.log(`\n=== ${pass} pass / ${fail} fail ===`);
if (fails.length) console.log("FAILURES:\n- " + fails.join("\n- "));
await browser.close();
process.exit(fail ? 1 : 0);
