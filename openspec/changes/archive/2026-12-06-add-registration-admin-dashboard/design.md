## Context

目前前端是由 `frontend/server.mjs` 以白名單提供的靜態 `index.html`、`styles.css`、`script.js`；沒有 React/Vite 或管理頁。`server/index.mjs` 提供本機 API：`POST /api/registrations` 驗證並寫入 SQLite，`GET /api/registrations` 目前不需登入即可讀取完整報名。SQLite 邊界在 `server/registration-store.mjs`，資料檔預設為 `server/data/registrations.sqlite`。既有 `persist-workshop-registrations-sqlite` Change 尚有三項 HTTP 驗證未完成，且主規格仍保留較早的記憶體敘述；實作本 Change 前須先核對前一變更的驗收與規格同步。

本 Change 由使用者明確要求加入單一主辦方登入，範圍限本機唯讀報名管理。活動頁仍展示已確認內容；缺少日期、地點、費用或名額時維持「待填寫」，不補造資料。

## Goals / Non-Goals

**Goals:**

- 保留參加者 `POST /api/registrations` 的欄位、驗證與 SQLite 寫入。
- 讓環境設定的單一管理員登入後，從本機頁面查看姓名、Email 與建立時間；未登入及登出後不可取得報名清單。
- 移除舊 GET 端點的未授權個資暴露，讓瀏覽器只能經受保護的 HTTP API 查詢，不能直接讀 SQLite。

**Non-Goals:**

- 正式帳號、註冊、密碼重設、第三方登入、多管理員權限或跨裝置登入狀態。
- 刪除、修改、匯出、搜尋、分頁、公開報名清單、付款或正式對外部署。
- SQLite schema 變更、ORM、React/Vite 轉換。

## Decisions

### 1. 單一環境帳密與行程內登入狀態

後端讀取 `ADMIN_USERNAME`、`ADMIN_PASSWORD`；兩者皆為非空才啟用管理端點，不提供預設帳密。缺少設定時管理端點回 `503`，參加者 POST 繼續可用。實際值只在本機環境或被 Git 忽略的 `.env`，`.env.example` 僅放註解佔位值。登入 JSON 為 `{ username, password }`，後端驗證格式後以固定時間方式比較密碼摘要，失敗回傳不區分帳號或密碼的 `401`。成功後產生不可預測的 token，僅在後端記憶體保存最多一小時的登入狀態，回應 `HttpOnly`、`SameSite=Strict`、`Path=/api/admin` 的 host-only cookie；過期、登出或服務重啟即失效。這比讓瀏覽器每次傳送帳密或將 token 放入 `localStorage` 更適合目前的本機登入頁。由於目前只有 loopback HTTP，文件必須明示此流程不能直接當作公開部署的認證方案；若日後加入 HTTPS，cookie 應加上 `Secure`。

### 2. 新管理員端點並關閉舊公開 GET

`POST /api/admin/login` 建立登入狀態；`GET /api/admin/registrations` 驗證 cookie 後呼叫既有 SQLite `list()`，回傳 `{ registrations: [...] }`，每筆沿用 `id`、`name`、`email`、`sessionId`、`createdAt`，依既有建立順序；`POST /api/admin/logout` 使登入狀態失效。未登入、逾時或已登出時 GET 回 `401` 且不含清單。原 `GET /api/registrations` 改回 `405` 與 `Allow: POST, OPTIONS`，是刻意的破壞性變更；保留這條未受保護的 GET 會使新增登入失去保護效果。`POST /api/registrations` 與現有前端提交保持不變。無 SQLite 欄位或 migration 需求。

### 3. 本機靜態管理頁

新增 `admin.html`、`admin.js` 與必要的 `admin.css`，由 `frontend/server.mjs` 的明確白名單提供。頁面先顯示登入表單，登入成功才請求管理員清單；主辦方可查看姓名、Email、建立時間及空清單／載入失敗狀態。表格文字用 DOM `textContent` 輸出，避免把儲存的姓名與 Email 當 HTML 執行；頁面不顯示密碼或將 token 放在瀏覽器儲存。重新整理時可用受保護 GET 判斷登入是否仍有效。前端只呼叫 API，靜態服務不得提供 `server/data/`、`.env` 或後端原始碼。

### 4. 跨來源與個資邊界

前端預設 `http://localhost:8000`、API 由 `http://localhost:3000` 呼叫：兩者不同 origin，但同 hostname，可配合 `SameSite=Strict` cookie。管理頁請求使用 `credentials: 'include'`；後端只對精確的 `FRONTEND_ORIGIN` 回 `Access-Control-Allow-Origin` 與 `Access-Control-Allow-Credentials: true`，預檢僅允許必要方法與 `Content-Type`，不使用 `*`。登入／登出這類變更登入狀態的瀏覽器請求還須核對 `Origin`，拒絕非設定來源。若改用 `127.0.0.1` 開啟前端，API 網址也要使用相同 hostname，並同步設定 `FRONTEND_ORIGIN`。API 回應維持 `Cache-Control: no-store`；認證失敗、日誌與 UI 錯誤不回顯帳密或未授權清單。

## Risks / Trade-offs

- [先前 SQLite Change 未完成 HTTP 驗收] → 新 Change 的實作先執行其整合檢查，不能把既有 POST／重啟讀取當成已驗收。
- [舊 GET 曾無需登入] → 改為 `405` 並在 README 與測試明示遷移至管理員端點；不保留旁路。
- [本機 HTTP 不加密，且環境帳密只有單一管理員] → 僅綁定 loopback，不宣稱正式公開營運能力；不得把帳密、cookie 或 SQLite 檔提交 Git。
- [瀏覽器 hostname 不一致會阻擋 cookie] → 前端與 API 使用相同 hostname，測試覆蓋登入後跨 origin 查詢與不一致設定時的失敗訊息。
- [登入狀態保存在行程記憶體] → 服務重啟後需重新登入；SQLite 報名資料仍保留。
- [報名筆數增加後無分頁] → 此 Change 僅面向小型本機資料；效能擴充另立需求。

## Migration Plan

1. 先確認 `persist-workshop-registrations-sqlite` 的資料層、POST、GET 與重啟保留驗收，避免在未驗證的基礎上加入後台。
2. 加入管理員憑證與登入狀態模組、受保護端點；同一變更中關閉舊 GET 清單，維持 POST 寫入。
3. 加入本機管理頁與靜態服務白名單，更新 `.env.example`、`README.md`、API／前端檢查，驗證未登入、登入成功、登出、過期與重啟後的行為。

回退此 Change 時會重新暴露舊 GET 清單，故回退前必須先評估本機個資存取；不需改寫 SQLite 資料表，報名資料保持原狀。

## Open Questions

無阻塞問題。若未來要公開部署，須另行設計 HTTPS、正式帳號與權限政策。
