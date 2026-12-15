# NordBank QA Agents

## Overview

NordBank QA Agents is a learning lab that shows how AI agents work across the full QA process, on a simulated Danish bank.

## App Under Test

**NordBank** — Node.js + Express API, simple HTML front end, SQLite, Docker Compose. Synthetic data only. Amounts stored as integer øre, shown in Danish format (1.234,56 kr.).

## User Stories

- **NB-1 Login**: lock after 3 failed attempts; lock resets after 15 min.
- **NB-2 Internal transfer**: own accounts; amount > 0; max 2 decimals; no overdraft; daily limit 50.000 kr. (inclusivity deliberately unspecified).
- **NB-3 Add payee**: name + Danish IBAN (DK + 16 digits, mod-97); no duplicates.
- **NB-4 Pay a payee**: NB-2 amount rules; confirmation step before submit.
- **NB-5 Transaction history**: newest first; date filter; transfers appear on both accounts.

## Seeded Bugs

Switchable bugs for testing QA workflows:

- **B1** — float rounding
- **B2** — daily limit checked before adding current transfer
- **B3** — failed-login counter never resets
- **B4** — IBAN checksum not validated
- **B5** — transfer shown on sender only
- **B6** — double-click creates two payments

## QA Agents

Claude Code subagents, file-based hand-offs under `qa/`:

1. **qa-analyst**: story review → `questions.md`; then `risk-based-test-plan.md`
2. **test-designer**: test cases with boundary values + synthetic test data
3. **automation**: Playwright TypeScript API + UI tests; runs them; never edits app
4. **defect-reporter**: triage failures, Jira bugs, re-verify/close, test summary

### Human Gates

- Product Owner answers questions
- QA Lead approves plan + cases
- Developer fixes bugs
- Release owner makes go/no-go

## Project Components

- **Skills**: banking-test-rules, danish-iban (with script), playwright-conventions, jira-bug-report
- **Hooks**: guard paths, bash allowlist, compile check, output check, Jira audit log, session-start app check
- **Evals**: golden data in `evals/`, scripted scoring, eval-judge agent, 3 runs each

## Timeline

| Day | Focus |
|-----|-------|
| 1 | App setup |
| 2 | Bugs, stories, CLAUDE.md, hooks, Playwright, MCP |
| 3 | Agent 1 (qa-analyst) |
| 4 | Agent 2 (test-designer) |
| 5 | Agent 3 (automation) |
| 6 | Agent 4 (defect-reporter) — MVP |
| 7 | Orchestrator |
| 8 | Evals |
| 9 | CI |
| 10 | README and demo |
