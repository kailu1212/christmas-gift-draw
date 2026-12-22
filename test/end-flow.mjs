// 結束流程模擬：
// 情境 A 好禮物抽完 → 壞禮物開放/一鍵分配 → 倒數 → 拆完狀態 → 結束活動
// 情境 B 只做壞禮物 → 倒數拆完 → 結束活動（不綁順序）
// 真的點 UI 按鈕，三畫面截圖目視確認。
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
async function waitText(page, sub, timeout = 8000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if ((await text(page)).includes(sub)) return Date.now() - t0;
    await sleep(150);
  }
  return -1;
}

const browser = await chromium.launch({ executablePath: exe });

async function setup(names) {
  await reset();
  const projCtx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const proj = await projCtx.newPage();
  await proj.goto(BASE + "/#projection");
  const phones = [];
  for (const name of names) {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    });
    const page = await ctx.newPage();
    await page.goto(BASE + "/");
    await page.fill("#joinName", name);
    await page.click("#joinBtn");
    await waitText(page, "你的號碼是");
    phones.push({ name, page, ctx });
  }
  const hostCtx = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  });
  const host = await hostCtx.newPage();
  host.on("dialog", (d) => d.accept()); // 結束活動確認框
  await host.goto(BASE + "/#host");
  await host.fill("#pinInput", PIN);
  await host.click("#pinBtn");
  await waitText(host, "確認全員加入");
  return { proj, projCtx, phones, host, hostCtx };
}
async function teardown({ projCtx, phones, hostCtx }) {
  await projCtx.close(); await hostCtx.close();
  for (const p of phones) await p.ctx.close();
}

// ---------- 情境 A：好禮物抽完 → 壞禮物 → 倒數 → 拆完 → 結束 ----------
{
  const env = await setup(["文凱", "Karin", "Adam", "亞璇"]);
  const { proj, phones, host } = env;

  await host.click("#randomFirst");
  await sleep(800);
  for (let round = 1; round <= 4; round++) {
    const s = await state();
    ok(s.good.stage === "intro", `A 第 ${round} 輪自我介紹（${s.good.current.drawerName}）`);
    await host.click("#releaseBtn");
    await sleep(500);
    await host.click("#proxyBtn"); // 代抽加速模擬
    await sleep(700);
    await host.click("#confirmBtn");
    await sleep(700);
  }
  let s = await state();
  ok(s.good.stage === "done" && s.good.drawnCount === 4, "A 好禮物全部抽完");
  ok(await waitText(proj, "好禮物抽完了") >= 0, "A 投影顯示好禮物抽完了");
  ok(await waitText(host, "結束活動") >= 0, "A 好禮物抽完後主持人有結束活動按鈕");

  await host.click("#startBad");
  ok(await waitText(proj, "壞禮物開放抽籤") >= 0, "A 投影壞禮物開放抽籤");
  for (const p of phones.slice(0, 2)) {
    await waitText(p.page, "壞禮物開放抽籤");
    await p.page.click("#drawBad");
    await sleep(2400);
  }
  await host.click("#assignBtn");
  await sleep(1000);
  s = await state(true);
  ok(s.bad.drawnCount === 4, "A 一鍵分配補齊 4 人");

  await host.click("#countdownBtn");
  ok(await waitText(proj, "壞禮物倒數拆", 5000) >= 0, "A 投影倒數拆");
  // 準備 2.5s + 3/2/1 + 拆！3s 後自動進入完成狀態
  const doneMs = await waitText(proj, "壞禮物拆完了", 12000);
  ok(doneMs >= 0, "A 倒數後投影自動切到壞禮物拆完了（不再停在開放抽籤）");
  ok((await text(proj)).includes("展示最搞笑的 3 份"), "A 投影提示展示最搞笑的 3 份");
  await proj.screenshot({ path: "screenshots/end-01-projection-bad-done.png" });

  ok(await waitText(host, "壞禮物拆完了") >= 0, "A 主持人後台顯示拆完狀態");
  const hostText = await text(host);
  ok(hostText.includes("再倒數一次") && hostText.includes("結束活動"),
    "A 主持人有再倒數一次＋結束活動按鈕");
  ok(hostText.includes("紅色貼紙"), "A 主持人看得到壞禮物結果名單");
  await host.screenshot({ path: "screenshots/end-02-host-bad-done.png" });

  ok(await waitText(phones[0].page, "壞禮物拆完了") >= 0, "A 參加者手機顯示拆完了");
  ok((await text(phones[0].page)).includes("你抽到紅色貼紙"),
    "A 參加者手機顯示自己紅色貼紙號碼");
  await phones[0].page.screenshot({ path: "screenshots/end-03-participant-bad-done.png" });

  // 再倒數一次：回到倒數，拆完後再次進入完成狀態
  await host.click("#countdownBtn");
  ok(await waitText(proj, "壞禮物倒數拆", 5000) >= 0, "A 再倒數一次投影回到倒數");
  ok(await waitText(proj, "壞禮物拆完了", 12000) >= 0, "A 再倒數後再次拆完");

  await host.click("#endBtnBad");
  ok(await waitText(proj, "Merry Christmas") >= 0, "A 結束後投影 Merry Christmas");
  ok((await text(proj)).includes("謝謝大家"), "A 投影謝謝大家");
  await proj.screenshot({ path: "screenshots/end-04-projection-ended.png" });
  ok(await waitText(phones[0].page, "活動結束") >= 0, "A 參加者手機顯示活動結束");
  const recap = await text(phones[0].page);
  ok(/好禮物：白色貼紙 \d+ 號/.test(recap) && /壞禮物：紅色貼紙 \d+ 號/.test(recap),
    "A 參加者回顧好/壞禮物號碼");
  await phones[0].page.screenshot({ path: "screenshots/end-05-participant-ended.png" });
  ok(await waitText(host, "活動已結束") >= 0, "A 主持人後台顯示活動已結束");
  ok((await text(host)).includes("重置活動（保留名單）"), "A 主持人後台保留重置活動（保留名單）");
  await host.screenshot({ path: "screenshots/end-06-host-ended.png" });
  s = await state();
  ok(s.ended === true && s.bad.done === true, "A 伺服器狀態 ended + bad.done");
  await teardown(env);
}

// ---------- 情境 B：只做壞禮物就結束 ----------
{
  const env = await setup(["文凱", "Karin", "Adam"]);
  const { proj, phones, host } = env;
  await host.click("#startBad");
  ok(await waitText(proj, "壞禮物開放抽籤") >= 0, "B 只開放壞禮物");
  await host.click("#assignBtn");
  await sleep(800);
  await host.click("#countdownBtn");
  ok(await waitText(proj, "壞禮物拆完了", 12000) >= 0, "B 壞禮物拆完狀態");
  await host.click("#endBtnBad");
  ok(await waitText(proj, "Merry Christmas") >= 0, "B 只做壞禮物也能結束活動");
  await waitText(phones[0].page, "活動結束");
  const recap = await text(phones[0].page);
  ok(recap.includes("好禮物：未進行") && /壞禮物：紅色貼紙 \d+ 號/.test(recap),
    "B 回顧顯示好禮物未進行、壞禮物號碼");
  await proj.screenshot({ path: "screenshots/end-07-projection-bad-only-ended.png" });
  await phones[0].page.screenshot({ path: "screenshots/end-08-participant-bad-only-ended.png" });
  await teardown(env);
}

await browser.close();
await reset();
console.log(`\n結束流程模擬：${pass} pass / ${fail} fail（本地狀態已重置）`);
process.exit(fail ? 1 : 0);
