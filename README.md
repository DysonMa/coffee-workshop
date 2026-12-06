# Coffee Journey Studio

Coffee Journey Studio 是活動展示與工作坊報名示範。前端是靜態 HTML、CSS、JavaScript；本機 Node.js API 保存到本機 SQLite，Cloudflare Worker API 保存到遠端測試 D1 `coffee-workshop`。GitHub Pages 已有網站，但目前工作區的前端更新尚未發布。

## Cloudflare Worker API

部署步驟與本機 SQLite 的分工見 [Cloudflare Worker 與 D1 教學](docs/cloudflare-worker-d1-guide.md)。

Worker `coffee-workshop-api` 已部署於 `https://coffee-workshop-api.madihsiang.workers.dev`，透過 `wrangler.jsonc` 的 `coffee_workshop` Binding 讀寫 D1。`migrations/0001_create_registrations.sql` 與 `migrations/0002_create_admin_sessions.sql` 已套用到遠端 D1；後者保存管理員登入狀態，登出時刪除對應 session。

Worker 的 `FRONTEND_ORIGIN` 目前是 `https://dysonma.github.io`，只允許該來源的跨來源瀏覽器請求。管理員帳密已作為 Worker secrets 設定；未來更新請使用 Cloudflare secrets 功能，勿寫入 `wrangler.jsonc` 或提交 Git。管理頁以登入回傳的 token 呼叫 Worker API；token 只保存在頁面記憶體，重新整理後需再次登入。

目前本地前端 `script.js` 與 `admin.js` 已指向 Worker，報名與管理資料都來自遠端 D1。這些前端更新尚未發布到 GitHub Pages；正式開放前應再規劃濫用防護。

## 啟動本機網站

需要 Node.js 22.18.0 或更新的 22.x 版本。前端必須透過本機 HTTP 網址開啟，不能直接使用 `file://`。

1. 啟動本機靜態網站：

   ```bash
   node frontend/server.mjs
   ```

本機 Node.js API 仍可獨立啟動做 SQLite 開發：`node server/index.mjs`。如需自訂本機資料檔或管理員帳密，複製 `.env.example` 為 `.env`，再用 `node --env-file=.env server/index.mjs` 啟動。它與目前前端的 Worker API 沒有連線。

GitHub Pages 網址為 `https://dysonma.github.io/coffee-workshop/`；更新發布後，管理頁網址為 `https://dysonma.github.io/coffee-workshop/admin.html`。目前工作區前端會讀寫遠端 D1。本機仍可用 `http://localhost:8000/` 預覽靜態頁，但 Worker 目前只接受 GitHub Pages 的 Origin，從本機頁面送出報名或登入會被拒絕。若更換前端來源，須同步更新 Worker 的 `FRONTEND_ORIGIN` 並重新部署。

未設定管理員帳密時，報名仍可寫入本機 SQLite，管理 API 回 `503`。本機資料庫路徑無法開啟或格式不相容時，API 會拒絕啟動，不會清空舊資料。

## 遠端 D1 與 API

`wrangler.jsonc` 記錄遠端測試資料庫 `coffee-workshop` 的 ID 和 Worker Binding 名稱 `coffee_workshop`。只有 Worker 使用 D1；本機 Node.js API 使用 SQLite。現有本機 `server/data/registrations.sqlite` 的紀錄沒有匯入 D1；後續 D1 資料表變更應新增 migration。

`POST /api/registrations` 接受姓名、Email 和 `sessionId`，寫入成功才回 `201`。公開的 `GET /api/registrations` 回 `405`。管理員登入後，`GET /api/admin/registrations` 依建立順序讀取對應後端的報名資料。本機 API 的管理員 session 存在記憶體中；Worker 的管理員 session 存在 D1，兩者最長維持一小時。

手動驗收時，可先送出一筆報名，記下回應的 `id`：

```bash
curl -i -X POST https://coffee-workshop-api.madihsiang.workers.dev/api/registrations \
  -H 'Content-Type: application/json' \
  -d '{"name":"驗收測試","email":"acceptance@example.invalid","sessionId":"session-01"}'
```

再用 Wrangler **唯讀查詢遠端**，核對最近一筆的 `id`：

```bash
npx wrangler d1 execute coffee-workshop --remote --command 'SELECT id, session_id, created_at FROM registrations ORDER BY sequence DESC LIMIT 1'
```

這會在遠端 D1 留下一筆測試資料，目前沒有刪除 API。管理員頁查到的是遠端 D1 資料。不要把報名姓名或 Email 貼到公開紀錄中。

## 測試與專案結構

本機 Node.js API 測試使用 SQLite。Playwright 測試會攔截前端發往 Worker 的請求，並使用獨立的本機 SQLite 測試 API；不會寫入遠端 D1 或預設本機資料檔。

```bash
node --test server/registration-store.test.mjs server/admin-auth.test.mjs server/admin-routes.test.mjs
node --test server/api.test.mjs frontend/server.test.mjs
npm ci
npx playwright install chromium
npm run test:e2e
```

- `index.html`、`styles.css`、`script.js`：活動頁與報名表單。
- `admin.html`、`admin.css`、`admin.js`：Worker 管理員登入與報名清單。
- `frontend/server.mjs`：本機靜態檔案服務。
- `server/index.mjs`、`server/registration-store.mjs`：本機 API 與 SQLite 資料邊界。
- `worker/`：Cloudflare Worker API 與 D1 Binding 資料邊界。
- `assets/`：圖片與內容素材。圖片公開使用前，請確認來源及授權條件。
