## 1. 前置驗收與契約

- [x] 1.1 先完成 `persist-workshop-registrations-sqlite` 尚未勾選的 HTTP 驗證，以現有 `node --test server/api.test.mjs` 確認 POST、GET 與重啟後 SQLite 資料可讀；若執行環境禁止 loopback，保留未完成狀態並記錄原因。
- [x] 1.2 核對 `server/index.mjs`、`server/registration-store.mjs` 與目前規格的欄位及資料生命週期，確定本 Change 不需要 SQLite schema 變更或資料 migration。

## 2. 管理員認證與受保護 API

- [x] 2.1 新增小型後端管理員認證模組，讀取並驗證 `ADMIN_USERNAME`、`ADMIN_PASSWORD`，未設定時管理端點回 `503` 且既有報名 POST 仍可用；日誌不輸出帳密。
- [x] 2.2 新增行程內限時 session 與 cookie 處理，完成 `POST /api/admin/login`、`POST /api/admin/logout`，驗證錯誤帳密、登出、過期及服務重啟後失效。
- [x] 2.3 在 `server/index.mjs` 提供受保護的 `GET /api/admin/registrations`，沿用 SQLite `list()` 的欄位與建立順序；未授權回 `401` 且不含報名資料。
- [x] 2.4 將舊 `GET /api/registrations` 改為不回傳清單的 `405`，保留 `POST /api/registrations` 既有欄位、驗證、`201` 回應與 SQLite 寫入。
- [x] 2.5 為管理員請求加入精確來源的憑證 CORS 與登入／登出 Origin 檢查；驗證非指定來源不能建立登入狀態或取得清單。

## 3. 本機管理頁

- [x] 3.1 新增 `admin.html`、`admin.js` 與必要的 `admin.css`：帳密登入、只讀姓名／Email／建立時間清單、空狀態、載入錯誤、登入失效及登出。
- [x] 3.2 更新 `frontend/server.mjs` 的檔案白名單，只提供新增管理頁資源；檢查資料顯示使用文字節點，瀏覽器不讀 SQLite、不儲存帳密或 token，靜態服務不提供 `.env`、資料檔與後端程式。

## 4. 檢查與文件

- [x] 4.1 擴充 `server/api.test.mjs`，驗證 POST 回歸、舊 GET 關閉、正確／錯誤登入、未登入／已登入查詢、登出、重啟後重新登入、CORS 與無個資日誌；使用獨立暫存 SQLite 檔。
- [x] 4.2 擴充 `frontend/server.test.mjs`，驗證管理頁資源可載入且私有檔不可讀；在允許本機監聽的環境手動確認登入、清單與登出畫面。
- [x] 4.3 更新 `.env.example` 與 `README.md`，說明管理員帳密只設於本機環境、管理頁與受保護查詢位置、舊 GET 的破壞性變更、loopback 限制及不得提交 SQLite 或 `.env`。
- [x] 4.4 執行現有 `node --check server/index.mjs`、`node --test server/api.test.mjs`、`node --test frontend/server.test.mjs` 與 `git diff --check`；記錄實際結果，lint、typecheck、E2E 與 CI 仍為 `Not available yet`。
