import QRCode from "qrcode";
import { PAGE_HTML } from "./page.js";
import { MEMES } from "./memes.js";

// 聖誕交換禮物抽籤 — Cloudflare Worker + Durable Object
// 單一房間（DO）保存整場狀態，伺服器是唯一真相；
// 參加者 / 主持人 / 投影三畫面以自適應輪詢（投影 0.9 秒、主持人 1 秒、參加者 2.5 秒，背景與閒置自動放慢）同一份狀態同步。

const CAPACITY = 60;

function freshState() {
  return {
    version: 0,
    locked: false, // 主持人開始任一環節後鎖定加入
    nextNumber: 1,
    nextId: 1,
    nextMsgId: 1,
    participants: [], // {id, name, number, token}
    ended: false, // 主持人按「結束活動」後為 true，投影/手機顯示結束畫面
    danmakuEnabled: true,
    messages: [], // {id, name, text, ts}
    good: {
      open: false,
      stage: "idle", // idle | intro | ready | drawn | done
      currentDrawerId: null,
      assignment: null, // {drawerId: giverId} 預先算好的接龍分配
      drawn: {}, // {drawerId: {giftNumber, giverId, confirmed}}
      lastDrawerId: null,
    },
    bad: {
      open: false,
      assignment: null, // {participantId: giftNumber}
      drawn: {}, // {participantId: giftNumber}
      countdownStart: null, // server timestamp ms
    },
    snapshots: [], // 撤銷用（不含 snapshots 本身）
  };
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 好禮物接龍分配：隨機排一個環，每人抽下一人的禮物，
// 保證不抽到自己、每份禮物只被抽一次、最後一人不落單。
function makeChainAssignment(participants) {
  const order = shuffle(participants.map((p) => p.id));
  const assignment = {};
  order.forEach((id, i) => {
    assignment[id] = order[(i + 1) % order.length];
  });
  return assignment;
}

// 壞禮物拆完：倒數開始後 2.5 秒準備已含在 countdownStart 之前，
// 之後 3、2、1 各 1 秒、「拆！」顯示 3 秒，超過即進入完成狀態。
// 用時間推導，不需要伺服器計時器；主持人「再倒數一次」會更新
// countdownStart，狀態自動回到倒數中。
function badDone(s) {
  return !!(s.bad.countdownStart &&
    Date.now() > s.bad.countdownStart + 6000);
}

// 壞禮物分配：錯排（derangement），不抽到自己、不重複。
function makeBadAssignment(participants) {
  const ids = participants.map((p) => p.id);
  let order = shuffle(ids);
  // 用環移位保證錯排：洗牌後每人拿下一人的號碼
  const byId = Object.fromEntries(participants.map((p) => [p.id, p]));
  const assignment = {};
  order.forEach((id, i) => {
    assignment[id] = byId[order[(i + 1) % order.length]].number;
  });
  return assignment;
}

export class GiftRoom {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.state = null;
  }

  async load() {
    if (!this.state) {
      this.state = (await this.ctx.storage.get("state")) || freshState();
    }
    return this.state;
  }

  async save() {
    this.state.version += 1;
    await this.ctx.storage.put("state", this.state);
  }

  snapshot() {
    const { snapshots, ...rest } = this.state;
    snapshots.push(JSON.parse(JSON.stringify(rest)));
    if (snapshots.length > 20) snapshots.shift();
  }

  hostPin() {
    // Fail closed：沒設 HOST_PIN secret 就沒有主持人密碼，
    // 絕不提供預設值，避免部署者忘記設定時任何人都能進後台。
    return this.env.HOST_PIN || null;
  }

  isHost(req) {
    const pin = this.hostPin();
    return !!pin && req.headers.get("x-host-pin") === pin;
  }

  publicState(myToken, asHost, sinceMsgId = null) {
    const s = this.state;
    const me = myToken
      ? s.participants.find((p) => p.token === myToken) || null
      : null;
    const nameOf = (id) =>
      s.participants.find((p) => p.id === id)?.name ?? null;
    const numberOf = (id) =>
      s.participants.find((p) => p.id === id)?.number ?? null;

    const goodDrawnCount = Object.keys(s.good.drawn).length;
    const badDrawnCount = Object.keys(s.bad.drawn).length;

    // 好禮物目前這抽：小卡唸完（confirmed）前不公開送禮人
    let goodCurrent = null;
    if (s.good.currentDrawerId != null) {
      const d = s.good.drawn[s.good.currentDrawerId];
      goodCurrent = {
        drawerId: s.good.currentDrawerId,
        drawerName: nameOf(s.good.currentDrawerId),
        drawerNumber: numberOf(s.good.currentDrawerId),
        giftNumber: d ? d.giftNumber : null,
        giverName: d && (d.confirmed || asHost) ? nameOf(d.giverId) : null,
        giverId: asHost && d ? d.giverId : null,
      };
    }

    return {
      version: s.version,
      serverNow: Date.now(),
      locked: s.locked,
      ended: !!s.ended,
      capacity: CAPACITY,
      participants: s.participants.map((p) => ({
        id: p.id,
        name: p.name,
        number: p.number,
      })),
      me: me ? { id: me.id, name: me.name, number: me.number } : null,
      myGood: me && s.good.drawn[me.id]
        ? { giftNumber: s.good.drawn[me.id].giftNumber }
        : null,
      myBad: me && s.bad.drawn[me.id] != null
        ? { giftNumber: s.bad.drawn[me.id] }
        : null,
      danmakuEnabled: s.danmakuEnabled,
      latestMsgId: s.nextMsgId - 1,
      // 輪詢帶 since 時只回增量，避免 30 人同時洗版時舊彈幕被最近 60 則擠掉；
      // 未帶 since（加入/抽籤等回傳）維持回最近 60 則歷史。
      messages: sinceMsgId == null
        ? s.messages.slice(-60)
        : s.messages.filter((m) => m.id > sinceMsgId).slice(-300),
      good: {
        open: s.good.open,
        stage: s.good.stage,
        current: goodCurrent,
        drawnCount: goodDrawnCount,
        total: s.participants.length,
        drawnIds: Object.keys(s.good.drawn).map(Number),
      },
      bad: {
        open: s.bad.open,
        done: badDone(s),
        drawnCount: badDrawnCount,
        total: s.participants.length,
        drawnIds: Object.keys(s.bad.drawn).map(Number),
        countdownStart: s.bad.countdownStart,
        // 主持人看得到每人分配結果，方便喊人拿禮物
        results: asHost
          ? Object.entries(s.bad.drawn).map(([pid, giftNumber]) => ({
              id: Number(pid),
              name: nameOf(Number(pid)),
              giftNumber,
            }))
          : null,
      },
    };
  }

  json(data, status = 200) {
    return new Response(JSON.stringify(data), {
      status,
      headers: { "content-type": "application/json; charset=utf-8" },
    });
  }

  async fetch(req) {
    const s = await this.load();
    const url = new URL(req.url);
    const path = url.pathname;
    const body = req.method === "POST"
      ? await req.json().catch(() => ({}))
      : {};
    const asHost = this.isHost(req);
    const myToken = body.token || url.searchParams.get("token") || null;

    const needHost = () => {
      if (!this.hostPin())
        return this.json(
          { error: "尚未設定 HOST_PIN secret，主持人功能停用" }, 503);
      return asHost ? null : this.json({ error: "需要主持人密碼" }, 401);
    };

    try {
      // ---- 讀狀態（輪詢）----
      if (path === "/api/state") {
        const sinceRaw = url.searchParams.get("since");
        const sinceMsgId = sinceRaw == null ? null : Number(sinceRaw);
        return this.json(this.publicState(
          myToken,
          asHost,
          Number.isFinite(sinceMsgId) ? sinceMsgId : null,
        ));
      }

      // ---- 加入 ----
      if (path === "/api/join") {
        const name = String(body.name || "").trim().slice(0, 20);
        const token = String(body.token || "");
        if (!name || !token) return this.json({ error: "請輸入姓名" }, 400);
        const existing = s.participants.find((p) => p.token === token);
        if (existing) {
          return this.json(this.publicState(token, false));
        }
        if (s.locked) return this.json({ error: "遊戲已開始，不能再加入" }, 403);
        if (s.participants.length >= CAPACITY)
          return this.json({ error: "人數已滿" }, 403);
        s.participants.push({
          id: s.nextId++,
          name,
          number: s.nextNumber++,
          token,
        });
        await this.save();
        return this.json(this.publicState(token, false));
      }

      // ---- 彈幕 ----
      if (path === "/api/message") {
        if (!s.danmakuEnabled) return this.json({ error: "彈幕已關閉" }, 403);
        const text = String(body.text || "").trim().slice(0, 40);
        if (!text) return this.json({ error: "空白訊息" }, 400);
        const me = s.participants.find((p) => p.token === body.token);
        s.messages.push({
          id: s.nextMsgId++,
          name: me ? me.name : "訪客",
          text,
          ts: Date.now(),
        });
        if (s.messages.length > 300) s.messages = s.messages.slice(-300);
        await this.save();
        return this.json({ ok: true });
      }

      // ---- 自己抽籤 ----
      if (path === "/api/draw") {
        const me = s.participants.find((p) => p.token === body.token);
        if (!me) return this.json({ error: "尚未加入" }, 403);
        if (s.ended) return this.json({ error: "活動已結束" }, 403);
        if (body.kind === "good") {
          if (!s.good.open || s.good.stage !== "ready" ||
              s.good.currentDrawerId !== me.id)
            return this.json({ error: "還沒輪到你" }, 403);
          this.snapshot();
          this.doGoodDraw(me.id);
        } else if (body.kind === "bad") {
          if (!s.bad.open) return this.json({ error: "壞禮物還沒開放" }, 403);
          if (s.bad.drawn[me.id] != null)
            return this.json({ error: "已經抽過了" }, 403);
          this.snapshot();
          s.bad.drawn[me.id] = s.bad.assignment[me.id];
        } else {
          return this.json({ error: "kind 錯誤" }, 400);
        }
        await this.save();
        return this.json(this.publicState(body.token, false));
      }

      // ---- 主持人 ----
      if (path.startsWith("/api/host/")) {
        const denied = needHost();
        if (denied) return denied;
        const action = path.slice("/api/host/".length);

        switch (action) {
          case "login":
            return this.json({ ok: true });

          case "remove": {
            if (s.locked)
              return this.json({ error: "遊戲已開始，不能移除" }, 403);
            this.snapshot();
            s.participants = s.participants.filter(
              (p) => p.id !== body.id
            );
            break;
          }

          case "start-good": {
            if (s.ended)
              return this.json({ error: "活動已結束，請先重置或撤銷" }, 403);
            if (s.participants.length < 2)
              return this.json({ error: "至少 2 人才能開始" }, 400);
            this.snapshot();
            s.locked = true;
            if (!s.good.assignment)
              s.good.assignment = makeChainAssignment(s.participants);
            s.good.open = true;
            if (s.good.stage === "idle") {
              const firstId = body.firstId ??
                s.participants[
                  Math.floor(Math.random() * s.participants.length)
                ].id;
              s.good.currentDrawerId = firstId;
              s.good.stage = "intro";
            }
            break;
          }

          case "random-first": {
            // 只回傳隨機結果，不改變狀態（主持人確認後再 start-good）
            const undrawn = s.participants.filter(
              (p) => !s.good.drawn[p.id]
            );
            const pool = undrawn.length ? undrawn : s.participants;
            const pick = pool[Math.floor(Math.random() * pool.length)];
            return this.json({ id: pick.id, name: pick.name, number: pick.number });
          }

          case "release": {
            // 介紹完了，開放目前抽禮人抽
            if (s.good.stage !== "intro")
              return this.json({ error: "目前不是自我介紹階段" }, 400);
            this.snapshot();
            s.good.stage = "ready";
            break;
          }

          case "proxy-draw": {
            // 主持人幫目前抽禮人代抽
            if (!s.good.open || s.good.currentDrawerId == null ||
                s.good.drawn[s.good.currentDrawerId])
              return this.json({ error: "目前沒有可代抽的人" }, 400);
            this.snapshot();
            this.doGoodDraw(s.good.currentDrawerId);
            break;
          }

          case "confirm-card": {
            // 小卡唸完了，換送禮人自我介紹（送禮人已抽過則隨機抽下一位）
            if (s.good.stage !== "drawn")
              return this.json({ error: "目前不是唸小卡階段" }, 400);
            this.snapshot();
            const d = s.good.drawn[s.good.currentDrawerId];
            d.confirmed = true;
            const undrawn = s.participants.filter(
              (p) => !s.good.drawn[p.id]
            );
            if (undrawn.length === 0) {
              s.good.stage = "done";
              s.good.currentDrawerId = null;
            } else if (!s.good.drawn[d.giverId]) {
              s.good.currentDrawerId = d.giverId;
              s.good.stage = "intro";
            } else {
              s.good.currentDrawerId =
                undrawn[Math.floor(Math.random() * undrawn.length)].id;
              s.good.stage = "intro";
            }
            break;
          }

          case "skip-to-random": {
            // 目前抽禮人不在，隨機換一位還沒抽的人
            const undrawn = s.participants.filter(
              (p) => !s.good.drawn[p.id] && p.id !== s.good.currentDrawerId
            );
            if (!undrawn.length)
              return this.json({ error: "沒有其他還沒抽的人" }, 400);
            this.snapshot();
            s.good.currentDrawerId =
              undrawn[Math.floor(Math.random() * undrawn.length)].id;
            s.good.stage = "intro";
            break;
          }

          case "close-good":
            this.snapshot();
            s.good.open = false;
            break;

          case "start-bad": {
            if (s.ended)
              return this.json({ error: "活動已結束，請先重置或撤銷" }, 403);
            if (s.participants.length < 2)
              return this.json({ error: "至少 2 人才能開始" }, 400);
            this.snapshot();
            s.locked = true;
            if (!s.bad.assignment)
              s.bad.assignment = makeBadAssignment(s.participants);
            s.bad.open = true;
            break;
          }

          case "close-bad":
            this.snapshot();
            s.bad.open = false;
            break;

          case "assign-remaining": {
            if (!s.bad.assignment)
              return this.json({ error: "壞禮物還沒開始" }, 400);
            this.snapshot();
            for (const p of s.participants) {
              if (s.bad.drawn[p.id] == null)
                s.bad.drawn[p.id] = s.bad.assignment[p.id];
            }
            break;
          }

          case "countdown": {
            if (s.ended)
              return this.json({ error: "活動已結束" }, 403);
            if (!s.bad.assignment)
              return this.json({ error: "壞禮物還沒開始" }, 400);
            const badRemaining = s.participants.filter(
              (p) => s.bad.drawn[p.id] == null).length;
            if (badRemaining > 0)
              return this.json(
                { error: "還有 " + badRemaining +
                  " 人沒抽壞禮物，先等大家抽完或一鍵分配" }, 400);
            this.snapshot();
            // 預留 2.5 秒讓投影與所有手機輪詢到新狀態，再同步 3、2、1
            // 拆完後自動進入完成狀態（badDone 以時間推導），
            // 主持人可「再倒數一次」重跑這裡。
            s.bad.open = true;
            s.bad.countdownStart = Date.now() + 2500;
            break;
          }

          case "end-activity": {
            // 任一環節完成即可結束，不綁順序：
            // 好禮物抽完，或壞禮物倒數拆完。
            if (s.good.stage !== "done" && !badDone(s))
              return this.json(
                { error: "好禮物抽完或壞禮物拆完後才能結束活動" }, 400);
            this.snapshot();
            s.ended = true;
            s.good.open = false;
            s.bad.open = false;
            break;
          }

          case "danmaku":
            this.snapshot();
            s.danmakuEnabled = !!body.enabled;
            break;

          case "undo": {
            const prev = s.snapshots.pop();
            if (!prev) return this.json({ error: "沒有可撤銷的步驟" }, 400);
            const snapshots = s.snapshots;
            // version 必須單調遞增，否則還原舊版號後 save 會跟撤銷前同號，
            // 參加者輪詢判定沒變化就不重繪（撤銷抽籤後按鈕不回來）
            this.state = { ...prev, snapshots, version: s.version };
            break;
          }

          case "reset": {
            // 只清活動狀態，保留名單、編號與裝置身分；
            // 回到未鎖定，主持人可再刪重複加入後重新開始。
            const participants = s.participants;
            this.state = {
              ...freshState(),
              version: s.version,
              participants,
              nextId: Math.max(
                s.nextId || 1,
                ...participants.map((p) => p.id + 1),
              ),
              nextNumber: Math.max(
                s.nextNumber || 1,
                ...participants.map((p) => p.number + 1),
              ),
              // 彈幕內容清掉，但 id 保持單調遞增，避免舊手機增量同步錯亂
              nextMsgId: s.nextMsgId || 1,
            };
            break;
          }

          case "reset-all": {
            // 全部清空：名單、編號、活動狀態、彈幕都清掉，回到 0 人乾淨狀態。
            // version 與 nextMsgId 保持單調遞增，避免舊手機輪詢判定沒變化。
            this.state = {
              ...freshState(),
              version: s.version,
              nextMsgId: s.nextMsgId || 1,
            };
            break;
          }

          default:
            return this.json({ error: "未知操作" }, 404);
        }
        await this.save();
        return this.json(this.publicState(null, true));
      }

      return this.json({ error: "not found" }, 404);
    } catch (e) {
      return this.json({ error: String(e && e.message || e) }, 500);
    }
  }

  doGoodDraw(drawerId) {
    const s = this.state;
    const giverId = s.good.assignment[drawerId];
    const giver = s.participants.find((p) => p.id === giverId);
    s.good.drawn[drawerId] = {
      giftNumber: giver.number,
      giverId,
      confirmed: false,
    };
    s.good.lastDrawerId = drawerId;
    s.good.stage = "drawn";
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);

    if (url.pathname === "/api/qr") {
      const text = url.searchParams.get("text") || url.origin + "/";
      const svg = await QRCode.toString(text, {
        type: "svg",
        margin: 1,
        width: 480,
      });
      return new Response(svg, {
        headers: {
          "content-type": "image/svg+xml",
          "cache-control": "public, max-age=3600",
        },
      });
    }

    if (url.pathname.startsWith("/memes/")) {
      // 梗圖輪播：base64 內嵌、長快取，每台裝置只抓一次，不吃輪詢額度
      const name = url.pathname.slice("/memes/".length);
      const b64 = MEMES[name];
      if (!b64) return new Response("not found", { status: 404 });
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      return new Response(bytes, {
        headers: {
          "content-type": "image/jpeg",
          "cache-control": "public, max-age=31536000, immutable",
        },
      });
    }

    if (url.pathname.startsWith("/api/")) {
      const id = env.GIFT_ROOM.idFromName("main-room");
      const stub = env.GIFT_ROOM.get(id);
      return stub.fetch(req);
    }

    return new Response(PAGE_HTML, {
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  },
};
