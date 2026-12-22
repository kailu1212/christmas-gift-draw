// 三個獨立 client 同時操作實測：參加者 / 主持人 / 投影（投影與參加者讀同一份狀態）
const BASE = process.env.BASE || "http://localhost:8787";
const PIN = process.env.HOST_PIN || "testpin1234";
let pass = 0, fail = 0;
const ok = (cond, label) => {
  console.log((cond ? "PASS " : "FAIL ") + label);
  cond ? pass++ : fail++;
};
async function api(path, body, host) {
  const res = await fetch(BASE + path, {
    method: body ? "POST" : "GET",
    headers: {
      "content-type": "application/json",
      ...(host ? { "x-host-pin": PIN } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 重置
await api("/api/host/reset", {}, true);

// 6 位參加者加入（各自獨立 token）
const people = [];
for (let i = 1; i <= 6; i++) {
  const token = "tok" + i + Math.random().toString(36).slice(2);
  const r = await api("/api/join", { name: "參加者" + i, token });
  people.push({ token, ...r.data.me });
}
ok(people.map((p) => p.number).join() === "1,2,3,4,5,6", "加入自動編號 1-6");

// 同裝置重新整理維持身分
const again = await api("/api/join", { name: "參加者1", token: people[0].token });
ok(again.data.me.number === 1 && again.data.participants.length === 6,
  "同裝置重進維持原號碼、不新增");

// 三畫面同步：主持人與投影看到同一份名單
const hostView = (await api("/api/state", null, true)).data;
const projView = (await api("/api/state")).data;
ok(hostView.participants.length === 6 && projView.participants.length === 6 &&
   hostView.version === projView.version, "主持人/投影名單同步");

// 錯誤密碼不能進後台
const badPin = await fetch(BASE + "/api/host/login", {
  method: "POST",
  headers: { "content-type": "application/json", "x-host-pin": "wrong" },
  body: "{}",
});
ok(badPin.status === 401, "錯誤密碼被擋");

// 主持人隨機抽第一位並開始好禮物
const pick = (await api("/api/host/random-first", {}, true)).data;
await api("/api/host/start-good", { firstId: pick.id }, true);
let s = (await api("/api/state")).data;
ok(s.locked === true && s.good.current.drawerId === pick.id &&
   s.good.stage === "intro", "開始好禮物：鎖定加入＋第一位自我介紹");

// 鎖定後不能加入
const late = await api("/api/join", { name: "遲到者", token: "late1" });
ok(late.status === 403, "開始後加入被拒");

// 好禮物接龍跑完整場：第 2 位用代抽，其餘自己抽
const goodResults = {};
let proxyUsed = false;
for (let step = 0; step < 6; step++) {
  s = (await api("/api/state")).data;
  const drawerId = s.good.current.drawerId;
  const drawer = people.find((p) => p.id === drawerId);
  await api("/api/host/release", {}, true);
  if (step === 1) {
    await api("/api/host/proxy-draw", {}, true);
    proxyUsed = true;
  } else {
    const r = await api("/api/draw", { token: drawer.token, kind: "good" });
    ok(r.status === 200, `好禮物第 ${step + 1} 位自己抽成功`);
  }
  s = (await api("/api/state")).data;
  ok(s.good.stage === "drawn" && s.good.current.giverName === null,
    "唸小卡前不劇透送禮人");
  goodResults[drawerId] = s.good.current.giftNumber;
  await api("/api/host/confirm-card", {}, true);
}
s = (await api("/api/state")).data;
ok(s.good.stage === "done" && proxyUsed, "好禮物接龍完成（含代抽）");
ok(Object.values(goodResults).sort().join() === "1,2,3,4,5,6",
  "好禮物號碼不重複全發完");
ok(people.every((p) => goodResults[p.id] !== p.number), "好禮物沒人抽到自己");

// 壞禮物：2 人自己抽，其餘一鍵分配
await api("/api/host/start-bad", {}, true);
const badBefore = {};
for (const p of people.slice(0, 2)) {
  const r = await api("/api/draw", { token: p.token, kind: "bad" });
  badBefore[p.id] = r.data.myBad.giftNumber;
}
await api("/api/host/assign-remaining", {}, true);
s = (await api("/api/state", null, true)).data;
ok(s.bad.drawnCount === 6, "壞禮物一鍵分配補齊全員");
const badMap = Object.fromEntries(s.bad.results.map((r) => [r.id, r.giftNumber]));
ok(people.slice(0, 2).every((p) => badMap[p.id] === badBefore[p.id]),
  "已抽的人號碼不換");
ok(Object.values(badMap).sort().join() === "1,2,3,4,5,6", "壞禮物號碼不重複");
ok(people.every((p) => badMap[p.id] !== p.number), "壞禮物沒人抽到自己");

// 倒數同步
await api("/api/host/countdown", {}, true);
const [v1, v2] = await Promise.all([api("/api/state"), api("/api/state")]);
ok(v1.data.bad.countdownStart === v2.data.bad.countdownStart &&
   v1.data.bad.countdownStart !== null, "倒數三畫面同步");

// 彈幕
await api("/api/message", { token: people[0].token, text: "聖誕快樂" });
s = (await api("/api/state")).data;
ok(s.messages.some((m) => m.text === "聖誕快樂"), "彈幕送出並同步");

// 同步速度：操作後另一 client 立刻讀到
const t0 = Date.now();
await api("/api/host/danmaku", { enabled: false }, true);
const seen = (await api("/api/state")).data;
ok(seen.danmakuEnabled === false && Date.now() - t0 < 1000,
  "操作後 1 秒內其他畫面讀到新狀態");
await api("/api/host/danmaku", { enabled: true }, true);

// 撤銷與重置
await api("/api/host/undo", {}, true);
await api("/api/host/reset", {}, true);
s = (await api("/api/state")).data;
ok(s.participants.length === 6 && s.locked === false && s.messages.length === 0 && s.good.stage === "idle" && s.bad.drawnCount === 0, "重置活動保留名單、清抽籤與彈幕");

console.log(`\n結果：${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
