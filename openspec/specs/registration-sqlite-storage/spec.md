## Purpose

定義本機 SQLite 報名資料的初始化、寫入與持久保存行為。

## Requirements

### Requirement: 初始化本地報名資料表

後端 SHALL 在開始接受 HTTP 請求前開啟指定的本地 SQLite 資料檔，並初始化可保存報名 ID、姓名、Email、場次識別值、建立時間與穩定建立順序的資料表。首次啟動 SHALL 建立資料表；再次使用同一資料檔時 SHALL 保留既有記錄，不得重設。資料格式不相容或資料檔無法開啟時 SHALL 明確拒絕啟動，且不得清空既有資料。

#### Scenario: 首次啟動
- **WHEN** 後端以不存在的 SQLite 資料檔啟動
- **THEN** 後端建立可用的報名資料表，GET 回傳 `200` 與 `{ "registrations": [] }`

#### Scenario: 已有資料檔再次啟動
- **WHEN** 後端以含既有報名的同一資料檔再次啟動
- **THEN** 後端保留既有報名，且不重建為空表

#### Scenario: 無法使用資料檔
- **WHEN** 指定資料檔無法開啟或資料格式版本不相容
- **THEN** 後端拒絕開始接受請求，且不清空或覆寫既有資料

### Requirement: 報名寫入與讀取持久化

後端 SHALL 將通過既有 `validateRegistration` 驗證的報名寫入 SQLite，並在成功寫入後才回傳建立成功。資料庫中的記錄 SHALL 保留既有 `id`、`name`、`email`、`sessionId`、ISO 8601 `createdAt` 對外欄位；查詢 SHALL 依建立順序回傳。驗證失敗或寫入失敗 SHALL 不產生成功建立的記錄。

#### Scenario: 有效報名持久保存
- **WHEN** 有效報名寫入成功，服務停止後以同一資料檔重啟並查詢
- **THEN** 查詢回傳含相同 `id`、`name`、`email`、`sessionId`、`createdAt` 的記錄

#### Scenario: 多筆報名保持建立順序
- **WHEN** 兩筆有效報名依序建立，服務以同一資料檔重啟
- **THEN** 查詢仍依原建立順序回傳兩筆記錄

#### Scenario: 無效報名不寫入
- **WHEN** 報名欄位未通過既有驗證
- **THEN** SQLite 報名筆數不變，重啟後亦不出現該筆資料

#### Scenario: 寫入失敗
- **WHEN** 已驗證報名無法寫入 SQLite
- **THEN** API 不回傳 `201`，且錯誤回應與應用程式紀錄不包含提交的個資
