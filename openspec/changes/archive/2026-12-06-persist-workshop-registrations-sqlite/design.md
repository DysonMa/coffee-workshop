## Context

目前根目錄的 `index.html`、`styles.css`、`script.js` 是靜態活動頁，由 `frontend/server.mjs` 提供。獨立的 `server/index.mjs` 已提供本機 JSON API，`server/validate-registration.mjs` 驗證姓名、Email 與可報名場次，`server/registration-store.mjs` 以陣列保存報名；`server/api.test.mjs` 目前檢查重啟後清空。React/Vite、帳號與資料庫尚未建立。OpenSpec 設定與部分舊規劃文件仍描述「無後端」，本設計以實際檔案與現行 API 規格為準。

本變更只處理已存在的本機報名 API。前端既有 Session 狀態、缺日期／地點／費用／名額時的「待填寫」與報名意願確認文案繼續適用；不產生新的活動資料。

## Goals / Non-Goals

**Goals:**

- 同一個本地 SQLite 檔案在服務重啟後仍保存成功建立的報名。
- 保留現有 POST／GET 路徑、欄位、狀態碼、JSON 形狀、輸入驗證、建立順序及低資訊量日誌。
- 讓空資料庫首次啟動可自動建表，重啟不重設既有資料；測試使用獨立暫存資料檔。

**Non-Goals:**

- 匯入先前僅存在記憶體的資料；該資料在舊服務停止後已不可取得。
- 登入、權限、管理後台、公開報名清單、遠端同步、付款、即時名額控管或 React/Vite 轉換。
- 通用 ORM 或多版本 migration 框架。

## Decisions

### 1. 以現有資料邊界封裝 SQLite

`server/index.mjs` 繼續負責 HTTP、CORS 與回應協調；`server/validate-registration.mjs` 繼續驗證外部欄位。將 `server/registration-store.mjs` 的 `add`、`list`、`count` 介面改由 SQLite 實作，避免 SQL 或資料檔路徑散落在路由。建立資料庫連線與資料表必須在服務開始監聽前完成；初始化失敗則啟動失敗並顯示不含個資的錯誤。相較把 SQL 直接寫入 HTTP 入口，此方式保持現有模組責任與可測性。

### 2. 使用 Node.js 內建 `node:sqlite` 與明確的本地路徑

目前環境為 Node.js 22.18.0，實際可載入 `node:sqlite` 的 `DatabaseSync`，但會出現實驗性功能警告。以此作為實作最低環境並在 README 寫明；不用為單一 SQLite 檔新增套件與 lockfile。資料檔預設為 `server/data/registrations.sqlite`，由服務建立所需目錄；可用 `REGISTRATION_DB_PATH` 指定**絕對路徑**，供測試與本機隔離使用。路徑設定在開啟資料庫前檢查，不接受空值或相對路徑。`.gitignore` 排除預設資料檔及 SQLite 附屬檔；測試以作業系統暫存目錄放置獨立資料檔。另一方案是第三方 SQLite 套件，能避開內建模組的實驗性警告，但會新增安裝與版本維護成本。

### 3. 最小資料表與可重複初始化

建立 `registrations` 表：內部遞增 `sequence` 作為穩定建立順序，`id` 為既有 UUID 字串且唯一，`name`、`email`、`session_id`、`created_at` 均為非空文字。對外映射回 `{ id, name, email, sessionId, createdAt }`，不暴露 `sequence`。`add` 使用參數化 INSERT，只有提交成功後才回傳 `201`；`list` 以 `sequence ASC` 查詢，避免同一毫秒 `createdAt` 相同造成順序不穩。初始化採 `CREATE TABLE IF NOT EXISTS`，並使用 SQLite `user_version = 1` 記錄格式；版本不相容時明確拒絕啟動，不覆寫或靜默清空資料。此變更只有從無資料表到 v1 的初始化，沒有既有資料庫 migration。

### 4. 查詢仍限現有本機端點

`GET /api/registrations` 維持 `{ registrations: [...] }` 與完整記錄；前端不新增名單畫面。服務仍只綁定 `127.0.0.1`，保留精確 `FRONTEND_ORIGIN` 規則與既有 JSON 錯誤格式。資料庫讀寫失敗時 API 回傳不含個資的 `500`，不宣稱建立成功，也不輸出 SQL 參數或記錄內容。SQLite 檔含姓名與 Email，README 應說明僅供本機使用及刪除資料檔會移除報名資料。因沒有登入，不能將服務改為公開監聽或稱作正式名單服務。

## Risks / Trade-offs

- [Node.js 22 的 `node:sqlite` 仍屬實驗性功能] → 文件固定最低版本並在實作檢查相容性；若部署環境不支援，需另立依賴決策。
- [SQLite 檔含個資且 GET 無身分驗證] → 維持 loopback、本機用途與 Git 忽略規則，不新增公開頁面。
- [資料檔損毀、無寫入權限或版本不相容] → 啟動／請求回報明確失敗，不清空或覆寫既有資料；測試覆蓋可預期情境。
- [舊整合測試假設重啟清空，且測試可能污染本機資料] → 改以暫存 DB 路徑驗證重啟保留，測試完成後清理測試檔。
- [多行程同時寫入或大量資料] → 本地小規模示範使用 SQLite 的基本交易語義；不宣稱高併發或正式營運能力。

## Migration Plan

1. 加入 SQLite 資料邊界與 v1 表初始化，維持既有 HTTP 契約；首次啟動會建立空資料檔，舊記憶體報名無從遷移。
2. 調整 `server/api.test.mjs` 使用同一暫存資料檔跨兩次啟動，驗證新增、查詢順序、重啟保留、無效輸入不寫入及既有錯誤／CORS 行為。
3. 更新 `.gitignore` 與 `README.md` 的 Node 版本、資料檔路徑、重啟語義與本機查詢說明。

回退程式時，已寫入的 SQLite 檔保留供再啟用，不自動刪除；舊版記憶體實作不會讀取該檔。

## Open Questions

無阻塞問題。未來若要升級 SQLite schema，需另訂資料遷移與相容性策略。
