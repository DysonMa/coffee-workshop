# Coffee Journey Studio

Coffee Journey Studio 是一個活動展示與工作坊報名頁的純靜態示範。

## 使用方式

直接用瀏覽器開啟 `index.html` 即可預覽；不需要安裝套件、啟動後端或設定 API key。

也可以在專案根目錄啟動任一個靜態檔案伺服器，例如：

```bash
python3 -m http.server
```

接著開啟 `http://localhost:8000/`。

## 目前範圍

- 活動介紹、課程內容、場次 carousel 與搜尋。
- 報名表單僅為前端展示與模擬回饋。
- 表單資料不會送出、儲存、付款或建立即時預訂。
- 日期、地點、費用與名額仍需由主辦方補充。

## 專案結構

- `index.html`：頁面結構與內容
- `styles.css`：頁面樣式
- `script.js`：場次展示、搜尋與模擬表單行為
- `assets/`：圖片與內容素材

圖片素材的公開使用前，請確認其來源與授權條件。
