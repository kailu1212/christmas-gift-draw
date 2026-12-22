// 彈幕爆版修復驗證：歷史不重播、新彈幕正常、洗版排隊分軌不擋內容
import { chromium } from "playwright-core";

const BASE = process.env.BASE || "http://localhost:8787";
const PIN = process.env.HOST_PIN || "testpin1234";
const exe = process.env.CHROME ||
  "/home/hatch/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome";
let pass = 0, fail = 0;
const ok = (c, label) => { console.log((c ? "PASS " : "FAIL ") + label); c ? pass++ : fail++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const post = (path, body, host) => fetch(BASE + path, {
  method: "POST",
  headers: { "content-type": "application/json", ...(host ? { "x-host-pin": PIN } : {}) },
  body: JSON.stringify(body || {}),
});

await post("/api/host/reset", {}, true);
await post("/api/join", { name: "文凱", token: "tok-a" });
await post("/api/join", { name: "阿文", token: "tok-b" });
// 灌 50 則歷史彈幕（模擬洗版後刷新）
for (let i = 1; i <= 50; i++)
  await post("/api/message", { token: "tok-a", text: "🎉歷史彈幕" + i });

const browser = await chromium.launch({ executablePath: exe });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
await page.addInitScript(() => localStorage.setItem("giftToken", "tok-b"));
await page.goto(BASE + "/");
await sleep(3500); // 等至少一輪輪詢
let count = await page.locator(".danmaku").count();
ok(count === 0, `刷新後歷史彈幕不重播（畫面上 ${count} 則，預期 0）`);
await page.screenshot({ path: "screenshots/dm-01-refresh-no-replay.png" });

// 新送一則，應正常飄出
await post("/api/message", { token: "tok-a", text: "新彈幕來了🎄" });
await sleep(3200);
count = await page.locator(".danmaku").count();
const txt = count ? await page.locator(".danmaku").first().innerText() : "";
ok(count >= 1 && txt.includes("新彈幕來了"), `新彈幕正常飄出（${count} 則：${txt}）`);
await page.screenshot({ path: "screenshots/dm-02-new-danmaku.png" });

// 連續洗版 30 則：同時在畫面 <=12、分軌不重疊、內容可讀
for (let i = 1; i <= 30; i++)
  await post("/api/message", { token: "tok-a", text: "洗版" + i + " 🎉🎉🎉" });
await sleep(3200);
const boxes = await page.evaluate(() =>
  [...document.querySelectorAll(".danmaku")].map((el) => {
    const r = el.getBoundingClientRect();
    return { top: Math.round(r.top), left: r.left, right: r.right, text: el.textContent };
  }));
ok(boxes.length <= 12, `洗版後同時在畫面 ${boxes.length} 則（上限 12）`);
let overlap = false;
for (let i = 0; i < boxes.length; i++)
  for (let j = i + 1; j < boxes.length; j++)
    if (Math.abs(boxes[i].top - boxes[j].top) < 10 &&
        boxes[i].left < boxes[j].right && boxes[j].left < boxes[i].right) overlap = true;
ok(!overlap, "同軌道彈幕不重疊");
const bodyText = await page.locator("body").innerText();
ok(bodyText.includes("阿文"), "抽籤內容仍可讀（阿文號碼畫面在）");
await page.screenshot({ path: "screenshots/dm-03-spam-queued.png" });

// 投影畫面同樣不重播歷史
const projCtx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
const proj = await projCtx.newPage();
await proj.goto(BASE + "/#projection");
await sleep(2500);
count = await proj.locator(".danmaku").count();
ok(count === 0, `投影刷新不重播歷史彈幕（${count} 則）`);
await post("/api/message", { token: "tok-a", text: "投影新彈幕🦌" });
await sleep(1800);
count = await proj.locator(".danmaku").count();
ok(count >= 1, `投影新彈幕正常飄出（${count} 則）`);
await proj.screenshot({ path: "screenshots/dm-04-projection.png" });

await browser.close();
console.log(`\n${pass} pass / ${fail} fail`);
process.exit(fail ? 1 : 0);
