# Coffee Journey Studio

Coffee Journey Studio 是活動展示與工作坊報名的本機示範。前端是靜態 HTML、CSS、JavaScript；後端是獨立啟動的 Node.js HTTP JSON API。

## 使用方式

需 Node.js 22.18.0 或更新的 22.x 版本，前端與後端分別啟動。後端使用內建 `node:sqlite`，啟動時可能顯示實驗性功能警告。前端必須透過本機 HTTP 網址開啟；不要直接以 `file://` 開啟 `index.html`。此專案不需 Python、npm 套件或 API key。

終端機一，在專案根目錄啟動後端：

```bash
node server/index.mjs
```

可參考根目錄的 `.env.example` 設定 `PORT`、`FRONTEND_ORIGIN` 與可選的 `REGISTRATION_DB_PATH`。Node.js 可直接載入範例設定：

```bash
node --env-file=.env.example server/index.mjs
```

範例檔中的資料庫路徑是註解佔位值。若要指定資料檔，先複製範例為本機 `.env`，把 `REGISTRATION_DB_PATH` 改為實際的絕對路徑，再以 `node --env-file=.env server/index.mjs` 啟動；`.env` 不會提交 Git。

預設 API 位址是 `http://localhost:3000`，只監聽 `127.0.0.1`。可用 `PORT` 更換後端連接埠；若更換，需同步修改 `script.js` 頂端的 `API_BASE_URL`。

報名資料預設保存在 `server/data/registrations.sqlite`。首次啟動會自動建立資料夾與 `registrations` 資料表（schema 版本 1）；表內保存 ID、姓名、Email、場次 ID、建立時間與內部排序序號。後續啟動沿用同一資料檔，不會清空既有報名。若需隔離本機資料，可將 `REGISTRATION_DB_PATH` 設為 SQLite 資料檔的絕對路徑，例如：

```bash
REGISTRATION_DB_PATH=/tmp/coffee-registrations.sqlite node server/index.mjs
```

設定值不可為空或相對路徑；資料檔無法開啟或版本不相容時，後端會拒絕啟動，不會重設舊資料。Git 只保留 `server/data/.gitkeep` 作為目錄標記；`server/data/*.sqlite*`（包含 SQLite 附屬檔）已列入 `.gitignore`，資料庫檔案不得提交。

終端機二，在專案根目錄啟動前端：

```bash
node frontend/server.mjs
```

在瀏覽器開啟 `http://localhost:8000/`。前端預設只監聽 `127.0.0.1:8000`；可用 `FRONTEND_PORT` 更換連接埠。若更換連接埠或改用其他本機來源（包含 `127.0.0.1`），啟動後端時須將 `FRONTEND_ORIGIN` 設為瀏覽器網址的完全相同來源，例如：

```bash
FRONTEND_ORIGIN=http://127.0.0.1:8000 node server/index.mjs
```

後端預設僅允許 `http://localhost:8000` 的跨來源瀏覽器請求。

本機查詢已保存的報名資料：

```bash
curl http://127.0.0.1:3000/api/registrations
```

查詢結果含姓名與 Email，僅供本機開發查看，勿對外公開；此端點沒有登入保護或管理後台。服務以同一資料檔重啟後仍可查詢既有報名。停止後端並刪除資料檔會永久移除其中的報名資料，請先確認不再需要；測試使用獨立的暫存資料檔，不會清空預設檔。服務紀錄只顯示啟動資訊與每次成功新增後的報名總筆數。

### 本機驗收：寫入、查詢與重啟

1. 選一個尚未使用的 SQLite 絕對路徑，以同一路徑啟動後端（例如上述 `/tmp/coffee-registrations.sqlite`）。若該路徑已有資料，先記下原有筆數；不要刪除現有資料來取得空清單。
2. 在另一個終端機查詢 `curl http://127.0.0.1:3000/api/registrations`，確認回應為 `{ "registrations": [...] }`。
3. 送出一筆測試報名：

   ```bash
   curl -i -X POST http://127.0.0.1:3000/api/registrations \
     -H 'Content-Type: application/json' \
     -d '{"name":"驗收測試","email":"acceptance@example.invalid","sessionId":"session-01"}'
   ```

   預期 HTTP `201`，JSON 含 `id`、`name`、`email`、`sessionId`、`createdAt`。再次 GET，確認新增記錄位於原清單末端；記下其 `id`。
4. 在後端終端機按 `Ctrl+C` 停止服務，再以**相同** `REGISTRATION_DB_PATH` 啟動。再次 GET，確認剛才的 `id`、欄位與清單順序仍相同。若使用預設路徑，兩次啟動都不設定 `REGISTRATION_DB_PATH` 即可。

這組步驟會新增一筆本機測試資料；無刪除 API。若使用專用的測試資料檔，停止服務後可自行處理該檔。

可執行 API 整合檢查：

```bash
node --test server/api.test.mjs
```

可執行 SQLite 資料層檢查：

```bash
node --test server/registration-store.test.mjs
```

可執行前端靜態服務檢查：

```bash
node --test frontend/server.test.mjs
```

### 本次驗證狀態（2026-12-06）

- `node --check server/index.mjs`、`node --check server/registration-store.mjs`、`node --check server/api.test.mjs` 與 `node --check server/registration-store.test.mjs` 已通過。
- `node --test server/registration-store.test.mjs` 已通過 2/2：涵蓋建表、重開資料檔、欄位與順序、參數化寫入、寫入失敗及不相容版本。
- `node --test server/api.test.mjs` 在目前執行環境因無法監聽 `127.0.0.1`（`EPERM`）未通過完整 HTTP 驗證；API 相容、CORS 與重啟後 GET 仍須在允許本機監聽的環境執行。不能將這項檢查視為已通過。
- `openspec validate persist-workshop-registrations-sqlite --strict` 與 `git diff --check` 已通過。Lint、typecheck、E2E 與 CI 尚未設定。

## 目前範圍

- 活動介紹、課程內容、場次 carousel 與搜尋。
- 報名表單會將姓名、Email 與所選場次送至本機 API，成功建立後才顯示確認。
- 後端將報名保存到本地 SQLite；不支援付款、即時預訂、登入或通知。
- 日期、地點、費用與名額仍需由主辦方補充。

## 專案結構

- `index.html`：頁面結構與內容
- `styles.css`：頁面樣式
- `script.js`：場次展示、搜尋與表單 API 提交
- `frontend/server.mjs`：只提供活動頁與圖片的本機靜態服務
- `server/`：Node.js API、報名驗證與本地 SQLite 資料
- `assets/`：圖片與內容素材

圖片素材的公開使用前，請確認其來源與授權條件。
