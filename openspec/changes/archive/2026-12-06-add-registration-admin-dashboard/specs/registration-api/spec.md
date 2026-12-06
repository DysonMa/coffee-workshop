## MODIFIED Requirements

### Requirement: 查詢行程內的報名資料

後端 SHALL 保留 `POST /api/registrations` 的建立報名行為，成功記錄 SHALL 存於本地 SQLite，並可跨服務重啟保留。原本未受保護的 `GET /api/registrations` SHALL 不再回傳 `{ registrations: [...] }`，而 SHALL 回傳 `405` 與 `Allow: POST, OPTIONS`，且不包含報名資料。查詢完整報名記錄 SHALL 改用需有效管理員登入狀態的 `GET /api/admin/registrations`，回傳 HTTP `200` 與 `{ registrations: [...] }`，依建立順序排列並沿用既有欄位。對報名端點使用其他未支援方法 SHALL 回傳 `405`，且不修改報名資料。

#### Scenario: 原 GET 不再公開清單
- **WHEN** 未登入者呼叫 `GET /api/registrations`
- **THEN** API 回傳 `405` 與 `Allow: POST, OPTIONS`，回應不含姓名、Email 或報名清單

#### Scenario: 管理員查詢已建立報名
- **WHEN** 有效管理員登入後呼叫 `GET /api/admin/registrations`，SQLite 已有兩筆報名
- **THEN** API 依建立順序回傳兩筆完整報名記錄

#### Scenario: 服務重啟後查詢
- **WHEN** 服務以相同 SQLite 資料檔重啟，管理員重新登入並呼叫管理員 GET
- **THEN** API 回傳 `200` 與重啟前已建立的 `registrations` 陣列

#### Scenario: 不支援的方法
- **WHEN** 對 `/api/registrations` 使用 POST、OPTIONS 以外的方法
- **THEN** API 回傳 `405`，且不修改報名資料

### Requirement: 只允許指定本機前端來源的 CORS

後端 SHALL 以單一設定值 `FRONTEND_ORIGIN` 判斷允許來源，預設為 `http://localhost:8000`，並只對精確相符的 `Origin` 回傳 `Access-Control-Allow-Origin`。符合來源的預檢 SHALL 只允許實際支援的 `GET, POST, OPTIONS` 與 `Content-Type`；管理員登入、登出及查詢的跨來源請求 SHALL 僅對相符來源回傳 `Access-Control-Allow-Credentials: true`，不得以 `*` 授權。非指定來源的管理員登入與登出 SHALL 被拒絕，不得建立或延長登入狀態。服務 SHALL 預設只綁定本機 loopback 位址。

#### Scenario: 允許的前端來源
- **WHEN** `Origin` 等於設定的前端來源，且送出 JSON POST 或管理員請求預檢
- **THEN** API 回傳允許該來源、必要方法與 `Content-Type` 的 CORS 標頭，管理員請求可使用 cookie 憑證

#### Scenario: 未指定的來源
- **WHEN** `Origin` 不等於設定的前端來源
- **THEN** API 不回傳允許該來源或 cookie 憑證的 CORS 標頭，且管理員登入或登出不生效
