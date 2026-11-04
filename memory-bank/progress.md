# progress.md

## Current phase

Planning / initialization with static workshop page prototype

## Current step

Step 4: 參加者活動頁與模擬報名（待驗證）

## Completed

- Step 1: 專案骨架與可執行腳手架
- Step 2: 共享事件契約與本機資料邊界
- Step 3: 主辦方編輯入口與即時預覽雛形

## In progress

- 第一版 Coffee Journey Studio 活動頁已完成，持續依內容文件與需求做局部修正。
- Session Carousel 已加入三種狀態：可報名、報名快結束、報名截止。
- Registration Form 已固定姓名、Email、報名場次三欄。

## Blocked

- 無

## Next

- Step 4: 參加者活動頁與模擬報名

## First-version static page scope

- `index.html`：Workshop、Offering、Session Carousel、FAQ、Registration 結構。
- `styles.css`：延續暖米色／白色／綠色階、12px 卡片與 50px 膠囊按鈕規則。
- `script.js`：Session Carousel 左右切換與前端報名確認訊息。
- `assets/content.md`：目前活動文字的內容來源；未提供的日期、地點、費用與名額以「待填寫」呈現。
- 報名截止場次的 CTA 為 disabled，並顯示截止原因。

## Verification log

- `npm install` succeeded and generated `package-lock.json`
- `npm run build` succeeded
- `npm run lint` succeeded
- `npm run typecheck` succeeded
- `npm test` succeeded with 5 files and 14 tests passing
- `npm run dev` is configured, but sandbox port binding returned `EPERM` on `127.0.0.1:5173`, so runtime browser verification is still pending
- User confirmed local testing passed outside the sandbox
- Step 2 verification completed after user smoke testing
- Step 3 automated checks completed locally with build, lint, typecheck, and unit tests passing; browser verification is pending
- Step 4 automated checks completed locally with build, lint, typecheck, and unit tests passing; browser verification is pending
- Step 4 visual theme update switched the app to a white/light presentation; browser verification is pending
- Static page verification: `node --check script.js` passed.
- Static page verification: all image paths referenced by `index.html` were checked and exist under `assets/pictures/`.
- Static page verification: Session status and CTA checks passed for 可報名、報名快結束、報名截止三種狀態。
- Static page verification: Registration Form checks passed for 姓名、Email、報名場次三個欄位。
- No npm/build/lint/test command was run for the static page because this workspace still has no `package.json` or supported scripts in the actual file tree.
