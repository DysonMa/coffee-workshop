# implementation-plan.md

This file defines the MVP execution order for coding agents. It does not restate the PRD or the tech stack; it turns them into an implementation sequence, validation path, and recovery plan.

## 1. 專案現況

- Repository phase: planning / initialization.
- Authoritative product sources: [memory-bank/product-requirement-document.md](memory-bank/product-requirement-document.md) and [memory-bank/tech-stack.md](memory-bank/tech-stack.md).
- Working rules source: [AGENTS.md](AGENTS.md).
- Human entry point: [README.md](README.md).
- Actual repository contents are docs only: `memory-bank/`, `README.md`, `AGENTS.md`, and no source tree yet.
- No `package.json`, lockfile, CI config, env example, runtime app, or test runner is currently present.
- No nested `AGENTS.md` exists, so the root `AGENTS.md` applies to the whole repository.

## 2. 已採用假設或待澄清事項

### 已採用的合理假設

- MVP remains a single frontend SPA with local/demo persistence, not a backend-first product.
- The first release validates one complete organizer-to-participant flow before any account, payment, public publishing, or collaboration work.
- `tech-stack.md` is a target architecture, not proof that every tool is already installed.
- The current repository state is the starting point for implementation; the first task must create the runnable project skeleton and scripts.

No blocking questions were identified after reading the current repository files.

### 待後續決策但不阻塞 MVP 的事項

- Exact route naming can shift as long as the organizer/edit/preview/participant/results flow stays intact.
- The exact number of seed demo events can be adjusted after the first usable vertical slice exists.
- Whether future persistence grows into a backend or stays local-only depends on validation results.
- Exact visual token names and theme presets can be tuned after the first editable event page exists.

## 3. MVP 目標與非範圍

### MVP 目標

- Let a small organizer create an event page with clear content and a branded visual style.
- Let the organizer preview the participant view before sharing.
- Let a participant submit a registration entry.
- Let the organizer inspect submitted registrations locally.
- Prove that the flow is faster and more useful than stitching together forms, docs, and spreadsheets.

### MVP 非範圍

- Accounts, permissions, and multi-user collaboration.
- Payments, refunds, invoices, and reconciliation.
- Public publishing, custom domains, and SEO.
- Cloud persistence, remote sync, and a database-backed admin system.
- Analytics, CRM, notifications, and automation.
- A fully generic page builder or drag-and-drop block editor.

## 4. 架構邊界與依賴方向

- Dependency direction should stay one-way: route or shell code -> feature modules -> shared schemas and utilities -> external adapters.
- Routes, UI shells, CLI entry points, background tasks, and adapters must stay thin.
- Business logic belongs in feature modules and shared domain helpers, not in page components or command wrappers.
- Do not create monolithic services, monolithic workflows, or mixed-responsibility shared modules.
- The projected source layout follows the tech stack guidance: `src/app`, `src/features/*`, `src/components/*`, `src/data`, `src/schemas`, `src/store`, `src/types`, and `src/test`.
- There is no backend or database in the current MVP, so schema/domain/persistence separation is limited to validation schemas, feature state, and local/demo storage boundaries.
- If persistent storage later becomes real, introduce storage DTOs and migrations only when that boundary actually exists.
- No external provider adapter is required in the initial MVP; if one is introduced later, keep it behind a narrow interface and keep business logic outside the adapter.

## 5. 分階段實作順序

### Phase 1: Foundation and shared contracts

1. Step 1: scaffold the runnable project and baseline scripts.
2. Step 2: define shared event and registration contracts, plus the local/demo storage boundary.

### Phase 2: First vertical slice of the core flow

3. Step 3: build the organizer editing surface with live preview wiring.
4. Step 4: build the participant-facing event page and registration submission flow.

### Phase 3: Results, persistence, and hardening

5. Step 5: build the organizer registration results view and refresh-safe local state recovery.
6. Step 6: add tests, E2E coverage, and error-handling hardening for the MVP flows.

## 6. MVP 工作包

### Step 1: 專案骨架與可執行腳手架

**成果**

Repository becomes runnable as a minimal SPA shell with the first install, dev, build, and quality entry points.

**範圍**

- Add the package manifest, lockfile, and basic project scripts.
- Add the application entry, root shell, and route scaffold needed to launch the app.
- Add the minimum global styling and placeholder state required to show the app is alive.
- Establish the baseline for linting, formatting, and type checking without embedding feature logic.

**依賴**

無。

**驗證**

- Repository command status: `Not available yet` at the current repository state.
- User flow verification: start the app and confirm that a blank but intentional shell renders instead of a dead page.
- Tests or static checks: introduce the scripts here, then use the newly added `npm install`, `npm run dev`, `npm run build`, `npm run lint`, and `npm run typecheck` entry points.
- Expected result: the repository can be installed, started, and built locally with a stable base for later feature work.

**完成與回復條件**

- DoD: the project has a runnable frontend skeleton and the basic toolchain scripts exist.
- Recovery: if script or config setup gets messy, reduce to the smallest runnable scaffold and keep one source of truth for app startup and build behavior.

### Step 2: 共享事件契約與本機資料邊界

**成果**

The app has a single shared data model for event drafts, theme settings, and registrations, and demo data can be loaded and recovered locally.

**範圍**

- Add validation schemas and shared types for the event draft and registration data.
- Add seed/demo event data that can drive the first user journey.
- Add a local/demo persistence boundary with a versioned storage envelope.
- Add recovery behavior for empty, stale, or corrupted local data.

**依賴**

Step 1.

**驗證**

- Repository command status: use the scripts introduced in Step 1; if Step 1 has not landed yet, keep this step blocked and mark the command as `Not available yet`.
- User flow verification: load a demo event, reload the page, and confirm the data rehydrates or falls back to a safe seed state.
- Tests or static checks: schema and storage boundary tests should pass under the app test runner introduced in Step 1.
- Expected result: one validated data contract drives the editor, preview, and registration flows without duplicating shapes in each screen.

**完成與回復條件**

- DoD: invalid payloads are rejected at the boundary, and the app can recover from missing or corrupted local data without crashing.
- Recovery: if persistence breaks, clear only the app-owned storage envelope and reseed from known-good demo data.

### Step 3: 主辦方編輯入口與即時預覽雛形

**成果**

An organizer can create or edit an event draft and see the preview react to the same data source.

**範圍**

- Add the organizer editing route and its feature module.
- Add the minimum set of editable fields needed to describe the event.
- Add limited style controls that visibly affect the preview without turning the UI into a full page builder.
- Connect the editor to the shared data contract so changes are reflected in preview without copy-paste state.

**依賴**

Steps 1 and 2.

**驗證**

- Repository command status: use `npm run dev` for interactive checks and `npm run typecheck` for contract safety once those scripts are available.
- User flow verification: create a draft, edit key fields, and confirm the preview updates from the same data source.
- Tests or static checks: add focused unit tests for draft transformation, field validation, and preview mapping.
- Expected result: the first organizer-facing vertical slice is visible and the data flow is observable end to end within the app shell.

**完成與回復條件**

- DoD: the organizer can change content and style and see the preview update without leaving the draft.
- Recovery: if preview and editor diverge, inspect the shared data contract and the transform layer first, not the UI copy.

### Step 4: 參加者活動頁與模擬報名

**成果**

A participant can open the event page, complete the registration form, and see a clear submission confirmation.

**範圍**

- Add the participant-facing event route.
- Add the registration form and submission validation.
- Add the success, failure, and confirmation states for the submission flow.
- Keep the participant page thin and let the shared contract own the business rules.

**依賴**

Steps 2 and 3.

**驗證**

- Repository command status: use the scripts introduced in Step 1; if they are still unavailable, complete Step 1 before proceeding.
- User flow verification: open the participant page from a drafted event and submit a registration successfully.
- Tests or static checks: add unit tests for registration validation and submission handling.
- Expected result: the core organizer-to-participant flow becomes a complete but minimal vertical slice.

**完成與回復條件**

- DoD: a registration can be submitted exactly once through the intended flow and the user sees a clear confirmation state.
- Recovery: if submission fails, prefer fixing validation or state handoff before touching page structure or copying.

### Step 5: 報名結果清單與刷新後回復

**成果**

The organizer can inspect submitted registrations, and the locally stored data survives a refresh within the supported scope.

**範圍**

- Add the registration results route and its organizer-facing view.
- Add list, empty, and summary states that reflect the submitted data clearly.
- Add refresh-safe rehydration and any needed recovery copy for local storage.
- Keep the results view read-focused and avoid embedding submission logic there.

**依賴**

Steps 2 and 4.

**驗證**

- Repository command status: use `npm run dev`, `npm run build`, and `npm run typecheck` once available from Step 1.
- User flow verification: submit a registration, open the results view, refresh the page, and confirm the data remains available or degrades gracefully.
- Tests or static checks: add persistence and read-model tests for results loading and refresh recovery.
- Expected result: organizers can verify that registration data is visible, stable, and understandable.

**完成與回復條件**

- DoD: results are readable, persistence is stable within the MVP boundary, and empty/error states are deliberate rather than accidental.
- Recovery: if result data disappears after refresh, inspect the storage envelope, version handling, and rehydration path first.

### Step 6: 測試、E2E 與錯誤體驗封板

**成果**

The MVP has stable quality gates around the core journey, and common failure modes are handled explicitly.

**範圍**

- Add focused unit coverage for schemas, storage, and data transforms.
- Add E2E coverage for the highest-value organizer and participant journeys.
- Add error handling, recovery copy, and minimal accessibility checks where the MVP flow depends on them.
- Sync any user-facing docs that describe the implemented flow, scripts, or recovery behavior.

**依賴**

Steps 1 through 5.

**驗證**

- Repository command status: `npm run lint`, `npm run typecheck`, `npm test`, and `npm run test:e2e` should be available by the time this step runs.
- User flow verification: the edited event, preview, registration, and results journey should work under test and under manual smoke check.
- Tests or static checks: run the highest-value unit and E2E suites, plus the repo lint and type check entry points.
- Expected result: the core MVP flows are protected against regressions and the app fails with understandable messages when something goes wrong.

**完成與回復條件**

- DoD: the MVP passes the agreed quality gates and no critical flow depends on manual-only verification.
- Recovery: if tests fail, fix the smallest root cause in the relevant layer instead of bypassing validation or removing the failing assertion.

## 7. 核心資料契約的導入順序

1. Event draft schema and organizer-editable content shape.
2. Theme / style settings shape that can be safely applied to the preview.
3. Registration form schema and participant submission payload.
4. Registration record / read model used by the results view.
5. Local storage envelope with version metadata and safe rehydration behavior.
6. Derived read models for preview and results, so the UI does not recompute core rules in multiple places.

Notes:

- Keep schema, domain, and persistence shapes separate only when the boundary is real.
- Until a backend exists, keep the split lightweight and local to validation, transformation, and storage.
- If a later persistence layer is added, migration logic should attach to the storage envelope instead of leaking into the UI.

## 8. 錯誤處理與回復原則

- Validate external or user-supplied input at the boundary before it can affect app state.
- Preserve the user’s draft when validation fails; do not wipe form data just to surface an error.
- Treat corrupted or stale local storage as recoverable app data, not a hard crash.
- Prefer safe fallback state plus visible recovery copy over silent failure.
- Do not disable schema checks, tests, or lint rules to keep the flow moving.
- Keep recovery behavior narrow: clear or reseed only the app-owned data envelope, not unrelated browser data.
- If a future external provider is added, fail closed at the adapter boundary and keep the feature module responsible for user-facing behavior.

## 9. 各階段 Definition of Done

### Phase 1 DoD

- The repository is runnable.
- Basic project scripts exist and work.
- Shared event and registration contracts exist.
- Local/demo data can be loaded and recovered safely.

### Phase 2 DoD

- An organizer can edit an event draft and see the preview update from the same data source.
- The first vertical slice is visible and observable without requiring a backend.

### Phase 3 DoD

- A participant can submit a registration.
- The organizer can inspect the registration results.
- Refresh-safe local recovery works within the MVP boundary.

### Phase 4 DoD

- The MVP has test coverage for the highest-value flows.
- E2E coverage exists for the core journey.
- Error states and recovery behavior are explicit.
- Commands, docs, and behavior stay aligned.

## 10. 風險與延後決策

### Risks

- Building too much abstraction too early could slow the first usable vertical slice.
- Local persistence may need a small version bump or reset path once the first real data shape settles.
- If the visual system is too generic, the product may not feel different from a plain form tool.
- If the first edit/preview split is unclear, the organizer flow may feel like two separate tools instead of one product.

### Deferred decisions

- Public publishing, custom domains, and SEO wait for validated demand.
- Accounts, collaboration, and permissions wait for a real multi-user need.
- Payments, refunds, and invoices wait for proof that the product deserves transaction support.
- Cloud sync and a database-backed backend wait until local/demo validation no longer answers the product question.
- AI assistance, notifications, analytics, and template marketplaces remain future directions only.

## 11. 第一個可執行任務

Create the runnable project skeleton first: introduce the package manifest, lockfile, app shell, and baseline scripts so the repository can move from docs-only state to an executable MVP base. That is the first task the next coding agent should pick up.
