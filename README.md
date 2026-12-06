# Coffee Journey Studio

Coffee Journey Studio 是活動展示與工作坊報名的本機示範。前端是靜態 HTML、CSS、JavaScript；後端是獨立啟動的 Node.js HTTP JSON API。

## 使用方式

需 Node.js 22.18.0 或更新的 22.x 版本，前端與後端分別啟動。後端使用內建 `node:sqlite`，啟動時可能顯示實驗性功能警告。前端必須透過本機 HTTP 網址開啟；不要直接以 `file://` 開啟 `index.html`。啟動網站不需安裝 npm 套件或 API key；執行 Playwright E2E 測試才需要開發依賴。

終端機一，在專案根目錄啟動後端：

```bash
node server/index.mjs
```

可參考根目錄的 `.env.example` 設定 `PORT`、`FRONTEND_ORIGIN`、可選的 `REGISTRATION_DB_PATH`，以及管理員帳密。Node.js 可直接載入範例設定；其中管理功能會保持停用：

```bash
node --env-file=.env.example server/index.mjs
```

範例檔中的資料庫路徑與管理員帳密都是註解佔位值。若要啟用管理頁，先複製範例為本機 `.env`，填入非空的 `ADMIN_USERNAME`、`ADMIN_PASSWORD`；如需指定資料檔，再把 `REGISTRATION_DB_PATH` 改為實際的絕對路徑。以 `node --env-file=.env server/index.mjs` 啟動。`.env` 與實際帳密不得提交 Git；未設定兩項管理員帳密時，報名 POST 仍可使用，管理 API 回 `503`。

預設 API 位址是 `http://localhost:3000`，只監聽 `127.0.0.1`。可用 `PORT` 更換後端連接埠；若更換，需同步修改 `script.js` 與 `admin.js` 頂端的 `API_BASE_URL`。

報名資料預設保存在 `server/data/registrations.sqlite`。首次啟動會自動建立資料夾與 `registrations` 資料表（schema 版本 1）；表內保存 ID、姓名、Email、場次 ID、建立時間與內部排序序號。後續啟動沿用同一資料檔，不會清空既有報名。若需隔離本機資料，可將 `REGISTRATION_DB_PATH` 設為 SQLite 資料檔的絕對路徑，例如：

```bash
REGISTRATION_DB_PATH=/tmp/coffee-registrations.sqlite node server/index.mjs
```

設定值不可為空或相對路徑；資料檔無法開啟或版本不相容時，後端會拒絕啟動，不會重設舊資料。Git 只保留 `server/data/.gitkeep` 作為目錄標記；`server/data/*.sqlite*`（包含 SQLite 附屬檔）已列入 `.gitignore`，資料庫檔案不得提交。

終端機二，在專案根目錄啟動前端：

```bash
node frontend/server.mjs
```

在瀏覽器開啟活動頁 `http://localhost:8000/`，或管理頁 `http://localhost:8000/admin.html`。前端預設只監聽 `127.0.0.1:8000`；可用 `FRONTEND_PORT` 更換連接埠。若更換連接埠或改用其他本機來源（包含 `127.0.0.1`），啟動後端時須將 `FRONTEND_ORIGIN` 設為瀏覽器網址的完全相同來源，例如：

```bash
FRONTEND_ORIGIN=http://127.0.0.1:8000 node server/index.mjs
```

後端預設僅允許 `http://localhost:8000` 的跨來源瀏覽器請求。管理頁與 API 須使用相同 hostname 才能使用 `SameSite=Strict` 登入 cookie；若前端改用 `127.0.0.1`，需同步修改 `admin.js` 的 API hostname。

舊 `GET /api/registrations` 現在回 `405`，不再公開姓名與 Email。登入後的管理頁透過受保護的 `GET /api/admin/registrations` 讀取 `{ registrations: [...] }`，只顯示姓名、Email 與建立時間；資料仍依建立順序來自同一 SQLite 檔。`POST /api/registrations` 的三欄位與 `201` 回應不變。管理員登入狀態最多維持一小時，登出或後端重啟後須重新登入；資料庫記錄不因此清空。後端仍僅供本機使用，不提供公開名單或正式多使用者權限。

停止後端並刪除資料檔會永久移除其中的報名資料，請先確認不再需要；測試使用獨立的暫存資料檔，不會清空預設檔。服務紀錄只顯示啟動資訊與每次成功新增後的報名總筆數，不記錄帳密或報名欄位。

### 本機驗收：寫入、登入查詢與重啟

1. 在本機 `.env` 設定管理員帳密，選一個尚未使用的 SQLite 絕對路徑，啟動後端與前端。若資料檔已有記錄，先記下原有筆數；不要刪除現有資料來取得空清單。
2. 呼叫 `curl -i http://127.0.0.1:3000/api/registrations`，確認舊 GET 回 `405`，且不含報名資料。開啟管理頁，未登入時不應顯示名單。
3. 送出一筆測試報名：

   ```bash
   curl -i -X POST http://127.0.0.1:3000/api/registrations \
     -H 'Content-Type: application/json' \
     -d '{"name":"驗收測試","email":"acceptance@example.invalid","sessionId":"session-01"}'
   ```

   預期 HTTP `201`，JSON 含 `id`、`name`、`email`、`sessionId`、`createdAt`。以本機管理員帳密登入管理頁，確認新增的姓名、Email 與建立時間出現在清單末端。
4. 登出後確認名單不再顯示；重新登入可再次讀取。再按 `Ctrl+C` 停止後端，並以**相同** `REGISTRATION_DB_PATH` 啟動；舊登入狀態應失效，重新登入後原記錄仍存在。若使用預設路徑，兩次啟動都不設定 `REGISTRATION_DB_PATH` 即可。

這組步驟會新增一筆本機測試資料；無刪除 API。若使用專用的測試資料檔，停止服務後可自行處理該檔。

可執行 API 整合檢查：

```bash
node --test server/api.test.mjs
```

可執行 SQLite 資料層檢查：

```bash
node --test server/registration-store.test.mjs
```

可執行管理員認證與路由檢查（不需開啟本機埠）：

```bash
node --test server/admin-auth.test.mjs server/admin-routes.test.mjs
```

可執行前端靜態服務檢查：

```bash
node --test frontend/server.test.mjs
```

### Playwright 瀏覽器測試

在專案根目錄安裝鎖定版本的測試依賴與 Chromium，然後執行：

```bash
npm ci
npx playwright install chromium
npm run test:e2e
```

若要開啟 Chromium 視窗觀看操作，在專案根目錄執行：

```bash
npm run test:e2e -- --headed
```

若要開啟 Playwright 測試介面並手動選擇測項，在專案根目錄執行：

```bash
npm run test:e2e -- --ui
```

介面會列出 `e2e/registration.spec.mjs` 中的測試；在測試名稱旁按執行圖示，可單獨執行該測項，也可選整個檔案或全部測試。`--ui` 會顯示測試步驟、錯誤、網路請求與 Trace。

預設指令以無視窗模式執行；加上 `--headed` 會依序顯示成功報名與管理員查詢、錯誤輸入、未登入存取三個流程，全部完成後自動關閉瀏覽器。測試會自行啟動本機 `localhost:8000` 前端與 `127.0.0.1:3000` 後端；執行前請先停止占用這兩個埠的服務。後端使用獨立的暫存 SQLite 檔和假管理員帳密，不會讀寫預設 `server/data/registrations.sqlite` 或 `.env`。測試結束後會移除暫存資料庫。失敗時的錯誤輸出、Trace 與截圖保留在 `test-results/`，HTML 報告在 `playwright-report/`；兩個目錄均不提交 Git。可用 `npx playwright show-trace <trace.zip 路徑>` 檢視 Trace。

### 本次驗證狀態（2026-12-06）

- `node --check server/index.mjs`、`node --check server/admin-auth.mjs`、`node --check server/admin-routes.mjs`、`node --check admin.js` 與 `node --check frontend/server.mjs` 已通過。
- `node --test server/registration-store.test.mjs server/admin-auth.test.mjs server/admin-routes.test.mjs` 已通過 6/6：涵蓋 SQLite 建表與重開、參數化寫入、管理員登入狀態、登出、過期、未授權查詢與來源限制。
- `node --test server/api.test.mjs` 在目前執行環境因無法監聽 `127.0.0.1`（`EPERM`）僅通過資料檔錯誤的 1/3 項，HTTP 契約與重啟後管理員 GET 未完成驗證；`node --test frontend/server.test.mjs` 同因 `EPERM` 未通過。不能將這些檢查視為已通過。
- `openspec validate add-registration-admin-dashboard --strict` 與 `git diff --check` 已通過。當時 lint、typecheck、E2E 與 CI 尚未設定。
- 新增 Playwright E2E 後，`npm run test:e2e` 已於 2026-12-06 通過 3/3：成功報名與管理員查詢、錯誤輸入、未登入存取。Lint、typecheck 與 CI 仍未設定。

## 目前範圍

- 活動介紹、課程內容、場次 carousel 與搜尋。
- 報名表單會將姓名、Email 與所選場次送至本機 API，成功建立後才顯示確認。
- 後端將報名保存到本地 SQLite；本機單一管理員可登入查看報名，不支援付款、即時預訂、註冊或通知。
- 日期、地點、費用與名額仍需由主辦方補充。

## 專案結構

- `index.html`：頁面結構與內容
- `styles.css`：頁面樣式
- `script.js`：場次展示、搜尋與表單 API 提交
- `admin.html`、`admin.css`、`admin.js`：本機登入與只讀報名管理頁
- `frontend/server.mjs`：只提供活動頁、管理頁與所需圖片的本機靜態服務
- `server/`：Node.js API、報名驗證、管理員登入與本地 SQLite 資料
- `assets/`：圖片與內容素材

圖片素材的公開使用前，請確認其來源與授權條件。
