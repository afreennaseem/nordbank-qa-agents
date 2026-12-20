# NB-2: Internal Transfer — Risk-Based Test Plan

**Story:** NB-2 — Transfer funds between own accounts  
**Analyzed with:** banking-test-rules Core Rules (money as integer øre, Danish display format, boundary value testing)  
**PO QA:** Complete — all 13 questions answered (see NB-2.questions.md)

---

## 1. Scope

### In Scope
- Account selection workflow: view available accounts, select source, select destination, same-account rejection  
- Amount input validation: format (with/without thousands separator), decimal precision (max 2 places), micro-amounts, negative/zero rejection  
- Balance validation: transfer amount vs. available balance, boundary conditions  
- Daily limit enforcement: 50,000 kr inclusive boundary, cumulative same-day logic, retry after failure  
- Transfer execution: success path, immediate UI update, backend persistence, transaction history  
- Description field: optional, up to 140 characters, allowed character set (letters, digits, spaces, . , - /)  
- Timezone handling: daily limit resets at midnight Danish time (Europe/Copenhagen)  

### Out of Scope
- Pending transaction state (NordBank has no pending state)  
- Failed transfer recovery via backend retry logic (beyond user-initiated retry)  
- Multi-currency transfers (NordBank is single-currency)  
- Partial success scenarios (transfer succeeds for one account, fails for another)  
- Network-based failure recovery (resilience testing deferred)  

### Entry Criteria
- NB-2 user story reviewed and approved  
- PO answers collected (13 questions)  
- Test environment with seeded accounts and balances available  
- Accounts support both source and destination roles  

### Exit Criteria
- All test cases pass on the app as-is  
- Defects found are logged (not fixed by test code)  
- Coverage includes all 5 acceptance criteria (AC #3–#13)  

---

## 2. Risk Table by Story

| Criterion | Risk | Reasoning |
|-----------|------|-----------|
| **AC #3: Same Account Rejection** | M | Edge case; validation happens on UI selection (not on submit); low user impact if missed |
| **AC #4: Amount Format** | M | Multiple valid formats (with/without thousands separator); clear error for decimal-as-dot is specified |
| **AC #5: Amount Bounds** | H | Boundary values (0,01 kr, negatives, zero) block core flow; micro-amounts must succeed; negative/zero must fail—test affects logic coverage |
| **AC #6: Amount Precision & Input** | H | Rejection rule for >2 decimals is strict (no silent rounding); validation must reject precisely; affects all amount input paths |
| **AC #7: Balance Check** | H | Transfer must not exceed available balance; boundary condition (at-balance) is critical; balance check uses current state after settled transfers only |
| **AC #8: Daily Limit (Single Transfer)** | H | 50,000 kr boundary is inclusive (≤); boundary test at exactly 50,000 kr must succeed; failing this blocks core AC |
| **AC #8–#9: Daily Limit (Cumulative)** | H | Multiple transfers same day must cumulate; two 25,000 kr transfers must both succeed; a third over 50,000 kr must fail—affects limit logic coverage |
| **AC #9: Retry After Daily Limit Fail** | H | Failed transfer does not consume limit; user must be able to retry with smaller amount same day—critical for user experience |
| **AC #9: Timezone (Midnight Reset)** | M | Day resets at midnight Danish time, not UTC; affects multi-day test setup; timezone handling in timestamps is secondary (once time boundary is set correctly) |
| **AC #10: Balance Update (UI & Backend)** | H | Balances must update immediately on screen (no refresh needed); backend must store result; affects both UI and API assertion strategy |
| **AC #11: Description Field** | L | 140-char limit, allowed character set (letters, digits, spaces, . , - /); boundary at 140 chars; not on critical path |
| **AC #12: Transaction History** | M | Transfer must appear immediately in history with timestamp; immediate appearance is critical; timestamp accuracy is secondary |
| **AC #13: Success Criteria** | H | Transfer succeeds when all conditions met; covers happy path and all guard rails (account selection, amount, balance, limit) |

---

## 3. Test Level Strategy

### 3.1 API-Level Tests (Backend Validation)
**Focus:** Core logic, boundary conditions, state changes (money movement is accurate in øre)

**Test Cases:**
- **Amount validation at API:** Reject >2 decimals (e.g., 10,00 kr accepts; 10,001 kr rejects)  
- **Boundary: Micro-amount:** Transfer 0,01 kr (1 øre) succeeds if no other rule blocks  
- **Boundary: Zero/Negative:** Transfer 0,00 kr and -10,00 kr both reject  
- **Boundary: Daily limit at boundary:** Transfer exactly 50,000 kr succeeds; 50,000.01 kr fails  
- **Cumulative daily limit:** Two transfers of 25,000 kr same day both succeed (total = 50,000 kr); third transfer >0 kr fails  
- **Daily limit retry:** Transfer 50,000.01 kr fails; retry with 50,000 kr same day succeeds (failed attempt did not consume limit)  
- **Balance check at boundary:** Transfer exactly available balance succeeds; transfer available + 0,01 kr fails  
- **Same account rejection:** Attempt to set source = destination is rejected at selection (not form submit)  
- **Transaction persistence:** After successful transfer, transaction record is queryable via API with correct timestamp  

### 3.2 UI-Level Tests (User Interaction & Display)
**Focus:** Form behavior, error messaging, visual feedback, real-time updates

**Test Cases:**
- **Account selection:** User can view both source and destination account lists with correct balances  
- **Amount input format:** UI accepts "10.123,45 kr" (with separator) and "10123,45 kr" (without); rejects "1234.56" (dot as decimal)  
- **Amount input error:** >2 decimals rejected with clear error message; user can correct and retry  
- **Same account validation:** Error displayed when destination = source; submit button disabled  
- **Description field:** Input allows up to 140 characters; exceeding 140 rejects with error; special characters . , - / accepted  
- **Transfer success feedback:** UI shows confirmation message or updates balance immediately (no page refresh needed)  
- **Balance update on screen:** After transfer, both source and destination account balances reflect the change without refresh  
- **Transaction in history:** Transferred transaction appears in history immediately; shows correct timestamp, amount, and description  
- **Daily limit error:** When transfer exceeds daily limit, error message is clear and allows user to retry with lower amount  

### 3.3 Integration Tests (Cross-Component)
**Focus:** Account state consistency, multi-step flows, end-to-end scenarios

**Test Cases:**
- **Happy path:** User selects accounts, enters valid amount, adds description, submits; transfer succeeds; both account balances update immediately; transaction appears in history  
- **Daily limit cumulative (multi-step):** User transfers 25,000 kr at 09:00, then 25,000 kr at 20:00 same day; both succeed. Third transfer that would exceed 50,000 kr fails.  
- **Retry after limit failure:** User attempts transfer of 50,000.01 kr (fails); same day, retries with 50,000 kr (succeeds); first failed attempt confirmed not consumed  
- **Balance insufficient:** User transfers amount > available; API rejects; UI shows error; no account state change occurs  
- **Boundary: At available balance:** Transfer exactly available balance; succeeds; source account balance becomes 0 kr; destination updated  
- **Timezone boundary:** Set transfer at 23:59 on Day N (Danish time); execute transfer that uses Day N limit. Set transfer at 00:01 on Day N+1; daily limit counter resets  

---

## 4. Severity Definitions

For defect reporting (see NB-2-bugs.md and Jira tickets):

| Severity | Definition | Examples |
|----------|-----------|----------|
| **Critical** | Transfer does not complete or state inconsistency occurs; money is lost, duplicated, or moved to wrong account | Backend accepts transfer but history shows wrong amount; source and destination balances don't match after transfer; transfer succeeds but doesn't appear in history |
| **High** | Core acceptance criterion fails; defect blocks user workflow | Daily limit boundary test fails (50,000 kr rejected when should succeed); same-account validation missing; balance check not enforced; >2 decimals not rejected |
| **Medium** | Edge case or display issue; feature partially works | Amount validation accepts wrong format (decimal dot not rejected); description field accepts >140 chars; timezone reset not at midnight Danish time; transaction timestamp missing |
| **Low** | UI polish, non-blocking cosmetic issue | Error message text unclear; balance display misaligned; history sort order inconsistent with spec |

---

## 5. Test Data Requirements

### Accounts
- **Account A:** Starting balance 100,000 kr (10,000,000 øre)  
- **Account B:** Starting balance 50,000 kr (5,000,000 øre)  
- **Account C:** Starting balance 0 kr (for edge case testing)  

### Test Amounts (in øre for precision)
- Micro-amount: 1 øre (0,01 kr)  
- Minimum non-zero: 100 øre (1,00 kr)  
- Boundary (at limit): 5,000,000 øre (50,000 kr)  
- Over-limit: 5,000,001 øre (50,000.01 kr)  
- Exceeds balance: 15,000,000 øre (150,000 kr against Account A)  

### Descriptions
- Empty string (optional field)  
- 140 characters (boundary)  
- 141 characters (over-limit, should reject)  
- Valid special chars: "Rent-payment, Apt.1/B"  

---

## 6. Acceptance Criteria Coverage Map

| AC # | Criterion | Test Cases | Risk |
|------|-----------|-----------|------|
| AC #3 | Same account rejection | UI: same-account validation; API: same-account rejection | M |
| AC #4 | Amount format (with/without thousands separator) | UI: format input; API: format validation | M |
| AC #5 | Amount bounds (micro, negative, zero) | API: micro-amount 0,01 kr succeeds; negative/zero rejected | H |
| AC #6 | Amount precision (max 2 decimals) | API & UI: >2 decimals rejected, not truncated | H |
| AC #7 | Balance check | API: boundary at available balance; transfer >balance fails | H |
| AC #8 | Daily limit (single transfer boundary) | API: exactly 50,000 kr succeeds; 50,000.01 kr fails | H |
| AC #8–#9 | Daily limit (cumulative, timezone) | API: cumulative same-day logic; timezone at Europe/Copenhagen | H |
| AC #9 | Retry after limit fail | API: failed transfer doesn't consume limit; retry succeeds | H |
| AC #10 | Immediate balance update (UI & backend) | UI & API: balances update immediately without refresh | H |
| AC #11 | Description field | UI: 140-char limit, allowed char set | L |
| AC #12 | Transaction in history | UI & API: transfer appears immediately with timestamp | M |
| AC #13 | Success & persistence | Integration: happy path end-to-end | H |

---

## 7. Notes on PO Clarifications Applied

- **Q1 (Boundary inclusive):** Daily limit is ≤ 50,000 kr; test must verify exactly 50,000 kr succeeds  
- **Q2 (Timezone):** Midnight reset is Europe/Copenhagen; test setup must use Danish local time, not UTC  
- **Q4 (Precision rejection):** >2 decimals are rejected (not rounded/truncated); silent changes to money are unacceptable  
- **Q5 (Failed transfer & retry):** Failed transfer does not consume limit; user can retry same day with lower amount  
- **Q7 (Micro-amount):** 0,01 kr transfers are valid if no other rule blocks  
- **Q13 (Cumulative limit):** Two 25,000 kr transfers same day both succeed because total = 50,000 kr (at boundary)  

---

**Status:** draft

Next Step: Test-Designer will create detailed test cases at `qa/02-design/NB-2-test-cases.md` and seed test data at `qa/02-design/NB-2-test-data.csv`
