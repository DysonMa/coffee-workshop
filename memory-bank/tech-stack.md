# 技術棧建議：活動展示與工作坊報名平台

> 文件階段：產品探索／第一版 MVP  
> 對應文件：`product-requirement-document.md`  
> 決策原則：以最少技術複雜度完成可操作、可測試、容易修改的端到端體驗，不提前為帳號、金流、多人協作或大規模營運建立架構。

## 1. 建議摘要

第一版建議建立為一個**純前端單頁應用程式（SPA）**：

- **語言**：TypeScript
- **UI 框架**：React
- **建置工具**：Vite
- **樣式系統**：Tailwind CSS
- **基礎元件**：shadcn/ui，僅加入實際使用的元件
- **表單管理**：React Hook Form
- **資料驗證**：Zod
- **應用狀態與本機保存**：React 內建狀態為主；跨流程資料使用 Zustand + persist
- **路由**：React Router，僅建立核心頁面所需路由
- **單元與邏輯測試**：Vitest
- **關鍵流程測試**：Playwright
- **程式碼品質**：ESLint、Prettier、TypeScript strict mode
- **套件管理**：npm

這套組合能支援 PRD 中的活動建立、樣式調整、活動頁預覽、模擬報名與報名結果，同時維持低部署需求與低後端負擔。

---

## 2. 為何選擇純前端 SPA

PRD 已明確將正式帳號、雲端持久化、公開發布、真實金流與多人協作排除於第一階段之外。此時引入全端框架、伺服器、資料庫或身分驗證，會增加設定、除錯與維護成本，卻不會明顯提升目前要驗證的核心價值。

純前端 SPA 已足以驗證：

1. 主辦方能否順利建立活動內容。
2. 有限的樣式選項是否能產生足夠的品牌感。
3. 編輯與預覽流程是否直覺。
4. 參加者能否完成模擬報名。
5. 主辦方是否能理解並使用報名結果頁。

### 暫時不選 Next.js 的原因

Next.js 適合需要伺服器渲染、SEO、公開內容頁、伺服器動作或全端資料存取的產品；這些目前都不是 MVP 的核心。第一版使用 Vite SPA，認知負擔與執行環境較單純。

當「活動頁需要正式公開分享與被搜尋引擎收錄」成為已驗證需求時，再評估是否轉向全端 React 框架或加入靜態生成能力。

---

## 3. 核心技術選擇

### 3.1 TypeScript

**用途**：所有產品程式碼、表單資料、活動內容與報名資料型別。

**選擇理由**：

- 編輯器能提前發現資料結構錯誤。
- 活動編輯器、預覽頁與報名結果可共用一致型別。
- 未來替換本機資料為 API 時，降低資料介面重構風險。

**使用原則**：

- 開啟 `strict` mode。
- 避免大量 `any`。
- 型別以目前 MVP 使用到的資料為限，不預先建立完整企業資料模型。

### 3.2 React

**用途**：建立活動編輯器、樣式控制、預覽頁、報名表單與名單畫面。

**選擇理由**：

- 適合元件化、互動密集的編輯與預覽體驗。
- 生態成熟，表單、可存取性與測試工具完整。
- 各產品模組可分開調整，但不需要建立複雜微前端或套件架構。

### 3.3 Vite

**用途**：本機開發、TypeScript 與 React 建置、正式靜態檔案輸出。

**選擇理由**：

- 專案初始化與設定簡單。
- 開發回饋快速。
- 適合不需要伺服器執行環境的 MVP。
- 與 Vitest、React、Tailwind CSS 的整合直接。

### 3.4 Tailwind CSS

**用途**：版面、響應式設計、活動模板與品牌樣式。

**選擇理由**：

- 適合快速探索多種視覺方向。
- 可用設計 token 管理顏色、圓角、間距與字體，而不必先建立完整設計系統。
- 元件樣式與頁面樣式容易一起迭代。

**使用原則**：

- 先定義少量語意化設計 token，例如背景、前景、主色、卡片、邊框與圓角。
- 活動模板透過有限的 theme 設定改變視覺，不允許任意 CSS 編輯。
- 不為所有未來品牌需求建立龐大的 token 系統。

### 3.5 shadcn/ui

**用途**：按鈕、輸入框、對話框、分頁、下拉選單、表格、提示訊息等基礎介面。

**選擇理由**：

- 元件程式碼會進入專案，可直接修改，不依賴封閉式 UI 套件抽象。
- 與 React、Vite、Tailwind CSS 相容。
- 能快速建立一致且具基本可存取性的介面。

**使用原則**：

- 僅加入已經需要的元件。
- 不把 shadcn/ui 視為完整設計系統。
- 活動展示頁的視覺元件可自行設計，後台操作元件優先沿用基礎元件。

### 3.6 React Hook Form + Zod

**用途**：活動內容表單、報名欄位設定、參加者報名表單及輸入驗證。

**選擇理由**：

- React Hook Form 適合處理多欄位、分段與動態欄位表單。
- Zod 可集中描述目前需要的輸入規則，並提供 TypeScript 型別推導。
- 同一份驗證規則可用於輸入、載入本機資料與測試資料。

**使用原則**：

- 只驗證會影響核心流程與畫面正確性的內容。
- 錯誤訊息以使用者理解為主。
- 不提前定義複雜條件式表單引擎。

### 3.7 Zustand + persist

**用途**：在建立活動、預覽、模擬報名與查看結果之間共享資料，並透過 `localStorage` 保留展示狀態。

**選擇理由**：

- API 小，適合中小型前端狀態。
- persist middleware 可直接支援頁面重新整理後保留資料。
- 比 Redux 類方案更適合目前規模。

**使用界線**：

- 元件內短暫狀態仍使用 React 內建狀態。
- Zustand 僅保存跨頁面需要的活動草稿、樣式設定與模擬報名資料。
- 不把所有 UI 狀態放入全域 store。
- 資料加入簡單版本號；若格式不相容，可清除舊的本機測試資料，不建立複雜 migration 系統。

### 3.8 React Router

**用途**：區分建立、預覽、公開頁模擬、報名完成與報名結果等畫面。

建議第一版路由保持少量且語意清楚，例如：

- `/`：活動列表或開始畫面
- `/events/new` 或 `/events/:id/edit`：建立／編輯活動
- `/events/:id/preview`：主辦方預覽
- `/e/:id`：參加者活動頁模擬
- `/events/:id/registrations`：報名結果

路由名稱可在設計流程確認後調整。第一版不建立複雜巢狀路由、權限守衛或伺服器路由規則。

---

## 4. 建議的資料策略

### MVP 資料來源

- 內建數個示範活動資料。
- 使用 `localStorage` 保存活動草稿、樣式與模擬報名紀錄。
- 圖片第一版可使用內建示範素材、外部圖片 URL，或暫時性的瀏覽器預覽；不承諾永久保存上傳檔案。

### 保留未來替換空間

畫面元件不直接到處呼叫 `localStorage`。建議透過少數資料操作函式或 repository 介面處理：

- 取得活動
- 儲存活動
- 提交報名
- 取得報名結果

第一版這些操作仍在瀏覽器內完成。未來若驗證需要正式後端，只替換資料實作，不需要先建立真正 API、ORM 或資料庫抽象層。

這是一個輕量邊界，而不是預先設計完整後端架構。

---

## 5. 測試與品質策略

### Vitest

用於快速測試：

- 活動資料轉換與預設值。
- Zod 驗證規則。
- 樣式設定如何轉換成頁面 theme。
- 本機資料存取函式。
- 不含大量互動的關鍵元件。

### Playwright

第一版只維護少數高價值端到端測試：

1. 建立活動並進入預覽。
2. 從活動頁完成模擬報名。
3. 主辦方在報名結果中看到新資料。
4. 重新整理後，必要的本機資料仍存在。

不追求每個畫面都有完整自動化測試。測試重點是避免核心展示流程在快速迭代中失效。

### 靜態品質檢查

每次提交前執行：

- TypeScript 型別檢查
- ESLint
- Vitest
- 核心流程穩定後加入 Playwright

Prettier 負責一致格式，避免團隊在排版規則上花費時間。

---

## 6. 建議的專案結構

保持功能導向，但不建立過度分層：

```text
src/
  app/                 # 應用入口、路由與全域樣式
  features/
    event-editor/      # 活動內容與樣式編輯
    event-preview/     # 主辦方預覽
    registration/      # 參加者報名流程
    registration-list/ # 報名結果
  components/
    ui/                # shadcn/ui 與共用基礎元件
    event-page/        # 活動頁展示元件
  data/                # 本機資料操作與示範資料
  schemas/             # Zod schemas
  store/               # 少量跨流程 Zustand stores
  types/               # 真正跨模組共用的型別
  test/                # 測試共用設定與 fixtures
```

原則：

- 功能專屬元件放在對應 feature，不急著抽成共用元件。
- 同一段邏輯實際重複後再抽象。
- 避免一開始建立 `services`、`repositories`、`use-cases`、`domain` 等多層目錄，除非程式已出現明確需求。

---

## 7. 第一版不建議加入的技術

### 後端與資料層

暫不加入：

- Node.js API server
- Serverless functions
- PostgreSQL、MySQL、MongoDB
- Prisma、Drizzle 或其他 ORM
- Supabase、Firebase 或其他 Backend-as-a-Service
- Redis、訊息佇列、背景工作

原因：目前不需要正式持久化、登入、多人同步或外部整合。

### 架構與狀態工具

暫不加入：

- Redux Toolkit
- GraphQL
- React Query／TanStack Query
- 微前端
- monorepo
- event sourcing
- 複雜 domain-driven design 分層

當產品開始從遠端 API 讀寫資料時，再評估 TanStack Query；在此之前沒有必要。

### 內容與視覺編輯器

暫不加入：

- 任意拖放式頁面編輯器
- Rich-text page builder
- 可插拔 block editor framework
- 完整 Design System 套件站或 Storybook

第一版以固定內容區塊、有限模板與 theme 選項驗證品牌感。Storybook 可在共用元件數量與協作需求增加後再引入。

### 營運能力

暫不加入：

- 身分驗證 SDK
- 金流 SDK
- 郵件與簡訊 SDK
- 分析與行銷 SDK 大集合
- Feature flag 平台
- 完整可觀測性平台

若需要基本錯誤掌握，可先依測試與瀏覽器錯誤處理；等進入真實使用者測試或公開 beta，再選擇單一錯誤追蹤工具。

---

## 8. 建議開發順序

### 階段 1：可走通的靜態流程

- 建立核心路由與畫面骨架。
- 使用固定示範資料完成活動頁。
- 完成編輯、預覽、參加者頁與報名結果的切換。

### 階段 2：真實可編輯體驗

- 加入 React Hook Form 與 Zod。
- 讓內容與有限樣式設定即時反映在預覽。
- 建立 3 至 5 組代表性活動範例。

### 階段 3：本機端到端資料

- 加入 Zustand persist 或輕量資料存取層。
- 完成活動保存、模擬報名與報名結果更新。
- 處理空狀態、錯誤提示與重新開始。

### 階段 4：穩定核心驗證路徑

- 為資料邏輯與驗證加入 Vitest。
- 為建立活動、模擬報名與查看結果加入 Playwright。
- 進行行動裝置、鍵盤操作與基本可存取性檢查。

---

## 9. 何時才需要升級技術棧

以下情況經驗證後，再加入對應能力：

| 已驗證需求 | 再評估的技術能力 |
|---|---|
| 使用者需要跨裝置保存與多活動管理 | 正式後端、資料庫、帳號系統 |
| 活動頁需要真實公開網址與 SEO | SSR／SSG 或全端 React framework |
| 需要真實圖片永久保存 | 物件儲存服務與圖片處理 |
| 需要付款與退款 | 金流服務與後端 webhook |
| 需要確認信與活動提醒 | 郵件服務與背景任務 |
| 遠端資料讀寫與快取變多 | TanStack Query 等 server-state 工具 |
| 模板與元件數量顯著增加 | 更正式的 design system 與 Storybook |
| 多人同時編輯 | 權限模型、同步機制與衝突處理 |

升級原則是由已出現的使用需求推動，而不是由長期願景推動。

---

## 10. 最終建議

採用以下最小組合開始：

```text
React + TypeScript + Vite
Tailwind CSS + shadcn/ui
React Hook Form + Zod
Zustand persist + localStorage
React Router
Vitest + Playwright
ESLint + Prettier
```

其中 Zustand、React Router 與 Playwright 可在對應流程出現時逐步加入，不需要在建立第一個畫面前一次完成所有設定。

這套技術棧的重點不是支撐尚未驗證的完整活動平台，而是讓團隊快速產生可信、可操作、能反覆修改的 MVP；當帳號、公開發布、金流或正式資料保存成為真實需求時，再沿著明確邊界替換或增加能力。

---

## 11. 參考依據

- React 官方文件：https://react.dev/
- Vite 官方文件：https://vite.dev/guide/
- Tailwind CSS 官方文件：https://tailwindcss.com/docs/
- shadcn/ui Vite 安裝文件：https://ui.shadcn.com/docs/installation/vite
- React Hook Form 官方文件：https://react-hook-form.com/get-started
- Zod 官方文件：https://zod.dev/
- Zustand persist 官方文件：https://zustand.docs.pmnd.rs/reference/middlewares/persist
- Vitest 官方文件：https://vitest.dev/
- Playwright 官方文件：https://playwright.dev/docs/intro
