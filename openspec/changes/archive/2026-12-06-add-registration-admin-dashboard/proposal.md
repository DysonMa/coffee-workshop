## Why

目前報名已寫入本地 SQLite，但 `GET /api/registrations` 仍可在未登入時回傳姓名與 Email，主辦方也沒有專用的查看介面。這次新增本機管理員登入與受保護的報名查看流程，讓報名資料只經後端驗證後提供給主辦方。

## What Changes

- 保留 `POST /api/registrations` 的欄位、驗證及 `201` 回應，繼續寫入既有 SQLite 資料表。
- 新增由環境變數設定單一管理員帳號與密碼的登入、登出及短期登入狀態；未設定帳密時管理功能不得啟用。
- 新增受保護的 `GET /api/admin/registrations`，沿用 `{ registrations: [...] }` 與建立順序，供本機管理頁顯示姓名、Email 與建立時間。
- **BREAKING**：停止未受保護的 `GET /api/registrations` 回傳報名清單；舊查詢者須登入並改用管理員端點。未登入、登入失敗或登出後不得取得報名資料。
- 新增本機靜態管理頁與登入狀態，瀏覽器只呼叫 HTTP API，不直接開啟或操作 SQLite。
- 排除刪除、匯出、搜尋、分頁、公開報名清單、註冊、第三方登入與多管理員權限。

## Capabilities

### New Capabilities

- `registration-admin`: 環境設定的單一管理員登入、受保護的報名查詢與本機只讀管理頁。

### Modified Capabilities

- `registration-api`: 將原本未受保護的 GET 清單改為不回傳資料，保留 POST 寫入並調整本機跨來源請求以支援受保護的管理員端點。

## Impact

- 依賴尚在進行中的 `persist-workshop-registrations-sqlite` Change；該變更的 HTTP 整合驗證仍未完成。實作前須先確認 SQLite 寫入與重啟讀取通過驗收。
- 後端：現有 `server/index.mjs`、`server/registration-store.mjs`、`server/api.test.mjs`，以及本 Change 將新增的小型管理員驗證／登入狀態模組與測試。
- 前端：現有 `frontend/server.mjs` 的檔案白名單與本 Change 將新增的管理頁檔案；現有活動頁及報名表單繼續使用 POST。
- 設定與文件：更新 `.env.example`、`README.md`，只放非敏感佔位值；實際帳密不放入版本控制或前端檔案。
