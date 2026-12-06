---
name: safe-publish
description: Audit a repository for public-release risks before commit, GitHub publication, or deployment, including secrets, Git diffs, static-site behavior, paths, dependencies, and form limitations.
---

# Safe Publish

Use this skill when reviewing whether a repository is safe and ready to commit, publish to public GitHub, or deploy. The default audit is read-only.

## Safety boundary

- Do not run `git commit`, `git push`, deployment commands, release commands, or destructive Git operations during the audit.
- Before each commit, push, or deployment operation, obtain an explicit, current confirmation that names the exact operation and target (for example, branch, remote, or environment). Confirmation for one operation does not authorize another.
- Do not print suspected secrets, personal data, or full credential-like values. Report only the file path, line, type of finding, and redacted evidence.
- Do not install scanners or dependencies merely to complete the audit. If a useful tool is unavailable, report the limitation and continue with safe local checks.

## Audit workflow

1. Read the applicable `AGENTS.md` before repository-specific work. Identify the repository root and determine whether Git is initialized.
2. Inspect `git status --short`, staged and unstaged diffs, tracked files, branches, tags, and remotes. Review relevant history because removed secrets remain exposed in public Git history.
3. Check for sensitive material in filenames and content: `.env` files, credentials, private keys, API keys, tokens, JWTs, connection strings, authorization headers, personal data, and secret-bearing URLs. Scan tracked history when available. Avoid treating documentation that merely says “API key” as a finding.
4. Identify the real application entrypoint. For static sites, inspect `index.html`, linked CSS/JS, asset references, and verify referenced local paths exist. For package-based sites, inspect manifest scripts, lockfiles, build output expectations, and runtime dependencies. Distinguish documented plans from files that actually exist.
5. Inspect integrations and browser behavior: external URLs, API calls, analytics, storage, cookies, payment providers, and environment/configuration access. Identify whether any value would be exposed in client-side code.
6. Inspect every form relevant to the public page. Check required fields, validation, submit handlers, `action`/`method`, persistence, network requests, success messaging, disabled or unavailable options, and whether the form is a real submission or a local demo. Flag wording that could mislead users about data collection.
7. Check public-repository hygiene: `.gitignore`, README, license status, internal instructions/planning files, editor metadata, generated artifacts, asset provenance/licensing, and any files not intended for public distribution.
8. Run only existing, relevant checks. Suitable read-only checks include syntax validation, `git diff --check`, path checks, and a local static smoke test when the environment permits. Do not claim a check passed when the required tool or server capability is unavailable.

## Report format

Lead with a verdict: `Ready`, `Ready with conditions`, or `Not ready`. Then provide:

- a concise findings table with severity, evidence path, impact, and recommendation;
- separate confirmations for secrets, external APIs/dependencies, entrypoint and paths, forms, and Git/public hygiene;
- known limitations or checks that could not run;
- one to three conventional commit message suggestions, clearly labeled as suggestions.

Prioritize concrete blockers over speculative concerns. If no secrets are found, say that this is the result of the performed checks, not a guarantee that every possible encoding or visual asset was inspected.

## Fixes and release handoff

If the user asks to fix findings, make only the requested, reversible repository changes and re-run the relevant audit. Stop before commit, push, or deployment and show the exact next command that would be run. Ask for confirmation immediately before that command; never infer approval from an earlier request to audit or fix.
