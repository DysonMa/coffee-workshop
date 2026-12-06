## Purpose

定義 Coffee Journey Studio 參加者報名表單、前端靜態服務及其與報名 API 的互動。

## Requirements

### Requirement: 報名表單保留必要欄位與場次狀態

前端 SHALL 保留姓名、Email、報名場次三個必填欄位，並以既有場次識別值提交。可報名與報名快結束場次 SHALL 可選；報名截止場次 SHALL 不可選，卡片 SHALL 保留截止 Badge、截止原因與不可操作 CTA。缺少日期、地點、費用或名額時，頁面 SHALL 顯示「待填寫」或清楚的待補說明。

#### Scenario: 選擇可報名場次
- **WHEN** 參加者點擊可報名或報名快結束場次的 CTA
- **THEN** Registration 表單選取對應場次識別值，並保留姓名、Email 與場次欄位

#### Scenario: 截止場次與缺資料
- **WHEN** 參加者查看報名截止且日期、名額尚未提供的場次
- **THEN** 卡片顯示截止原因及資料待補資訊，且該場次無法經 CTA 或表單送出

### Requirement: 表單只在 API 建立成功後確認報名意願

前端 SHALL 將通過欄位檢查的姓名、Email 與場次識別值，以 JSON 送至 `POST /api/registrations`。提交中 SHALL 提供狀態並防止同一表單重複送出；只有收到成功建立回應才 SHALL 顯示已收到報名意願。確認文案 SHALL 不宣稱付款完成、即時訂位或活動資訊已確認。

#### Scenario: 成功提交
- **WHEN** 參加者填妥三欄並收到 API `201` 回應
- **THEN** 前端顯示報名意願已收到，並清空已提交的表單內容

#### Scenario: 欄位未通過檢查
- **WHEN** 姓名或 Email 為空、Email 格式無效，或場次不可報名
- **THEN** 前端阻止提交、指出需修正的欄位，並保留已填資料

#### Scenario: API 或網路失敗
- **WHEN** API 回傳錯誤或無法連線
- **THEN** 前端顯示可重試的失敗訊息，保留輸入，且不顯示成功確認

### Requirement: 本機前端與後端可分開啟動

專案 SHALL 以 Node.js 提供前端靜態服務與 JSON API 各自的本機啟動方式及對應來源設定，不要求 Python；前端 SHALL 從集中設定的 API 位址呼叫後端，而非依賴同來源部署。前端靜態服務 SHALL 只提供活動頁所需檔案。

#### Scenario: 兩個服務獨立啟動
- **WHEN** 開發者依 README 分別啟動前端與後端
- **THEN** 前端可載入頁面並向設定的 API 來源提交報名資料

#### Scenario: 前端服務不公開專案內部檔案
- **WHEN** 瀏覽器請求活動頁、樣式、腳本與圖片，以及專案文件或後端程式碼
- **THEN** 前端服務提供活動頁所需檔案，對專案文件與後端程式碼回傳找不到資源
