## MODIFIED Requirements

### Requirement: 查詢行程內的報名資料

後端 SHALL 提供 `GET /api/registrations`，回傳 HTTP `200` 與 `{ registrations: [...] }`；記錄依建立順序排列。成功建立的資料 SHALL 存於本地 SQLite 資料檔；服務以同一資料檔重啟後 SHALL 可讀取既有記錄。未支援的 HTTP 方法 SHALL 回傳 `405`。此 GET 端點 SHALL 維持現有 loopback 本機開發查詢用途，不因此新增公開報名清單。

#### Scenario: 查詢已建立報名
- **WHEN** 同一服務行程已成功新增兩筆報名並呼叫 GET
- **THEN** API 依建立順序回傳兩筆完整報名記錄

#### Scenario: 服務重啟後查詢
- **WHEN** 服務以相同 SQLite 資料檔重啟後呼叫 GET
- **THEN** API 回傳 `200` 與重啟前已成功建立的 `registrations` 陣列，記錄欄位與建立順序不變

#### Scenario: 空資料檔查詢
- **WHEN** 服務以新建且尚無報名的 SQLite 資料檔啟動並呼叫 GET
- **THEN** API 回傳 `200` 與空的 `registrations` 陣列

#### Scenario: 不支援的方法
- **WHEN** 對報名端點使用 POST、GET、OPTIONS 以外的方法
- **THEN** API 回傳 `405`，且不修改報名資料
