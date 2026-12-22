# 聖誕交換禮物抽籤

簡單版交換禮物抽籤：掃 QR Code 加入自動編號（好壞禮物同號），
好禮物接龍、壞禮物全場抽、彈幕、投影大螢幕，三畫面即時同步。

## 架構

- **Cloudflare Worker**：serve 前端單頁（無框架、無 build step）與 API
- **Durable Object（GiftRoom）**：單一房間保存整場狀態，伺服器是唯一真相
- **同步**：三畫面（參加者／主持人／投影）自適應輪詢同一份狀態（投影 0.9 秒、主持人 1 秒、參加者 2.5 秒，背景分頁與久無變化自動放慢，
  26 人開 1.5 小時最忙約 6.8 萬次，在免費版每日 10 萬次額度內），不需 WebSocket
- **QR Code**：投影畫面用當前站台 URL（`location.origin`）自動產生，
  不用綁自訂網域，部署後用 workers.dev URL 即可

GitHub Pages 只有靜態託管、沒有後端，做不到多裝置同步，所以用 Cloudflare。

## 從 repo 部署（正規流程）

程式碼以這個 GitHub repo 為準，部署從 repo 出發：

```bash
git clone <這個 repo 的 URL>
cd christmas-gift-draw
npm install
npx wrangler login          # 瀏覽器授權 Cloudflare（或用 CLOUDFLARE_API_TOKEN 環境變數）
npx wrangler secret put HOST_PIN   # 設定主持人密碼（部署時輸入，不要寫進程式碼）
npm run deploy              # 等同 wrangler deploy
```

之後改程式：改完 commit、push 到 repo，再 `npm run deploy` 重新部署即可；
`HOST_PIN` secret 只需設定一次，重新部署不會被覆蓋。

### 選項：Cloudflare Workers Builds 自動部署

也可以在 Cloudflare 後台把 Worker 連接這個 GitHub repo
（Workers & Pages → christmas-gift-draw → Settings → Builds → Connect），
之後 push 到 main 就自動 build 與 deploy，不用手動跑 wrangler。
Build command 留空或 `npm install`，deploy command 用 `npx wrangler deploy`。
注意：`HOST_PIN` 仍要用 `wrangler secret put` 或後台 Settings → Variables and Secrets 設定，
不要寫進 repo。

部署完成會拿到一個 `https://christmas-gift-draw.<你的帳號>.workers.dev` URL，
直接就能用：

- 參加者：開 URL 首頁，掃投影 QR Code 加入
- 主持人：URL 後加 `#host`，輸入上面設定的密碼
- 投影：外接電腦開 URL 後加 `#projection`，QR Code 自動指向本站

> 若沒設定 `HOST_PIN` secret，程式會用預設值 `0000`，正式使用前務必設定自己的密碼。

## 本地開發

```bash
npm install
echo 'HOST_PIN=你本地測試用的密碼' > .dev.vars   # .dev.vars 已在 .gitignore
npm run dev        # http://localhost:8787
npm test           # 三 client 同步與規則實測（需先啟動 dev server）
node test/screenshots.mjs   # 截圖三畫面到 screenshots/
```

## 玩法流程

1. 投影顯示 QR Code，大家掃碼輸入姓名加入，拿到號碼：
   白色貼紙寫號碼，貼在好禮物上；紅色貼紙寫同一個號碼，貼在壞禮物上
2. 主持人後台確認名單（刪重複），按開始抽選後加入鎖定
3. 好禮物接龍：隨機抽第一位 → 自我介紹（名字＋興趣）→ 自己按抽籤揭曉
   → 拆禮物唸送禮人小卡 → 主持人按「小卡唸完了」換送禮人，循環
   （人不在主持人可幫他抽或隨機換一位；不抽到自己、最後一人不落單）
4. 壞禮物：主持人開放全場自己按抽，沒抽的一鍵分配
   （已抽號碼不換、不重複、不抽到自己），倒數 3、2、1 同時拆；
   拆完自動進入「壞禮物拆完了」狀態，投影輪播搞笑梗圖
   （黑人問號、無言小貓、藏狐，每 2.5 秒換張），主持人可再倒數一次
5. 結束：好禮物抽完或壞禮物拆完（任一即可）後，主持人按「結束活動」，
   投影顯示 Merry Christmas＋梗圖輪播，手機顯示梗圖與自己抽到的好／壞禮物號碼回顧
6. 好壞禮物是獨立開關，先做哪個都可以；彈幕手機下方打字，
   右到左飄過投影與手機，可連發
7. 主持人按「重置活動（保留名單）」只清抽籤結果、鎖定、結束、倒數與彈幕，
   參加者名單與編號保留，回到未鎖定可再刪重複加入、重新開始

## 檔案

- `src/worker.js` — Worker 路由 + Durable Object 狀態與規則
- `src/page.js` — 前端單頁（參加者／主持人／投影三畫面）
- `src/memes/` — 梗圖原圖；`src/memes.js` — base64 內嵌版，Worker 以 `/memes/` 長快取 serve
- `wrangler.toml` — Durable Object binding 與 migration
- `test/e2e.mjs` — 三 client 同步與規則實測
- `test/screenshots.mjs` — 三畫面截圖
