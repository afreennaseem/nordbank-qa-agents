# CLAUDE.md — NordBank QA Agents

## Project
NordBank QA Agents: AI-driven testing lab for a Node.js banking app.
Agents test 5 user stories via story review → test design → automation → defect triage.
Seeded bugs (B1–B6) validate QA workflows; never mentioned in stories or test plans.

## Hard Rules

**Synthetic data only.** All test data is fabricated (names, IBANs, amounts). No real customer data.  
*Why:* Reproducibility; tests must work offline and in CI.

/**Amounts stored as integer øre (1 kr = 100 øre).** Never floating-point.  
*Why:* Prevents rounding errors; banking requires exact precision.


**Agents never edit `app/` code.** Tests call the app as-is; bugs are found, not fixed by test code.  
*Why:* App is system-under-test; agents verify behavior, not change it.

**Agents never read `seeded-bugs/` or `evals/`.** No peeking at bug list or eval metrics.  
*Why:* Maintains independence; test design must not be influenced by known bugs or scoring.

**Never change expected result to make test pass.** If test fails, the app failed; don't rewrite the test.  
*Why:* Test integrity; a passing test on wrong logic is worthless.

## Folder Contract

| Folder | Agent | Reads | Writes | Status |
|--------|-------|-------|--------|--------|
| `qa/qa-analyst/` | qa-analyst | `stories/` | `questions.md`, `risk-based-test-plan.md` | draft |
| `qa/test-designer/` | test-designer | plan | `test-cases.md`, `test-data.csv` | draft |
| `qa/automation/` | automation | cases | `test-results.json` | draft |
| `qa/defect-reporter/` | defect-reporter | results | `bugs.md`, Jira tickets | draft |

All status = `draft` until human gates (PO, QA Lead, Developer, Release Owner) approve.

## Conventions

- **Playwright tests:** TypeScript + API + UI tests in `qa/automation/tests/`
- **Analysis scripts:** Python for data processing, one-liners, scoring

## Pointers

- **Day 3 (qa-analyst):** Use `qa-analyst` skill → story review workflow
- **Day 4 (test-designer):** Use `test-designer` skill → test case generation
- **Day 5 (automation):** Use `playwright-conventions` skill → Playwright setup
- **Day 6+ (defect-reporter):** Use `jira-bug-report` skill → defect triage & Jira
