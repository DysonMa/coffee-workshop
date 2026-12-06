# AGENTS.md

## 專案定位與現況

- 產品：活動展示與工作坊報名平台，服務獨立講師、小型主辦方與地方品牌。
- 目標：快速建立具品牌感的活動頁，串起預覽、模擬報名與結果查看。
- 目前已有靜態活動頁、本機 Node.js／SQLite 報名 API、已部署的 Cloudflare Worker／D1 API 與本機管理員查看頁；其他平台功能仍屬規劃。
- 已有供 Playwright E2E 使用的 `package.json` 與 lockfile；尚無 CI。已有 `.env.example` 與 Node.js 前端、API 整合檢查。
- 此目錄目前已初始化 Git；使用 Git 指令前仍須確認環境。
- 文件中的已完成敘述不是實作證據；功能與命令須以實際檔案確認。

## 文件導航與閱讀順序

1. 產品目標與範圍：[PRD](memory-bank/product-requirement-document.md)。
2. 技術選擇與取捨：[技術棧](memory-bank/tech-stack.md)。
3. 工作切分與驗證目標：[實作計畫](memory-bank/implementation-plan.md)。
4. 架構參考：[架構紀錄](memory-bank/architecture.md)。
5. 視覺參考：[設計系統](memory-bank/design-system.md)。
6. 進度參考：[進度紀錄](memory-bank/progress.md)。
7. 人類讀者入口：[README](README.md)。

架構與進度紀錄對 React/Vite、scripts 及測試的完成敘述沒有對應檔案。
實作計畫也提及文件狀態與路徑；引用前應確認，不可直接沿用其完成宣告。
設計系統為 Starbucks 風格參考，與進度記錄的白色主題存在落差；實作前確認視覺方向。
PRD 中影片生成的問題仍待釐清，不屬於已確認的活動平台 MVP。

## 目前第一版活動頁實際狀態（2026-10-29）

- 工作區目前已有靜態活動頁：`index.html`、`styles.css`、`script.js`。完整報名流程須以 `node frontend/server.mjs` 提供頁面，不直接以 `file://` 開啟 `index.html`。
- 頁面素材位於 `assets/pictures/`，內容依 `assets/content.md`；修改活動頁時優先使用既有素材與已確認內容，不自行補造日期、地點、費用、名額或講師／學員心得。
- 第一版頁面語言使用 `Coffee Journey Studio`、`Workshop`、`Offering`、`Session`、`Registration` 與 `FAQ`。
- `Session` 以 Carousel + Card 呈現；每張場次卡必須包含日期、剩餘名額與報名狀態 Badge。可報名與報名快結束保留 CTA；報名截止必須停用 CTA 並說明截止原因。
- `Registration Form` 必須保留姓名、Email、報名場次三個欄位。表單目前透過 Worker API 提交並保存至遠端測試 D1；本機 Node.js API 仍可獨立保存至本機 SQLite。不加入付款、加購或即時預訂。
- 日期、地點、費用、名額等內容文件未提供時，顯示「待填寫」或清楚的資料待補說明，不以看似真實的示範值掩蓋缺資料。
- 目前靜態頁不代表預定的 React/Vite SPA 已完成；若要轉換技術架構，須先確認任務範圍，不可將靜態頁狀態誤記為既有 SPA runtime。

## MVP 範圍與非目標

- Planned：活動內容編輯、有限品牌樣式、預覽、簡化表單、模擬報名與結果。
- Planned：以示範資料及本機保存串接完整主辦方到參加者流程。
- 模擬發布只代表可展示狀態，不保證公開網址或正式營運能力。
- 非目標：正式帳號、雲端同步、真實金流、公開發布、SEO 與多人協作。
- 非目標：完整頁面編輯器、複雜表單引擎、通知、CRM 與分析平台。

## 實際目錄與責任

- 根目錄：`AGENTS.md` 提供全域規則，`README.md` 提供專案入口。
- `memory-bank/`：產品、技術、設計、架構、實作計畫與進度文件。
- `frontend/server.mjs`：只提供活動頁與圖片的本機靜態服務。
- `server/`：本機 Node.js HTTP JSON API、輸入驗證、管理員認證與 SQLite 資料邊界；目前沒有第三方執行期依賴。
- `worker/`：已部署的 Cloudflare Worker API，透過 D1 Binding 存取同一遠端測試資料庫。
- 目前無局部 `AGENTS.md`；不為空目錄或少量文件另建規則。
- 日後僅在重要子目錄有明顯不同規則時，考慮新增局部 `AGENTS.md`。

## 架構邊界（Planned）

- 預定為純前端 SPA；React、TypeScript、Vite 等均尚未安裝或設定。
- 完整技術與建議目錄見技術棧文件；其中 `src/` 結構目前尚不存在。
- 建立骨架後，業務規則放在對應功能模組的小型函式或 hooks。
- route、UI、CLI、worker、background task 與外部 API adapter 只負責入口及協調。
- 禁止上述入口承載完整業務邏輯；目前已有 Worker API 入口，本機 HTTP API 入口亦只負責協調，CLI 與其他外部 API 尚未建立。
- 預定依賴：入口／UI → 功能邏輯 → 共享契約及窄資料介面；禁止反向依賴。
- 本機儲存實作封裝在資料邊界，UI 不直接散佈 `localStorage` 操作。
- 共用模組只抽取實際重用且責任一致的部分，避免萬用工具集合。
- 禁止單體巨文件、巨型 service、巨型 workflow、巨型 prompt 與責任混雜的共用模組。

## Schema、版本與設定

- 目前有工作坊報名的基本驗證、本地 SQLite v1 資料表及相同結構的遠端測試 D1 migration；沒有 ORM。
- 本機 SQLite 資料表首次啟動時初始化；D1 報名與管理員 session 資料表由 migration 建立，不由 API 啟動時重建或清空。
- 實作時以驗證 schema 推導共享型別，功能模型只涵蓋 MVP 所需資料。
- 本機保存建立後，僅在儲存格式與功能模型實際不同時分離 persistence model。
- SQLite 報名資料使用簡單版本號；格式不相容時拒絕啟動，須由使用者自行處理資料檔。
- 復原只處理本應用資料；勿清除其他瀏覽器儲存內容。
- 測試套件版本已在 npm manifest 明訂；更新依賴時同步維護 lockfile。
- 設定變更應同步更新範例及文件，範例只放非敏感預設值或佔位值。
- 前端設定會公開；secrets、正式憑證及私密 API keys 不可放入前端或版本控制。

## 命令與驗證現況

- 前端可用 `node frontend/server.mjs` 啟動；後端可用 `node server/index.mjs` 另行啟動。
- `node --check script.js`、`node --check frontend/server.mjs` 與 `node --check server/index.mjs` 可檢查 JavaScript 語法。
- `node --test frontend/server.test.mjs` 與 `node --test server/api.test.mjs` 可執行整合檢查。
- `node --test server/registration-store.test.mjs` 可執行 SQLite 資料層檢查。
- `node --test server/admin-auth.test.mjs server/admin-routes.test.mjs` 可執行不需監聽埠的管理員認證與路由檢查。
- `npm ci`、`npx playwright install chromium` 與 `npm run test:e2e` 可安裝並執行本機瀏覽器測試；前端 Worker 請求會由測試攔截，獨立的本機 API 測試使用暫存 SQLite 檔。
- build、lint、format、typecheck 與 CI：`Not available yet`。
- ESLint、Prettier、Vitest 仍屬 Planned；Playwright 已可用於 E2E。
- Markdown lint 與 CI 尚未設定；新增設定後才記錄其真實入口。
- 可先用 `wc -l AGENTS.md README.md` 檢查文件長度，並核對相對連結。
- Git 初始化後才可用 `git diff --check`、`git diff` 與 `git status --short`。

## Mechanical Enforcement

目前沒有自動強制工具；以下規則需人工檢查，待腳本存在後再接入 CI。

### Always

- 修改前閱讀最近一層適用的 `AGENTS.md`，確認是否有局部規則。
- 先閱讀相關 PRD、技術文件與既有實作，區分規劃和實際功能。
- 保持模組小且責任單一，讓入口與展示層保持輕薄。
- 外部輸入必須先驗證，包括表單、URL、本機資料與未來 API 回應。
- 修改 schema 時同步檢查 migration、測試與文件；不適用項目明確說明。
- 只執行 repository 實際支援的命令，先核對設定檔及 scripts。
- 保持 MVP 範圍，不預先為長期願景建構架構。
- 修改聚焦任務範圍，完成後核對文件、程式與實際驗證結果。

### Never

- 把完整業務邏輯放進 route、UI、CLI、worker、background task 或 API adapter。
- 提交 secrets、API keys、`.env` 或正式憑證。
- 聲稱未執行的測試已通過，或將歷史紀錄當成當次驗證。
- 進行與任務無關的大量重構或格式化。
- 藉由停用驗證或測試掩蓋錯誤。

## 修復流程

1. 先閱讀錯誤訊息與失敗測試。
2. 找出最小根因。
3. 優先修正根因，不只繞過檢查。
4. 執行與修改範圍最接近且已存在的測試。
5. 再執行已設定的 lint、type check 或完整測試。
6. 無法通過或缺少檢查工具時，明確回報剩餘問題與限制。
7. 不得以跳過測試、停用規則或移除驗證掩蓋錯誤；例外須有充分理由並清楚說明。
