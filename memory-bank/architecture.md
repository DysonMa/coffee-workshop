# architecture.md

## Repository Snapshot

- Repository is still in the planning / initialization phase, and Step 4 is implemented but awaiting user verification.
- The repository currently contains:
  - documentation and planning files
  - a package manifest and lockfile
  - a `src/` application shell and feature modules for editor and registration flows
- There is now a shared contract and local/demo storage boundary in runtime code.
- There is still no CI config or E2E suite, and the remaining product work is limited to results, hardening, and broader test coverage.

## High-Level Architecture Principles

- The product is planned as a single frontend SPA.
- The MVP stays local/demo first and does not require a backend, database, or external provider integration yet.
- Feature code should remain small and bounded to the user flow it serves.
- Route shells, UI shells, and adapters should stay thin; business logic belongs in feature modules and shared validation or transformation layers.
- Shared code should be introduced only when there is real reuse.

## Planned Architecture

- Planned application shape follows the tech-stack guidance:
  - app shell and routing under `src/app`
  - feature modules under `src/features/*`
  - reusable UI under `src/components/*`
  - local/demo data access under `src/data`
  - validation contracts under `src/schemas`
  - cross-flow state under `src/store`
  - shared types under `src/types`
  - test support under `src/test`
- Planned routing and screen split cover organizer editing, preview, participant registration, and registration results.
- Planned local/demo persistence uses a versioned storage boundary rather than a backend or ORM.

## Implemented Architecture

- Implemented at the documentation layer:
  - product requirements in `memory-bank/product-requirement-document.md`
  - technical direction in `memory-bank/tech-stack.md`
  - execution order in `memory-bank/implementation-plan.md`
  - agent rules in `AGENTS.md`
  - human overview in `README.md`
- Implemented in runtime code:
  - a Vite-powered React entry shell
  - TypeScript and lint/format baseline scripts
  - a routed editor shell with a 404 fallback
  - global styling for the scaffold and editor shells
- shared validation schemas for event drafts, registrations, themes, and workspace snapshots
- a versioned local/demo storage boundary with safe reseed and recovery behavior
- a demo workspace shown in the landing page shell to surface seed/hydrate/recover states
- an organizer editing surface with live preview, route wrapping, and zh-TW UI copy
- a participant-facing event page with a local registration flow and confirmation state
- the organizer and participant screens now use a white/light visual presentation
- feature modules for editor, preview, route bootstrap, and registration flow
- Step 1 verification completed with install, build, lint, and typecheck passing locally.
- Step 2 automated checks completed with install, build, lint, typecheck, and unit tests passing locally.
- Step 2 manual smoke verification completed outside the sandbox.
- Step 3 automated checks completed with install, build, lint, typecheck, and unit tests passing locally.
- Step 3 browser verification completed after user confirmation.
- Step 4 automated checks completed with install, build, lint, typecheck, and unit tests passing locally.
- Step 4 browser verification is pending user confirmation.
- Step 4 visual refresh now uses a white/light presentation across the app; browser verification is pending.

## Current working artifact

- The current workspace also contains a static first-version workshop page outside the planned `src/` application tree: `index.html`, `styles.css`, `script.js`, and `assets/pictures/`.
- This static page is intentionally buildless and can be opened directly in a browser. It is a presentation／simulation artifact, not evidence that the planned React/Vite SPA, local storage boundary, or backend integration is implemented in this workspace.
- Its current interaction scope is limited to anchor navigation, Session Carousel scrolling, FAQ disclosure, and local-only Registration Form confirmation.
- It does not implement payments, add-ons, certificate walls, backend persistence, real-time reservations, or notifications.

## Allowed Dependency Direction

- route or shell code -> feature modules -> shared schemas and utilities -> external adapters
- UI components may depend on shared primitives, but not on future persistence or provider-specific details
- external adapters should be the outermost boundary if they are introduced later

## Adopted Planning Decisions

- MVP scope is limited to branded event creation, preview, simulated registration, and local registration results.
- Authentication, payments, cloud sync, public publishing, analytics, and collaboration are deferred.
- The first implementation step is to create the runnable project skeleton and baseline scripts.
- The first vertical slice should flow through a shared event contract before any broader abstractions are introduced.

## Not Yet Implemented

- Organizer registration results view
- Automated test coverage beyond static build/lint/typecheck checks
- Any CI pipeline
- Any environment variable or secrets workflow

## Planned vs Implemented

- Planned:
  - SPA source tree
  - feature modules
  - shared validation and local data boundaries
  - preview and registration flows
- Implemented:
  - repository-level documentation and planning artifacts
  - package manifest, lockfile, and baseline tooling
  - React/Vite shell and initial route placeholder
  - shared schemas, demo seed data, and storage boundary helpers
  - organizer editing surface with live preview and localized UI copy
  - participant-facing registration page and submission flow
