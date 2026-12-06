## Why

目前 Coffee Journey Studio 的 Registration 表單只顯示模擬成功訊息，沒有送出或查詢報名資料的途徑。這個 Change 讓本機前端與 Node.js 後端共同完成可驗證的工作坊報名流程，資料僅在後端行程存活期間暫存。

## What Changes

- 保留現有 HTML、CSS、JavaScript 靜態活動頁，以獨立啟動的 Node.js 前端服務提供頁面，讓 Registration 表單提交姓名、Email 與場次識別值；依 API 結果顯示成功或錯誤狀態。
- 在同一 repo 新增獨立啟動的 Node.js HTTP JSON API，接收、驗證、暫存並查詢報名資料。
- 設定本機 CORS，只允許明確設定的前端來源呼叫 API，並處理預檢請求。
- 本機除錯紀錄限於服務啟動與成功新增後的報名總筆數，不記錄姓名、Email、場次或請求內容；服務重啟後報名資料清空。
- 維持既有 Session 卡片、狀態 Badge、截止場次不可報名與缺資料顯示規則。此流程仍是本機報名意願收集，不表示付款、即時訂位或活動資訊已確認。
- 不加入資料庫、登入、付款、通知、正式公開發布或 React/Vite 轉換。

## Capabilities

### New Capabilities

- `workshop-registration`: 參加者從現有靜態頁選擇可報名場次、提交表單並取得成功或失敗回饋。
- `registration-api`: 本機 Node.js API 的建立與查詢契約、輸入驗證、行程內暫存、CORS 與最小化除錯紀錄。

### Modified Capabilities

無。現有 `session-search` 規格的場次搜尋與選取要求保持不變。

## Impact

- 前端：現有 `index.html`、`script.js`，必要時調整 `styles.css` 的表單狀態呈現。
- 後端：本 Change 將新增 Node.js 服務檔與啟動設定；前後端在同一 repo 中分開啟動。
- 文件：更新 `README.md`，說明本機啟動、API 來源設定、資料生命週期及個資限制。
- API：新增建立與查詢報名資料的 HTTP JSON 端點。現有靜態頁不再只顯示未送出的模擬成功訊息。
