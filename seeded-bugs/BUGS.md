# Seeded Bugs — NordBank QA Agents

6 intentional bugs embedded in the app for testing QA workflows. Control via `BUGS` environment variable.

## Running with Bugs

```bash
# No bugs (default)
npm start

# All bugs enabled
BUGS=all npm start

# Specific bugs
BUGS=B1,B4 npm start
BUGS=B3,B5 npm start

# Single bug
BUGS=B1 npm start
```

---

## B1 — Float Rounding

**Story:** NB-2 (Internal Transfer)  
**File:** [app/routes/transfers.js:38-44](../app/routes/transfers.js#L38-L44)  
**What:** Amount converted to floating-point instead of integer øre, causing rounding errors in balance calculations.

### Reproduce by Hand
1. Login as alice
2. Go to Transfer
3. Enter amount: `100,33` kr (100 kroner, 33 øre)
4. Submit transfer
5. Check balance: should lose more than 100,33 kr due to floating-point error
6. With bug off: balance drops exactly 100 kr 33 øre (integer øre)

**Expected:** Exact amount debited (100,33 kr)  
**Bug Behavior:** Rounding error in balance (floating-point arithmetic)

---

## B2 — Daily Limit Checked Before Adding Current Transfer

**Story:** NB-2 (Internal Transfer)  
**File:** [app/routes/transfers.js:68-76](../app/routes/transfers.js#L68-L76)  
**What:** Daily limit validation doesn't include the current transfer amount, allowing one more transfer than the 50,000 kr limit.

### Reproduce by Hand
1. Login as alice
2. Go to Transfer
3. Make transfers totaling exactly 50,000 kr (e.g., 25k + 25k)
4. Try a 3rd transfer of 1 kr
5. With bug ON: transfer succeeds (bypasses daily limit)
6. With bug OFF: rejected "Daily limit exceeded"

**Expected:** Reject if (total_today + current_amount) > 50,000 kr  
**Bug Behavior:** Only checks total_today > 50,000 kr (ignores current_amount)

---

## B3 — Failed-Login Counter Never Resets

**Story:** NB-1 (Login Lockout)  
**File:** [app/routes/auth.js:85-87](../app/routes/auth.js#L85-L87)  
**What:** Failed login attempts counter is not cleared after successful login, so if a user ever fails 3 times, they remain locked out even after waiting 15 minutes and succeeding.

### Reproduce by Hand
1. Login as alice@nordbank.test, fail password 3 times → Account locked for 15 min
2. Wait 15 minutes (or mock time)
3. Login with correct password → Success
4. With bug ON: Failed attempts counter still shows 3 (try again, locked immediately)
5. With bug OFF: Counter resets to 0 on successful login

**Expected:** DELETE failed_login_attempts on successful login  
**Bug Behavior:** Skip deletion; counter persists

---

## B4 — IBAN Checksum Not Validated

**Story:** NB-3 (Add Payee)  
**File:** [app/routes/payees.js:31-40](../app/routes/payees.js#L31-L40)  
**What:** IBAN format is validated (DK + 16 digits) but mod-97 checksum is not, allowing invalid IBANs like `DK5000400440116243571` (last digit wrong).

### Reproduce by Hand
1. Login as alice
2. Go to Payees → Add New Payee
3. Try IBAN: `DK5000000000000006` (checksum is VALID) → Works with both ON/OFF
4. Try IBAN: `DK5000000000000007` (checksum is INVALID; last digit wrong)
   - With bug ON (`BUGS=B4 npm start`): ✅ Payee added successfully (BUG!)
   - With bug OFF (`npm start`): ❌ "Invalid IBAN" error (correct)

**Expected:** Validate mod-97 checksum  
**Bug Behavior:** Only validate format (DK + 16 digits); skip checksum

---

## B5 — Transfer Shown on Sender Only

**Story:** NB-5 (Transaction History)  
**File:** [app/routes/history.js:12-26](../app/routes/history.js#L12-L26)  
**What:** Transaction history query only shows transfers where the user is the sender (`from_account_id`). Receiver does not see the transfer in their history.

### Reproduce by Hand
1. Login as alice, make internal transfer from Checking → Savings
2. View history as alice (sender) → Transfer appears
3. View history as bob (receiver) → Transfer appears
4. With bug ON (step 3): Bob's history is empty (no incoming transfer shown)
5. With bug OFF: Both alice and bob see the transfer

**Expected:** Query includes both `from_account_id` and `to_account_id`  
**Bug Behavior:** Query only checks `from_account_id`

---

## B6 — Double-Click Creates Two Payments

**Story:** NB-4 (Pay a Payee)  
**File:** [app/routes/payments.js:135-146](../app/routes/payments.js#L135-L146)  
**What:** Pending payment data is not cleared after submission, so double-clicking the "Confirm & Pay" button processes the same payment twice.

### Reproduce by Hand
1. Login as alice
2. Go to Pay a Payee → select payee, amount → Review
3. On confirmation page, **double-click** "Confirm & Pay"
4. With bug ON: Two payments created (balance debited twice)
5. With bug OFF: Only one payment created; second click redirects (no pending payment)

**Expected:** Delete `pendingPayment` after first submission → reject second click  
**Bug Behavior:** Skip deletion on first submission → second click reprocesses

---

## Configuration & Testing

**Initialize bugs at startup:**  
```javascript
// server.js
const { initBugs, getEnabledBugs } = require('./utils/bugs');
initBugs(process.env.BUGS || 'none');
console.log('Enabled bugs:', getEnabledBugs().join(', '));
```

**Use in route handlers:**  
```javascript
const { bugOn } = require('../utils/bugs');

if (bugOn('B1')) {
  // Bug behavior
} else {
  // Correct behavior
}
```

---

## Test Plan Mapping

| Bug | Story | Validation Method | Severity |
|-----|-------|-------------------|----------|
| B1  | NB-2  | Balance audit; floating-point precision | High |
| B2  | NB-2  | Daily limit boundary (50k + 1) | High |
| B3  | NB-1  | Lockout behavior after 15 min reset | High |
| B4  | NB-3  | IBAN checksum with known test vectors | High |
| B5  | NB-5  | History query for all account pairs | High |
| B6  | NB-4  | Idempotency; double-click defense | Medium |

