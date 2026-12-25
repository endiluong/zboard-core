---
schema: 1
zeview_version: 0.1.4
storage: committed
updated: 2026-12-25
---

# zboard-core Zeview profile

What Zeview needs to know about this project. Set up on 2026-12-25 after ZBoard's own profile, because the owner asked for Zeview here "like how zboard work". Repo facts cite their file; choices taken over from ZBoard say so.

## Project

- Repo: endiluong/zboard-core (public), default branch `main`
- Kind: library (four npm packages) with a small example web app
- Stack: TypeScript, npm workspaces (`package.json`), Node 22.13+; Vite and Vitest; React 18 and Vue 3 in the example (`example/package.json`)
- User-facing surfaces: the packages' public exports (`packages/*/src/index.ts`) and READMEs, which npm shows; the example pages `/react.html`, `/vue.html`, `/moodboard.html` (`example/`)
- Existing agent context: `CLAUDE.md`

## Local environment

- Runs on: Windows with WSL (Ubuntu); also on GitHub Actions `ubuntu-latest` (`.github/workflows/zeview.yml`, env `CI=true`)
- Targets Windows with WSL: yes (`CLAUDE.md`)
- Working copy for changes: a clone under `~/zv/`, never the owner's own `~/zboard-core`
- Browser for verify: headless Chromium via playwright-core, through `e2e/lib.mjs`
- Browser deps installed: yes in WSL; on CI the workflow installs them before Zeview starts
- Browser launch args: none (`npm run e2e` passes in WSL without them)
- Base port for verify instances: 3400
- Real-user e2e: not used
- Test data: made-up cards in the example itself; there is no server and no saved data
- Start, stop and health checks: see `verify.md`

## Checks

| id | command | blocks merge |
| --- | --- | --- |
| rules-types-unit | `npm run check` | yes |
| packages | `npm run test:pack` (needs the npm registry; compiles the READMEs' code) | yes |
| build | `npm run build && npm run build -w example` | yes |
| browser | `npm run e2e` (after the example's build; serves it on a free port of its own) | yes |

## Environments

| name | how it deploys | deploy control | Claude access |
| --- | --- | --- | --- |
| local | the Launch section of `verify.md` | n/a | full |
| ci | GitHub Actions runner, `.github/workflows/zeview.yml`; throwaway | workflow | full, unattended |
| npm | `npm run release` or the Release workflow (`RELEASING.md`) | the owner | read-only: never publish, never tag |

- nonprod_deploy_for_verify: never
- Secrets for nonprod: none

## Data and observability

- DB access: none
- Logs: `$RUN_DIR/app.log` of the run's own server
- Metrics: none

## Workflow

- Chosen proposal: A, least friction (as in ZBoard, 2026-12-25)
- When verify runs: once, when the writer thinks the change is done, before the PR opens. Depth follows the diff: `packages/` → all checks and the touched features; `example/`, `e2e/`, `media/` → build, browser and the touched features; docs only → `packages` (it compiles the READMEs' code).
- When fresh review runs: once per PR, after it opens, and again after a real finding was fixed. On CI: on every push to a PR labelled `zeview`, or by hand from the Actions tab (`.github/workflows/zeview.yml`). The job is red unless the latest commit has a posted review with no criticals.
- Review models: inherit
- PR flow: one PR per change. `main` takes a PR only after the checks "Tests" and "Owner approval"; the owner approves.
- Other tools in the loop: GitHub Actions (`check.yml`)

## Verify budget

- fix_attempts: 3
- flaky_retry: 1
- quarantine_after_flaky_runs: 2
- restore_after_clean_runs: 10

## Evidence

- Media: branch (Zeview's `zeview-upload.sh` to the orphan branch `zeview-evidence`)
- Repo visibility: public, so the screenshots are public too. They show only the example's made-up cards.
- Public media OK: yes, the example's made-up cards only (taken over from ZBoard's rule, 2026-12-25). Only the owner changes this line.

## Merge policy

The user merges or approves every PR. Earned autonomy arrives in v3; until then this section stays as is.

- Autonomy bar (placeholder): at least 30 Claude PRs of a change type with a change failure rate under 5%; one regression of that type revokes it.

## Setup phases

| phase | status | date |
| --- | --- | --- |
| 1 Discover | done | 2026-12-25 |
| 2 Confirm | taken over from ZBoard | 2026-12-25 |
| Principles | not yet: the owner corrects the drafts (`/zeview:setup principles`) | |
| 3 Propose | taken over from ZBoard | 2026-12-25 |
| 4 Environments: local | done | 2026-12-25 |
| 4 Environments: deploy targets | later (v2) | |
| 5 Reference skills | later (v2) | |
| 6 Automation and CI | review on CI by hand-written workflow (`.github/workflows/zeview.yml`); Zeview's own CI support is v3 | 2026-12-25 |

## Open gaps

- PRODUCT, DESIGN and SECURITY docs are missing, so reviews warn about them.
