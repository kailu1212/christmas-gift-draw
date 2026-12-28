# 聖誕交換禮物抽籤 Christmas Gift Draw

給現場活動用的即時抽籤網站：大家掃 QR Code 用手機加入、自動編號，
主持人用手機控場、投影大螢幕同步顯示狀態——不用籤筒、不用紙籤，
好禮物接龍與壞禮物全場同時拆，兩種玩法一站完成。

- **狀態**：2026/12/26 活動已結束，線上 demo 已關閉；
  可依下方部署步驟自行架設（主持人頁 `#host` 需密碼，投影頁 `#projection`）
- **技術**：Cloudflare Worker + Durable Object、原生 HTML/CSS/JS（無框架、無 build step）
- **規模**：單一房間、上限 60 人，跑在 Cloudflare 免費額度內

![投影畫面：掃 QR Code 加入，已加入人數即時更新](docs/images/projection-join.svg)

## 問題背景

2026/12/26 一場 26 人的聖誕交換禮物活動，每人帶兩份禮物：

- **好禮物**（約 NT$500，附署名小卡）：接龍玩法——抽禮人先自我介紹，
  自己抽籤、拆禮物、唸送禮人小卡，送禮人就成為下一位抽禮人。
- **壞禮物**（從家裡找用不到但有交換價值的東西，不能花錢買）：
  全場各自抽籤，主持人倒數，大家同時拆。

原本要用籤筒加紙籤，但現場流程有幾個麻煩：好禮物接龍要保證不抽到自己、
最後一人不能只剩自己的禮物；壞禮物要全場同時揭曉、號碼不能重複；
主持人、投影、26 支手機要看到同一個狀態。這個專案就是把籤筒換成網站，
順便加上彈幕和投影氣氛，讓抽籤本身變成活動的一部分。

## 功能

### 參加者（手機）

- 掃投影上的 QR Code，輸入姓名加入，**自動編號**，好／壞禮物同一個號碼：
  白色貼紙寫號碼貼好禮物、紅色貼紙寫同號貼壞禮物（自己寫自己貼）。
- 好禮物輪到自己時，自己按手機抽籤，號碼跳動約 1 秒揭曉；
  小卡唸完前，畫面不會劇透送禮人是誰。
- 壞禮物開放後自己按抽籤拿號碼，等主持人倒數全場同時拆。
- 下方輸入框打**彈幕**，即時飄過投影與所有手機；刻意不做防洗版限制，
  就是要能連發洗版，顯示端排隊分軌避免重疊。
- 活動結束後顯示自己抽到的好／壞禮物號碼回顧。
- 重新整理維持原身分與號碼（localStorage）。

![參加者手機畫面：自己的號碼、好／壞禮物狀態、彈幕輸入](docs/images/participant-phone.svg)

### 主持人（手機後台，`#host`）

- 輸入密碼才進後台（密碼以 Cloudflare secret `HOST_PIN` 設定，不在程式碼裡）。
- 引導式一步一按鈕，第一次操作的人不用看說明就能上手。
- 開始前檢查名單、刪除重複加入；開始抽選即**鎖定加入**，不做遲到加入。
- 好禮物：隨機或手動選第一位；抽禮人不在可**代抽**或**隨機跳過**，
  按「小卡唸完了」放行送禮人接著抽，流程不卡。
- 壞禮物：開放全場抽；有人沒抽可**一鍵分配**補齊；
  **未全員抽完前不能倒數**（按鈕停用並顯示還剩幾人，伺服器端也驗證）。
- 彈幕開關、**撤銷上一步**（按錯可退回）。
- 兩種重置：「重置活動（保留名單）」只清抽籤結果與活動狀態，
  名單與編號保留；「全部清空（名單也清掉）」回到 0 人乾淨狀態。
  注意：「全部清空」不可恢復，名單與抽籤結果清掉就救不回來。

### 投影（電腦大螢幕，`#projection`）

- 聖誕氣氛畫面（飄雪、燈串、聖誕樹）：大 QR Code＋已加入人數即時更新，
  正中間大字顯示現在狀態（誰在自我介紹、誰抽到了、倒數 3・2・1・拆）。
- QR Code 用當前站台 URL（`location.origin`）自動產生，
  從哪個網址開投影就指向哪個網址，換網域不用改程式。
- 彈幕放大由右到左飄過。
- 壞禮物拆完與活動結束畫面有**梗圖輪播**（每 2.5 秒換張，純 CSS 動畫）。

![投影彈幕：全場手機打字、投影即時飄過](docs/images/projection-danmaku.svg)

![壞禮物倒數：主持人按下後投影與全場手機同步準備、3、2、1、拆](docs/images/bad-gift-countdown.svg)

![活動結束：Merry Christmas 加梗圖輪播](docs/images/meme-carousel-ended.svg)

## 架構

```text
參加者手機 ──┐
主持人手機 ──┼─ HTTPS ─ Cloudflare Worker ─ Durable Object (GiftRoom)
投影電腦 ────┘              │                    單一房間、SQLite-backed
                            ├─ serve 前端單頁 (src/page.js)
                            ├─ /api/* 狀態與操作
                            ├─ /api/qr 產生 QR Code
                            └─ /memes/* 梗圖（base64 內嵌、長快取）
```

- **Cloudflare Worker**：serve 前端單頁與 API。前端是單一 HTML 頁面
  （參加者／主持人／投影三種畫面），無框架、無 build step。
- **Durable Object（GiftRoom）**：單一房間保存整場狀態，SQLite-backed storage。
  所有操作都經過它串行處理，**伺服器是唯一真相**，
  三畫面讀同一份狀態即時同步，不需重新整理。
- **同步方式：自適應輪詢**（不用 WebSocket）。
  投影 0.9 秒、主持人 1 秒、參加者 2.5 秒；
  分頁切到背景拉長到 15 秒、久無變化自動放慢，切回前景立即抓最新。
  自己操作直接用 API 回傳的狀態即時更新，不等下一輪輪詢。
- **彈幕增量同步**：輪詢帶 `since` 訊息 id，只回新訊息，
  避免洗版時舊訊息被「最近 60 則」擠掉而漏顯示；
  顯示端排隊分軌（手機同時最多 8 則、投影 12 則），刷新不重播歷史。

## 關鍵設計決策

### 為什麼用 Durable Object，而不是一般資料庫或 KV

這場活動的狀態只有一份、且所有人要看同一份：誰加入了、輪到誰抽、
誰抽到幾號。Durable Object 把「單一房間」做成一個有狀態的物件，
所有請求串行進同一個 instance，不需要自己處理鎖與競態，
也不用架資料庫或 WebSocket server。對一個 26 人、一次性、免費額度的活動，
這是最少 moving parts 的做法。GitHub Pages 只有靜態託管、沒有後端，
做不到多裝置同步，所以選 Cloudflare。

### 分配演算法預先算好，現場不即時抽

開始抽選的那一刻，伺服器就把整場分配算好，之後每個人按「抽籤」
只是揭曉自己那一份：

- **好禮物接龍**：把參加者隨機排成一個環，每人抽下一人的禮物。
  保證不抽到自己、每份禮物只被抽一次、最後一人不會只剩自己的禮物，
  而且接龍順序（送禮人成為下一位）天然成立。
- **壞禮物**：洗牌後環移位的錯排（derangement），
  保證不抽到自己、號碼不重複。
- **一鍵分配**只是揭曉還沒抽的人那一份，已抽的號碼絕對不換。

即時隨機抽看似簡單，但要同時滿足「不抽到自己＋不重複＋最後一人不落單」
就得不斷重抽或回溯；預先算好把規則變成構造保證，現場零意外。

### version 單調遞增，舊畫面不能覆寫新狀態

每次狀態變更 version +1，包含撤銷與重置（還原舊狀態時 version 仍往前走）。
前端只接受比自己新的 version，避免慢的輪詢回應把畫面打回舊狀態——
這個 bug 在測試中真的抓到過（撤銷抽籤後按鈕不回來），
修法就是讓 version 永遠單調遞增。

### 規則在伺服器端把關，不只靠 UI

例如「壞禮物未全員抽完不能倒數」：主持人按鈕會停用並顯示剩餘人數，
但伺服器端也驗證，繞過 UI 也擋得住。主持人操作一律驗證密碼，
送禮人身分在小卡唸完前不下放給參加者端（不是前端藏起來，是 API 不回傳）。

### 免費額度估算

Cloudflare Workers 與 Durable Objects 免費版每天各 100,000 次請求，
超過是報錯停止、不會自動收費。最忙情境估算
（26 人全前景、活動 1.5 小時）：約 68,000 次，剩約 32,000 次；
30 人約 76,700 次。梗圖輪播是純 CSS、圖片長快取，不吃額度。
實務提醒：投影與主持人頁不要太早開著閒置，活動開始前再開即可。

## 測試

全部用 Playwright 開真瀏覽器、多個獨立 context 同時操作三種畫面驗證
（`test/` 目錄），不是只測 API：

| 測試 | 內容 | 結果 |
| --- | --- | --- |
| `test/e2e.mjs` | 本地三 client（參加者／主持人／投影）同步與規則 | 28 pass / 0 fail |
| `test/sim.mjs` | 多角色模擬：8 參加者＋主持人＋投影，真的點 UI 跑完整流程 | 60 pass / 0 fail |
| `test/danmaku.mjs` | 彈幕：刷新不重播歷史、洗版排隊不重疊 | 7 pass / 0 fail |
| `test/end-flow.mjs` | 結束流程：拆完／結束／撤銷／任一環節可結束 | 30 pass / 0 fail |
| `test/meme-carousel.mjs` | 梗圖輪播確實換張、手機與投影同步 | 17 pass / 0 fail |
| `test/stress.mjs` | 30 人壓力測試 | 見下 |
| `test/final-check.mjs` | 全功能最終驗證 | 70 pass / 0 fail |

30 人壓力測試（`test/stress.mjs`，結果摘要如下）：
30 人同時加入 30/30 成功、編號不重複；投影約 2.05 秒同步到全員加入，
樣本手機 0.96／1.96 秒；105 則彈幕送出 105/105 成功，
投影、手機、主持人三畫面皆 105/105 顯示、零遺漏
（增量同步就是在這次測試抓到漏顯示後修的）。

## 實際流量（Cloudflare Analytics）

活動結束後查 Worker `christmas-gift-draw` 的實際請求量
（台北時間，12/28 為截至查詢時）。下圖為 Cloudflare Workers Metrics
後台實際截圖（2026-12-22 至 12-28，Invocations 31.86k、Error rate 0.0%）：

![Cloudflare Workers Metrics 後台截圖：Invocations 31.86k、Error rate 0.0%、Dec 26 活動日高峰](docs/images/cloudflare-metrics.svg)

- 12/22–12/28 總請求 **31,855 次、錯誤 0**；
  開發／測試期（12/22–12/25）約 15,490 次。
- 活動日 12/26 共 **15,932 次**，其中活動時段 16:00–18:00 佔 11,277 次；
  只用了免費額度（每日 100,000 次）的約 16%，
  遠低於事前最忙情境估算的 68,000 次——
  自適應輪詢（久無變化自動放慢、背景拉長間隔）實際省下不少請求。

## 本地開發

```bash
npm install
echo 'HOST_PIN=你本地測試用的密碼' > .dev.vars   # .dev.vars 已在 .gitignore，不要 commit
npm run dev        # http://localhost:8787
npm test           # 三 client 同步與規則實測（需先啟動 dev server）
node test/screenshots.mjs   # 截圖三畫面到 screenshots/（已 gitignore）
```

## 部署

程式碼以這個 GitHub repo 為準，部署從 repo 出發：

```bash
git clone https://github.com/kailu1212/christmas-gift-draw.git
cd christmas-gift-draw
npm install
npx wrangler login                 # 瀏覽器授權 Cloudflare
npx wrangler secret put HOST_PIN   # 先設定主持人密碼（只存 secret，不要寫進程式碼）
npm run deploy                     # 再部署（等同 wrangler deploy）
```

- **先設 `HOST_PIN` secret 再 deploy**：程式沒有預設密碼，
  沒設 secret 時主持人功能會直接停用（fail closed），任何密碼都進不了後台。
  secret 只需設定一次，重新部署不會被覆蓋。
- 這是為單場現場活動設計的一次性工具（彈幕刻意不防洗版、加入不驗證身分），
  不建議長期公開部署；活動結束後建議關閉入口或刪除 Worker。
- 部署後拿到 `https://christmas-gift-draw.<你的帳號>.workers.dev` 即可使用：
  參加者開首頁、主持人加 `#host`、投影加 `#projection`，
  QR Code 自動指向當前網址。
- **自訂網域**：在 `wrangler.toml` 加
  `routes = [{ pattern = "你的網域", custom_domain = true }]`
  （放在 `compatibility_date` 之後），或在 Cloudflare 後台
  Worker → Settings → Domains & Routes 綁定。
  活動當天就是這樣綁自訂網域的；不綁也沒關係，workers.dev 網址就能用。
- 也可以在 Cloudflare 後台把 Worker 連接這個 repo（Workers Builds），
  之後 push 到 main 自動部署；`HOST_PIN` 仍要用 secret 設定，不要寫進 repo。

## 檔案

- `src/worker.js` — Worker 路由 + Durable Object 狀態、規則與分配演算法
- `src/page.js` — 前端單頁（參加者／主持人／投影三畫面、彈幕、輪詢）
- `src/memes.js` — 梗圖 base64 內嵌版，Worker 以 `/memes/` 長快取 serve
- `wrangler.toml` — Durable Object binding、migration 與自訂網域
- `test/` — Playwright 多角色模擬、壓力測試與全功能驗證
- `docs/images/` — 本 README 截圖（壓縮後以 SVG 包裝內嵌圖片，
  讓圖片能直接跟著 repo 走；截圖為測試畫面，名單為壓力測試假名）
