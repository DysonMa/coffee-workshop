# Coffee Journey Studio

Coffee Journey Studio 是活動展示與工作坊報名的本機示範。前端是靜態 HTML、CSS、JavaScript；後端是獨立啟動的 Node.js HTTP JSON API。

## 使用方式

只需 Node.js，前端與後端分別啟動。前端必須透過本機 HTTP 網址開啟；不要直接以 `file://` 開啟 `index.html`。此專案不需 Python、npm 套件或 API key。

終端機一，在專案根目錄啟動後端：

```bash
node server/index.mjs
```

預設 API 位址是 `http://localhost:3000`，只監聽 `127.0.0.1`。可用 `PORT` 更換後端連接埠；若更換，需同步修改 `script.js` 頂端的 `API_BASE_URL`。

終端機二，在專案根目錄啟動前端：

```bash
node frontend/server.mjs
```

在瀏覽器開啟 `http://localhost:8000/`。前端預設只監聽 `127.0.0.1:8000`；可用 `FRONTEND_PORT` 更換連接埠。若更換連接埠或改用其他本機來源（包含 `127.0.0.1`），啟動後端時須將 `FRONTEND_ORIGIN` 設為瀏覽器網址的完全相同來源，例如：

```bash
FRONTEND_ORIGIN=http://127.0.0.1:8000 node server/index.mjs
```

後端預設僅允許 `http://localhost:8000` 的跨來源瀏覽器請求。

本機查詢目前服務行程內的報名資料：

```bash
curl http://127.0.0.1:3000/api/registrations
```

查詢結果含姓名與 Email，僅供本機開發查看，勿對外公開。服務重啟後報名資料清空。服務紀錄只顯示啟動資訊與每次成功新增後的報名總筆數。

可執行 API 整合檢查：

```bash
node --test server/api.test.mjs
```

可執行前端靜態服務檢查：

```bash
node --test frontend/server.test.mjs
```

## 目前範圍

- 活動介紹、課程內容、場次 carousel 與搜尋。
- 報名表單會將姓名、Email 與所選場次送至本機 API，成功建立後才顯示確認。
- 後端只在行程記憶體中暫存資料，不使用資料庫或磁碟保存；不支援付款、即時預訂、登入或通知。
- 日期、地點、費用與名額仍需由主辦方補充。

## 專案結構

- `index.html`：頁面結構與內容
- `styles.css`：頁面樣式
- `script.js`：場次展示、搜尋與表單 API 提交
- `frontend/server.mjs`：只提供活動頁與圖片的本機靜態服務
- `server/`：Node.js API、報名驗證與行程記憶體資料
- `assets/`：圖片與內容素材

圖片素材的公開使用前，請確認其來源與授權條件。
