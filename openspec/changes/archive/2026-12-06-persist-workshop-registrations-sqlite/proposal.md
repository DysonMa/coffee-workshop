## Why

目前本機報名 API 將資料存於 Node.js 行程記憶體；服務重啟後，已收到的報名意願無法再查詢。這次改以本地 SQLite 保存，使現有提交與本機查詢流程能跨重啟驗證。

## What Changes

- 為報名資料建立本地 SQLite 資料表，啟動時初始化，成功報名時寫入，重啟後沿用同一資料檔。
- 保留 `POST /api/registrations` 的 `{ name, email, sessionId }` 請求、`201` 記錄回應，以及 `GET /api/registrations` 的 `{ registrations: [...] }` 回應與建立順序；既有驗證及錯誤格式繼續適用。
- 將既有「服務重啟後清空」的 API 契約改為「服務重啟後仍可查詢」，並加入本地資料表初始化與持久化的可驗證要求。
- 更新本機整合檢查、資料檔忽略規則與 README 的資料生命週期及查詢說明。
- 不新增登入、管理後台、公開報名清單、付款或雲端同步；`GET` 僅維持現有 loopback 本機開發查詢用途。

## Capabilities

### New Capabilities

- `registration-sqlite-storage`: 本地 SQLite 資料表初始化、報名寫入、讀取及跨服務重啟保存。

### Modified Capabilities

- `registration-api`: 將既有查詢資料的行程記憶體生命週期改為本地持久保存，保持 API 欄位、回應結構及查詢順序。

## Impact

- 後端：`server/index.mjs`、`server/registration-store.mjs` 與 `server/api.test.mjs`；既有 `server/validate-registration.mjs` 的驗證契約保持適用。
- 本地資料：新增由後端管理的 SQLite 資料檔與初始化邏輯；以 `.gitignore` 排除資料檔及其附屬檔。
- 文件：更新 `README.md`，說明資料檔、重啟後查詢、測試隔離及本機個資注意事項。
- 執行環境：規劃使用目前 Node.js 22.18.0 可載入的 `node:sqlite`；此模組在該版本會發出實驗性功能警告，實作與文件需明示所需 Node 版本。
