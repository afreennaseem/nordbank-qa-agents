# NB-2: Internal Transfer — STEP 1 Gaps Analysis

**Analyzed with:** banking-test-rules Core Rules (money as integer øre, Danish display format, boundary value testing)

## Open Questions for PO

| ID | Criterion | Question | Why it matters | Risk | Answer |
|---|---|---|---|---|---|
| Q1 | AC #8–#9 | Is the 50.000 kr daily limit **inclusive** (≤) or **exclusive** (<)? In other words, does a transfer of exactly 50.000,00 kr succeed or fail? | Determines boundary test cases per banking-test-rules (at-limit: 50.000,00 kr); affects whether NB-2.1 passes or fails | H | The limit is inclusive. A transfer of exactly 50.000,00 kr succeeds. |
| Q2 | AC #8–#9 | "Daily limit" — does the day reset at **midnight in UTC** or in the **customer's local timezone**? | Affects test setup for multi-day scenarios; determines timestamp precision needed in øre-based transaction records | H | The day resets at midnight Danish time (Europe/Copenhagen). Timestamps are stored with their timezone. |
| Q3 | AC #4, #6 | For amount input, does the UI accept **both formats**? (a) with thousands separators: `10.123,45 kr`, (b) without: `10123,45 kr` | Affects test cases for valid input formats; boundary testing includes mid-range amounts like 10.555,00 kr | M | Both 10.123,45 kr and 10123,45 kr are accepted. A dot used as the decimal separator (1234.56) is rejected with a clear message. |
| Q4 | AC #6 | When a user enters an amount with **more than 2 decimals** (e.g., `1.234,567`), is it **rejected**, **truncated**, or **rounded**? | AC #6 says "max 2 decimal places (øre precision)" — but how does input validation work? Affects test expectations for precision errors | H | An amount with more than 2 decimals is rejected with an error. It is not rounded or truncated, because silent changes to money are not acceptable. |
| Q5 | AC #9 | When a transfer is **rejected due to daily limit**, does the failed attempt **consume part of the daily limit** or does the limit remain unchanged for a retry? | If a user tries 50.000,01 kr and it fails, can they retry with 50.000,00 kr the same day? | H | A transfer rejected for the daily limit does not use up the limit. The customer can retry with a smaller amount the same day. |
| Q6 | AC #5–#6 | Should the UI accept **negative amounts** (e.g., `-10,00 kr`)? Per boundary testing, negative values should error. | Per banking-test-rules boundary testing: "-10 (error case)". Do you want this tested? | M | Negative amounts and zero are rejected with an error. |
| Q7 | AC #5 | For the **minimum non-zero amount**, can users transfer `0,01 kr` (1 øre)? Per boundary testing, micro-amounts should succeed if no other limit applies. | Per banking-test-rules boundary testing: "Micro-amount: 0,01 kr (1 øre)". Is this a valid transfer? | M | 0,01 kr is a valid amount if no other rule blocks it. |
| Q8 | AC #7 | Does the "available balance" check account for **pending transactions** (transfers in flight) or only **settled balance**? | Affects concurrency test design; determines if balance check in øre is real-time or deferred | M | The balance check uses the current balance after all completed transfers. NordBank has no pending state, so pending transfers are out of scope. |
| Q9 | AC #11 | Is there a **length limit** on the transfer description field? Any **character restrictions** (alphanumeric only, special chars allowed, etc.)? | Boundary testing for description; affects test data setup | L | The description is at most 140 characters. Letters, digits, spaces and the characters . , - / are allowed. |
| Q10 | AC #13 | In "transfer appears in transaction history," does the transaction appear **immediately after submit**, or **after a page refresh**, or **after some backend processing delay**? | Determines assertion timing in UI tests; transaction records must include timestamp (per Technical Notes) | M | A successful transfer appears in the history immediately after submit. Each record stores a timestamp. |
| Q11 | AC #3 | When source and destination are set to the same account, is the error shown **on selection**, **on form submit**, or **both**? | Affects test flow; determines where validation error appears | L | If source and destination are the same account, the error appears when the account is selected, and submit is blocked. |
| Q12 | AC #10 | "Both accounts are updated immediately" — does this mean **UI updates** (page refresh needed?) or **backend state** (confirmed via API after transfer)? | Determines whether tests verify UI or backend; affects assertion strategy for account balance changes in øre | M | Balances update on screen without a page refresh, and the backend stores the same result. Tests check both. |
| Q13 | AC #8 | For cumulative daily limit: if a customer transfers 25.000,00 kr at 09:00, then 25.000,00 kr at 20:00 (same calendar day), does the second transfer **succeed or fail**? (This clarifies how "daily" is counted.) | Edge case for cumulative limit logic; affects test case setup for multi-transfer scenarios | H | Two transfers of 25.000,00 kr on the same day both succeed, because the total is exactly 50.000,00 kr. A third transfer that would take the total above 50.000,00 kr fails. |

---

## Next Step

✅ **All Answer cells completed by PO.**

Ready for STEP 2: QA Analyst will generate the full risk-based test plan at `qa/01-analysis/NB-2-test-plan.md`

---

**Status:** ✅ Complete — Ready for STEP 2
