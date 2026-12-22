// 梗圖輪播模擬：壞禮物拆完投影輪播 → 結束畫面輪播 → 手機小圖
// 真的點 UI（加入、主持人開放/一鍵分配/倒數/結束），截圖目視確認。
import { chromium } from "playwright-core";

const BASE = process.env.BASE || "http://127.0.0.1:8787";
const PIN = process.env.HOST_PIN || "testpin1234";
const exe = process.env.CHROME ||
  "/home/hatch/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome";
const dir = process.env.HOME + "/workspace/christmas-gift-draw";
let pass = 0, fail = 0;
const ok = (c, label) => { console.log((c ? "PASS " : "FAIL ") + label); c ? pass++ : fail++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const text = async (page) => (await page.locator("body").innerText()).replace(/\s+/g, " ");
async function waitText(page, sub, timeout = 12000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if ((await text(page)).includes(sub)) return true;
    await sleep(150);
  }
  return false;
}
async function reset() {
  await fetch(BASE + "/api/host/reset", {
    method: "POST",
    headers: { "content-type": "application/json", "x-host-pin": PIN },
    body: "{}",
  });
}

// 圖片路由與快取
for (const name of ["black-question.jpg", "speechless-cat.jpg", "tibetan-fox.jpg"]) {
  const r = await fetch(BASE + "/memes/" + name);
  ok(r.status === 200 && (r.headers.get("cache-control") || "").includes("immutable"),
    "memes route + immutable cache: " + name);
  ok((r.headers.get("content-type") || "").includes("image/jpeg"), "jpeg content-type: " + name);
}

await reset();
const browser = await chromium.launch({ executablePath: exe });
const projCtx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
const proj = await projCtx.newPage();
await proj.goto(BASE + "/#projection");

const phones = [];
for (const name of ["文凱", "阿文", "小明"]) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  });
  const page = await ctx.newPage();
  await page.goto(BASE + "/");
  await page.fill("#joinName", name);
  await page.click("#joinBtn");
  await waitText(page, "你的號碼是");
  phones.push(page);
}

const hostCtx = await browser.newContext({
  viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
});
const host = await hostCtx.newPage();
host.on("dialog", (d) => d.accept());
await host.goto(BASE + "/#host");
await host.fill("#pinInput", PIN);
await host.click("#pinBtn");
await waitText(host, "確認全員加入");
await host.click("#startBad");
await waitText(host, "一鍵分配");
await host.click("#assignBtn");
await sleep(600);
await host.click("#countdownBtn");

// 倒數 2.5 秒準備 + 3/2/1 + 拆！3 秒後進入拆完狀態
ok(await waitText(proj, "壞禮物拆完了！", 15000), "projection bad-done");
await sleep(1200); // 第一張梗圖淡入完成
let body = await text(proj);
ok(!body.includes("展示最搞笑"), "projection: 展示最搞笑的 3 份 已去掉");
ok(await proj.locator(".meme-carousel img").count() === 3, "carousel has 3 memes");
const op1 = await proj.evaluate(() =>
  [...document.querySelectorAll(".meme-carousel img")].map((i) => getComputedStyle(i).opacity));
await proj.screenshot({ path: dir + "/screenshots/meme-live-bad-done.png" });
await sleep(2600); // 換到第二張
const op2 = await proj.evaluate(() =>
  [...document.querySelectorAll(".meme-carousel img")].map((i) => getComputedStyle(i).opacity));
ok(op1[0] > 0.9 && op2[1] > 0.9, `carousel rotates (${op1} -> ${op2})`);
await proj.screenshot({ path: dir + "/screenshots/meme-live-bad-done-2.png" });

// 手機拆完小圖
ok(await waitText(phones[0], "壞禮物拆完了！"), "phone bad-done");
ok(!(await text(phones[0])).includes("展示最搞笑"), "phone: phrase removed");
ok(await phones[0].locator(".meme-carousel.small img").count() === 3, "phone small carousel");
await phones[0].screenshot({ path: dir + "/screenshots/meme-live-phone-bad-done.png" });

// 結束活動
await waitText(host, "結束活動");
await host.click("#endBtnBad");
ok(await waitText(proj, "Merry Christmas"), "projection ended");
await sleep(1200);
ok(await proj.locator(".meme-carousel img").count() === 3, "ended carousel");
await proj.screenshot({ path: dir + "/screenshots/meme-live-ended.png" });
ok(await waitText(phones[0], "活動結束"), "phone ended");
ok((await text(phones[0])).includes("紅色貼紙"), "phone number recap kept");
await sleep(1200); // 等第一張梗圖淡入完成再截圖
await phones[0].screenshot({ path: dir + "/screenshots/meme-live-phone-ended.png" });

await browser.close();
console.log(`\n${pass} pass / ${fail} fail`);
process.exit(fail ? 1 : 0);
