## Purpose

定義供本機工作坊報名流程使用的 Node.js HTTP JSON API。

## Requirements

### Requirement: 建立報名資料的 JSON API

後端 SHALL 提供 `POST /api/registrations`，只接受 JSON 物件 `{ name, email, sessionId }`。`name`、`email` 與 `sessionId` SHALL 為 trim 後非空字串，Email SHALL 為合理格式，`sessionId` SHALL 對應目前可報名或報名快結束場次。成功時 SHALL 回傳 HTTP `201` 與含 `id`、`name`、`email`、`sessionId`、ISO 8601 `createdAt` 的 JSON 記錄。驗證失敗 SHALL 回傳 `400` 及不含提交值的錯誤代碼與訊息，且不得新增資料；非 JSON 媒體類型 SHALL 回傳 `415`。

#### Scenario: 有效報名
- **WHEN** POST 收到有效 JSON 與可報名場次 ID
- **THEN** API 儲存一筆報名並回傳 `201` 及建立後的 JSON 記錄

#### Scenario: 截止場次或無效欄位
- **WHEN** POST 收到截止場次 ID、未知場次 ID、空白姓名或無效 Email
- **THEN** API 回傳 `400` 及不含個資的錯誤資訊，報名筆數不變

#### Scenario: 非 JSON 請求
- **WHEN** POST 的 `Content-Type` 不是 JSON
- **THEN** API 回傳 `415`，報名筆數不變

### Requirement: 查詢行程內的報名資料

後端 SHALL 提供 `GET /api/registrations`，回傳 HTTP `200` 與 `{ registrations: [...] }`；記錄依建立順序排列。資料 SHALL 僅存於目前 Node.js 服務行程的記憶體，服務重啟後 SHALL 回到空清單。未支援的 HTTP 方法 SHALL 回傳 `405`。

#### Scenario: 查詢已建立報名
- **WHEN** 同一服務行程已成功新增兩筆報名並呼叫 GET
- **THEN** API 依建立順序回傳兩筆完整報名記錄

#### Scenario: 服務重啟後查詢
- **WHEN** 服務重啟後尚未新增報名並呼叫 GET
- **THEN** API 回傳 `200` 與空的 `registrations` 陣列

#### Scenario: 不支援的方法
- **WHEN** 對報名端點使用 POST、GET、OPTIONS 以外的方法
- **THEN** API 回傳 `405`，且不修改報名資料

### Requirement: 只允許指定本機前端來源的 CORS

後端 SHALL 以單一設定值 `FRONTEND_ORIGIN` 判斷允許來源，預設為 `http://localhost:8000`，並只對精確相符的 `Origin` 回傳 `Access-Control-Allow-Origin`。符合來源的預檢 SHALL 允許 `GET, POST, OPTIONS` 與 `Content-Type`；其他來源 SHALL 不取得 CORS 授權。服務 SHALL 預設只綁定本機 loopback 位址。

#### Scenario: 允許的前端來源
- **WHEN** `Origin` 等於設定的前端來源，且送出 JSON POST 預檢
- **THEN** API 回傳允許該來源、方法與 `Content-Type` 的 CORS 標頭

#### Scenario: 未指定的來源
- **WHEN** `Origin` 不等於設定的前端來源
- **THEN** API 不回傳允許該來源的 CORS 標頭

### Requirement: 除錯紀錄不含個資

後端的應用程式除錯紀錄 SHALL 只包含服務啟動資訊與每次成功新增後的報名總筆數；不得記錄姓名、Email、場次識別值、請求本文或完整報名記錄。無效請求 SHALL 不產生包含提交值的紀錄。

#### Scenario: 成功新增與查詢
- **WHEN** 服務啟動、成功新增一筆報名，隨後查詢資料
- **THEN** 應用程式紀錄只顯示啟動資訊與總筆數 `1`，不出現提交的個資或場次識別值

#### Scenario: 無效輸入
- **WHEN** API 收到含個資的無效報名請求
- **THEN** 應用程式紀錄不包含該請求的欄位值或本文
