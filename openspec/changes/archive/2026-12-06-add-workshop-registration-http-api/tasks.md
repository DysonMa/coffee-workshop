## 1. 後端建立與資料契約

- [x] 1.1 在同一 repo 新增獨立的 Node.js HTTP 服務入口與本機啟動設定，預設綁定 loopback，與前端分開啟動。
- [x] 1.2 新增小型驗證模組，檢查 JSON 物件的姓名、Email 與既有場次 ID，拒絕截止或未知場次；錯誤回應不回顯提交值。
- [x] 1.3 新增行程記憶體內的報名資料邊界，產生 ID、建立時間並依建立順序保存；重啟後為空。
- [x] 1.4 接通 `POST /api/registrations` 與 `GET /api/registrations`，回傳規格指定的 JSON 與 HTTP 狀態，處理非 JSON 及不支援方法。

## 2. 本機跨來源與紀錄

- [x] 2.1 以 `FRONTEND_ORIGIN` 設定唯一允許來源，完成精確比對及 JSON POST 的 CORS 預檢；驗證未允許來源不取得授權標頭。
- [x] 2.2 檢查服務紀錄只含啟動資訊及新增後總筆數，不輸出姓名、Email、場次 ID、請求本文或完整記錄。

## 3. 前端提交與狀態

- [x] 3.1 在現有 `script.js` 集中設定 API 位址，讓 `index.html` 的三欄位 Registration 表單以 JSON 呼叫 POST，並保留既有 Session 選取與截止規則。
- [x] 3.2 在 `index.html`、`script.js` 及必要的 `styles.css` 呈現提交中、API 確認成功、欄位錯誤與連線錯誤；失敗保留輸入，成功才清空。
- [x] 3.3 核對頁面日期、地點、費用與名額的待補文案，確認成功訊息只代表報名意願已收到。

## 4. 文件與驗證

- [x] 4.1 更新 `README.md`，寫明前後端分開啟動、前端與 API 位址、`FRONTEND_ORIGIN`、查詢方式、loopback 範圍及服務重啟清空資料。
- [x] 4.2 執行現有 `node --check script.js`，並以 Node.js 對新增後端檔案做語法檢查；若新增套件或 scripts，先確認實際設定再執行對應命令。
- [x] 4.3 手動或以當時已建立的檢查驗證 API：空清單、有效建立後查詢、無效欄位、截止場次、非 JSON、未支援方法、重啟清空，以及允許／拒絕來源的 CORS。
- [x] 4.4 由使用者手動在瀏覽器驗證前端成功、欄位錯誤、API 停止時的失敗與重試，並回歸檢查 Session 搜尋、三種 Badge 與截止 CTA；收到使用者結果前不標記完成。
- [x] 4.5 核對終端紀錄只有啟動與新增後總筆數；本 Change 已建立 `node --test server/api.test.mjs`，lint、typecheck、E2E 與 CI 仍為 `Not available yet`。
- [x] 4.6 以 Node.js 建立只提供活動頁檔案的前端靜態服務，更新 README 與啟動說明，明確移除 Python 與直接開啟 `index.html` 的流程。
- [x] 4.7 驗證 Node.js 前端服務可載入頁面資源，且無法取得專案內部檔案。
