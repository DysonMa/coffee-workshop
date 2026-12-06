## 1. SQLite 資料邊界

- [x] 1.1 在 `server/registration-store.mjs` 加入使用 `node:sqlite` 的資料檔開啟與 v1 報名資料表初始化；首次啟動可建表，再次啟動不清空資料，不相容版本明確失敗。
- [x] 1.2 在 `server/registration-store.mjs` 以參數化 SQL 實作 `add`、`list`、`count`，保留對外 `id`、`name`、`email`、`sessionId`、`createdAt` 欄位及穩定建立順序。
- [x] 1.3 在 `server/index.mjs` 設定預設 SQLite 資料檔及可供測試隔離的 `REGISTRATION_DB_PATH` 絕對路徑，於監聽前完成初始化；資料庫錯誤不回傳成功或輸出個資。

## 2. API 相容與本機驗證

- [ ] 2.1 調整 `server/api.test.mjs`，以獨立暫存 SQLite 檔驗證空表、有效 POST、GET 欄位與順序、重啟後仍可查詢，並清理測試檔。
- [ ] 2.2 以 `server/api.test.mjs` 驗證無效欄位、截止場次、非 JSON、未支援方法與 CORS 仍符合原契約，失敗請求不寫入資料；加入資料檔無法開啟或版本不相容的啟動失敗檢查。
- [ ] 2.3 執行現有 `node --check server/index.mjs` 與 `node --test server/api.test.mjs`；核對建立回應及本機查詢仍不出現內部排序欄位，服務日誌不含姓名、Email 或場次 ID。

## 3. 本地資料與文件

- [x] 3.1 更新 `.gitignore` 排除 `server/data/` 中的 SQLite 資料檔與附屬檔，並檢查 `git status --short` 不顯示本機個資資料檔。
- [x] 3.2 更新 `README.md` 的 Node.js 版本、SQLite 資料檔路徑、`REGISTRATION_DB_PATH`、重啟後保留資料、`curl` 本機查詢與刪除資料檔的影響；維持本機用途與非公開名單說明。
- [x] 3.3 核對 `README.md`、API 規格與實作的欄位及生命週期一致，執行 `git diff --check` 並檢視變更範圍；lint、typecheck、E2E 與 CI 仍為 `Not available yet`。
