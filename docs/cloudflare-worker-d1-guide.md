# 從本機前後端部署到 GitHub Pages、Cloudflare Worker 與 D1

這份教學以 Coffee Journey Studio 為例，說明把本機靜態前端、Node.js API 與 SQLite 資料庫搬到線上的操作順序。線上前端由 GitHub Pages 提供，API 由 Cloudflare Worker 提供，資料寫入 D1。

```text
本機：瀏覽器 → Node.js API → SQLite
線上：GitHub Pages → Cloudflare Worker → D1
```

本專案的前端是 `index.html`、`admin.html`、CSS 與 JavaScript；Worker 程式在 `worker/`，資料表 migration 在 `migrations/`，部署設定在 `wrangler.jsonc`。`server/` 的 Node.js API 保留作本機開發，線上請求不會經過它。

## 1. 準備 Cloudflare 帳號與 Wrangler

先到 Cloudflare 網站建立帳號。`wrangler login` 是授權既有帳號，不會幫你建立帳號。在專案安裝 Wrangler 並登入：

```bash
npm install -D wrangler
npx wrangler login
```

本專案已將 Wrangler 列為開發依賴；接手現有專案可用 `npm ci` 安裝。Wrangler 的登入憑證只用於管理及部署 Cloudflare 資源。[Wrangler 指令文件](https://developers.cloudflare.com/workers/wrangler/commands/general/)

## 2. 將本機資料表整理成 migration

先確認本機 SQLite 的表結構與 API 實際使用的欄位，再建立 D1 SQL migration。每次修改資料表都新增 migration，不靠 Worker 啟動時重建資料表。本專案已有：

- `migrations/0001_create_registrations.sql`：建立報名資料表。
- `migrations/0002_create_admin_sessions.sql`：建立管理員登入狀態表。

**Migration 只建立或修改表結構，不會把本機 SQLite 的既有報名紀錄搬到 D1。** 若要保留舊資料，仍需另行處理匯出、轉換與匯入；本專案目前沒有自動匯入流程。[D1 migration 文件](https://developers.cloudflare.com/d1/reference/migrations/)

## 3. 建立遠端 D1 與設定 Binding

選定名稱後建立遠端資料庫。本專案使用 `coffee-workshop`：

```bash
npx wrangler d1 create coffee-workshop
```

這個指令會直接建立雲端 D1。把 Cloudflare 回傳的 `database_id` 填入 `wrangler.jsonc`，名稱與 ID 不要自行猜測。`binding` 則是 Worker 程式使用的變數名稱：

```jsonc
"d1_databases": [
  {
    "binding": "coffee_workshop",
    "database_name": "coffee-workshop",
    "database_id": "<Cloudflare 回傳的 database_id>"
  }
]
```

Worker 之後透過 `env.coffee_workshop` 存取 D1，不需要在程式或本機後端設定 D1 API Token。[D1 Binding 文件](https://developers.cloudflare.com/d1/get-started/)

## 4. 套用遠端資料表

資料庫建立後，明確指定 `--remote` 套用 migration：

```bash
npx wrangler d1 migrations apply coffee-workshop --remote
```

本專案的兩份 migration 會依序建立 `registrations` 與 `admin_sessions`。日後變更 schema 時，新增 migration，再對遠端執行同一指令；不要為了修改表結構而重新建立資料庫。[D1 Wrangler 指令文件](https://developers.cloudflare.com/d1/wrangler-commands/)

## 5. 將本機 API 改成 Worker API

Worker 無法直接使用本機 SQLite 檔，也不能依賴 Node.js 程序的記憶體保存登入狀態。遷移時保留原本的 API 路徑、輸入規則與回應行為，替換執行環境與資料邊界：

| 本機 | 線上 |
| --- | --- |
| `server/index.mjs` 接收 HTTP 請求 | `worker/index.mjs` 接收 Worker 請求 |
| `server/registration-store.mjs` 讀寫 SQLite | `worker/registration-store.mjs` 透過 D1 Binding 讀寫 D1 |
| 管理員 session 在 Node.js 記憶體 | `worker/admin-auth.mjs` 將 session token 雜湊保存在 D1 |

本專案共用 `server/validate-registration.mjs` 的報名驗證規則。Worker 入口只負責路由與協調，資料查詢留在資料邊界，SQL 使用參數綁定。管理員帳密由 Worker secrets 提供。[D1 Worker API 文件](https://developers.cloudflare.com/d1/worker-api/)

## 6. 設定 Worker、前端 Origin 與 secrets

在 `wrangler.jsonc` 設定 Worker 名稱、入口、D1 Binding 和允許呼叫 API 的前端 Origin。本專案的前端網址是 `https://dysonma.github.io/coffee-workshop/`，因此 Origin 是 `https://dysonma.github.io`。Origin 不包含 `/coffee-workshop/` 路徑。

```jsonc
"name": "coffee-workshop-api",
"main": "worker/index.mjs",
"vars": {
  "FRONTEND_ORIGIN": "https://dysonma.github.io"
},
"secrets": {
  "required": ["ADMIN_USERNAME", "ADMIN_PASSWORD"]
}
```

首次部署前準備一份不提交 Git 的 `.env.worker`，只放管理員帳密：

```text
ADMIN_USERNAME=<管理員帳號>
ADMIN_PASSWORD=<管理員密碼>
```

`FRONTEND_ORIGIN` 是公開設定，可放在 `vars`；帳密要用 secrets。`secrets.required` 只列名稱，不含 secret 值。`.env.worker`、`.env` 與 `.dev.vars*` 應由 `.gitignore` 排除。[Worker secrets 文件](https://developers.cloudflare.com/workers/configuration/secrets/)

## 7. 部署 Worker

第一次部署時，同時上傳 Worker 程式與管理員 secrets：

```bash
npx wrangler deploy --secrets-file .env.worker
```

以後只修改程式或 `FRONTEND_ORIGIN` 時，重新部署即可；既有 secrets 會保留：

```bash
npx wrangler deploy
```

本專案 Worker 網址是 `https://coffee-workshop-api.madihsiang.workers.dev`。Worker 執行時透過 D1 Binding 存取資料，不需要 `D1_API_TOKEN`。本機 Node.js API 繼續使用 SQLite，兩份資料不會自動同步。[Worker 部署指令文件](https://developers.cloudflare.com/workers/wrangler/commands/workers/)

## 8. 讓前端呼叫 Worker

將活動頁 `script.js` 和管理頁 `admin.js` 的 API 基底網址改成 Worker 網址。報名表單保留姓名、Email、場次欄位與原本的 API 契約。前端 JavaScript 只放公開的 Worker 網址，不放管理員帳密或 Cloudflare 憑證。

本專案管理頁登入後取得 token，接著用 `Authorization: Bearer <token>` 呼叫管理 API。token 只保存在頁面記憶體，重新整理後需再次登入。Worker 的 CORS 設定需允許前端 Origin，管理 API 也要允許 `Authorization` 請求標頭。

## 9. 發布前端到 GitHub Pages

把前端檔案、`worker/`、`migrations/`、`wrangler.jsonc`、`package.json` 與 lockfile 推上 Git；不要推送 `.env`、`.env.worker`、`.dev.vars*` 或本機 SQLite 檔。前後端可以在同一個 repo，由 GitHub Pages 與 Cloudflare 分別部署。

在 GitHub repo 的 **Settings → Pages → Build and deployment** 選擇發布來源。若使用 **Deploy from a branch**，選擇含網站檔案的分支與資料夾。本專案的 `index.html` 位於 repo 根目錄，因此可選根目錄 `/`。推送到該來源後，網站網址是 `https://dysonma.github.io/coffee-workshop/`。選根目錄也會讓該目錄內的其他檔案成為網站來源；若只想發布前端檔案，可日後改用 GitHub Actions 發布專用的靜態產物。[GitHub Pages 發布來源文件](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

GitHub Pages 專案網址有 `/coffee-workshop/` 路徑，頁面連結與素材路徑應使用適合此路徑的相對網址。例如目前 `admin.html` 的品牌連結是 `href="/"`，發布前應改為 `href="./"`，才能回到專案首頁。若日後改用自訂網域或其他前端來源，先更新 `wrangler.jsonc` 的 `FRONTEND_ORIGIN` 並重新部署 Worker，再發布前端。
