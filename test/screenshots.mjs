import { chromium } from "playwright-core";

const BASE = "http://localhost:8787";
const PIN = process.env.HOST_PIN || "testpin1234";
const exe = process.env.CHROME ||
  "/home/hatch/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome";

async function api(path, body, host) {
  const res = await fetch(BASE + path, {
    method: body ? "POST" : "GET",
    headers: {
      "content-type": "application/json",
      ...(host ? { "x-host-pin": PIN } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.json();
}

// 種子資料：5 人加入
await api("/api/host/reset", {}, true);
const names = ["文凱", "Karin", "Adam", "亞璇", "岱瑋"];
for (let i = 0; i < names.length; i++)
  await api("/api/join", { name: names[i], token: "seed" + i });

const browser = await chromium.launch({ executablePath: exe });

// 投影頁（桌機大螢幕，加入階段 QR Code）
const proj = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await proj.goto(BASE + "/#projection");
await proj.waitForTimeout(1800);
await proj.screenshot({ path: "screenshots/projection.png" });

// 參加者手機頁（加入後號碼畫面）
const phone = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true, hasTouch: true,
});
await phone.goto(BASE + "/");
await phone.fill("#joinName", "靜儀");
await phone.click("#joinBtn");
await phone.waitForTimeout(1500);
await phone.screenshot({ path: "screenshots/participant.png" });

// 主持人頁（輸密碼進後台，確認名單）
const host = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true, hasTouch: true,
});
await host.goto(BASE + "/#host");
await host.waitForTimeout(800);
await host.fill("#pinInput", PIN);
await host.click("#pinBtn");
await host.waitForTimeout(1500);
await host.screenshot({ path: "screenshots/host.png" });

// 開始好禮物後投影即時切換
await api("/api/host/start-good", { firstId: 1 }, true);
await proj.waitForTimeout(1500);
await proj.screenshot({ path: "screenshots/projection-started.png" });
await phone.waitForTimeout(1200);
await phone.screenshot({ path: "screenshots/participant-started.png" });

await browser.close();
await api("/api/host/reset", {}, true);
console.log("screenshots done, state reset");
