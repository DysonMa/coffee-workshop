## Purpose

定義本機管理員登入、受保護報名查詢與唯讀管理頁的行為。

## Requirements

### Requirement: 環境設定的單一管理員登入

後端 SHALL 只使用本機環境設定的 `ADMIN_USERNAME` 與 `ADMIN_PASSWORD` 驗證管理員，不得提供預設帳密、註冊或第三方登入。兩項設定缺少或為空時 SHALL 不啟用管理員登入及查詢，回傳不含報名資料的 `503`，但既有報名 POST SHALL 繼續可用。`POST /api/admin/login` SHALL 接受 JSON `{ username, password }`，正確時回傳 `200`、建立最多一小時有效的伺服器端登入狀態，並設定 `HttpOnly`、`SameSite=Strict`、限 `/api/admin` 路徑的 cookie；錯誤帳密 SHALL 回傳不區分哪個欄位錯誤的 `401`，且不得洩漏帳密或報名資料。帳密、cookie 與 session token SHALL 不出現在應用程式日誌或前端儲存中。

#### Scenario: 正確帳密登入
- **WHEN** 已設定管理員帳密，且登入請求提供相符的 JSON 帳密
- **THEN** API 建立限時登入狀態並設定不可由前端 JavaScript 讀取的 session cookie

#### Scenario: 錯誤帳密
- **WHEN** 登入請求的帳號或密碼不符
- **THEN** API 回傳 `401` 與泛用錯誤，不建立登入狀態，也不回顯輸入值

#### Scenario: 未設定帳密
- **WHEN** 管理員環境帳密缺少或為空
- **THEN** 管理員登入與查詢回傳不含報名資料的不可用錯誤，參加者仍可使用既有報名 POST

### Requirement: 管理員查詢報名受登入狀態保護

後端 SHALL 提供 `GET /api/admin/registrations`，僅在有效管理員登入狀態下回傳 HTTP `200` 與 `{ registrations: [...] }`。記錄 SHALL 從既有 SQLite 資料邊界讀取，依建立順序排列，沿用 `id`、`name`、`email`、`sessionId`、ISO 8601 `createdAt` 欄位。未登入、登入狀態過期、登出或伺服器重啟後的查詢 SHALL 回傳 `401` 且不含任何報名記錄；SQLite 內容 SHALL 不受登入狀態變化影響。

#### Scenario: 已登入查詢
- **WHEN** 管理員持有效登入 cookie 查詢且 SQLite 已有兩筆報名
- **THEN** API 依建立順序回傳兩筆完整 JSON 記錄

#### Scenario: 未登入或已過期查詢
- **WHEN** 請求缺少有效登入 cookie，或登入狀態已過期
- **THEN** API 回傳 `401`，回應不含姓名、Email 或報名清單

#### Scenario: 服務重啟後查詢
- **WHEN** 管理員曾登入，後端重啟後以原 cookie 查詢
- **THEN** API 回傳 `401`；重新登入後仍可讀取 SQLite 中原有報名

### Requirement: 登出使管理員登入狀態失效

後端 SHALL 提供 `POST /api/admin/logout`，使目前登入狀態失效、清除管理員 cookie 並回傳 `204`。登出 SHALL 不刪除或修改 SQLite 報名資料。

#### Scenario: 登出後查詢
- **WHEN** 已登入管理員登出後再次查詢管理員清單
- **THEN** 查詢回傳 `401`，而重新登入後原有報名仍可讀取

### Requirement: 本機唯讀管理頁

前端靜態服務 SHALL 提供本機管理頁，讓主辦方輸入管理員帳密並在登入後查看每筆報名的姓名、Email 與建立時間。頁面 SHALL 顯示空清單、載入失敗及登入失效狀態，並提供登出操作；未登入時 SHALL 不顯示報名資料。瀏覽器 SHALL 只透過受保護 HTTP API 取得報名，不得直接連接 SQLite、存放管理員密碼或將 cookie/token 複製到 `localStorage`。靜態服務 SHALL 不提供 SQLite 檔、環境設定或後端原始碼。

#### Scenario: 登入後查看清單
- **WHEN** 主辦方在管理頁成功登入並載入已有報名
- **THEN** 頁面依 API 回應顯示姓名、Email 與建立時間，且不將資料內容當作 HTML 執行

#### Scenario: 空清單與載入失敗
- **WHEN** 已登入查詢回傳空陣列，或 API 無法連線
- **THEN** 頁面分別顯示無報名與可重試的錯誤狀態，不顯示虛構記錄

#### Scenario: 登入失效
- **WHEN** 管理員登入狀態過期或登出
- **THEN** 頁面停止顯示報名內容並要求重新登入

#### Scenario: 嘗試讀取本地私有檔案
- **WHEN** 瀏覽器向前端靜態服務請求 SQLite 資料檔、`.env` 或後端程式碼
- **THEN** 靜態服務不提供這些檔案
