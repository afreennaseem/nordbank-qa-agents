---
name: banking-test-rules
description: Use when designing, writing, or reviewing tests for transfers, daily limits, money display, boundary values, test names, or locators for the NordBank web app.
---

# Banking Test Rules

## Core Rules

**Money is stored as integer øre.** Never use floats for money.
- 1 kr = 100 øre
- Amount 50.000,00 kr = integer 5000000
- Why: Banking requires exact precision; floats cause rounding errors

**Display format is Danish:** 1.234,56 kr (dot for thousands, comma for decimals)
- Stored: 123456
- Displayed: 1.234,56 kr
- Always match display format in test assertions

**Test names start with case ID:** "NB-2.1: daily limit accepts transfer of 50.000,00 kr at boundary"
- Format: `[STORY-NUM.CASE]: [condition and expected result]`
- Include specific amounts in kr with Danish format
- Avoid vague names like "Test the limit works"

## Locators: Playwright Patterns

**Preference order:** role > label > testid > avoid CSS selectors

**By Role (most resilient):**
```ts
// Buttons
page.getByRole('button', { name: /send transfer/i })
page.getByRole('button', { name: /confirm/i })

// Form inputs
page.getByRole('textbox', { name: /amount/i })
page.getByRole('combobox', { name: /source account/i })

// Tables and lists
page.getByRole('row', { name: /account.*balance/i })
page.getByRole('cell', { name: /50.000,00 kr/i })
```

**By Label (form-bound):**
```ts
page.getByLabel(/^amount in kr/i)
page.getByLabel(/source account/i)
page.getByLabel(/destination account/i)
```

**By Test ID (data-testid attribute):**
```ts
page.getByTestId('transfer-amount-input')
page.getByTestId('submit-button')
```

**Avoid (layout-dependent, fragile):**
```ts
// ❌ Bad: breaks on CSS changes
page.locator('.transfer-form .btn-primary')
page.locator('input[type="text"][placeholder="Amount"]')
page.locator('button:has-text("Send")')
```

## Boundary Value Testing

For any amount rule, cover these values:
- **Zero:** 0 (minimum; expect error)
- **Micro-amount:** 0,01 kr (1 øre)
- **Below limit:** 49.999,99 kr
- **At limit:** 50.000,00 kr
- **Above limit:** 50.000,01 kr
- **Full balance:** test with max available
- **Mid-range:** 10.555,00 kr
- **Negative:** -10 (error case)

## Worked Example: NB-2 Daily Transfer Limit

**Story:** Internal transfer between own accounts; daily limit is 50.000 kr per source account

**Business rule:** "Transfers subject to daily limit of 50.000 kr per account per day"

**Test case table:**

| ID | Title | Setup | Input | Expected Result | Open Q |
|---|---|---|---|---|---|
| NB-2.1 | Boundary: accept exactly 50.000,00 kr | Daily total = 0 kr | Transfer 50.000,00 kr | ✓ Success | Is limit inclusive? |
| NB-2.2 | Boundary: reject 50.000,01 kr | Daily total = 0 kr | Transfer 50.000,01 kr | ✗ Rejected: exceeds limit | |
| NB-2.3 | Cumulative: second transfer at boundary | Daily total = 25.000,00 kr | Transfer 25.000,00 kr | ✓ Success | Is cumulative based on timestamp or calendar day? |
| NB-2.4 | Cumulative: reject when cumulative exceeds | Daily total = 25.000,00 kr | Transfer 25.000,01 kr | ✗ Rejected | |
| NB-2.5 | Minimum non-zero | Daily total = 0 kr | Transfer 0,01 kr | ✓ Success | |
| NB-2.6 | Zero amount | Daily total = 0 kr | Transfer 0,00 kr | ✗ Error: amount must be > 0 | |
| NB-2.7 | Full balance test | Available = 75.000,00 kr, daily = 0 kr | Transfer 75.000,00 kr | ✗ Rejected: exceeds daily limit | Does limit apply even if balance allows? |

**Test implementation pattern (Playwright):**

```ts
// NB-2.1: Accept exactly 50.000,00 kr at boundary
test('NB-2.1: daily limit accepts transfer of 50.000,00 kr at boundary', async ({ page }) => {
  // Setup: account has 100.000,00 kr, daily total is 0
  await setupAccount({ balance: 10000000 }); // 100.000,00 kr in øre

  // Navigate to transfer form
  await page.getByRole('button', { name: /transfer/i }).click();
  
  // Fill form
  await page.getByRole('combobox', { name: /source account/i }).click();
  await page.getByRole('option', { name: /main account/i }).click();
  
  await page.getByRole('combobox', { name: /destination account/i }).click();
  await page.getByRole('option', { name: /savings/i }).click();
  
  // Enter amount: 50.000,00 kr
  await page.getByRole('textbox', { name: /amount/i }).fill('50.000,00');
  
  // Submit
  await page.getByRole('button', { name: /confirm/i }).click();
  
  // Assert: success message shown
  await expect(page.getByText(/transfer successful/i)).toBeVisible();
  
  // Assert: amount formatted in Danish display
  await expect(page.getByText(/50.000,00 kr/)).toBeVisible();
});

// NB-2.2: Reject 50.000,01 kr (above boundary)
test('NB-2.2: daily limit rejects transfer above 50.000,00 kr', async ({ page }) => {
  await setupAccount({ balance: 10000000 });
  
  await page.getByRole('button', { name: /transfer/i }).click();
  // ... form setup (same as NB-2.1) ...
  
  // Enter amount: 50.000,01 kr (above limit)
  await page.getByRole('textbox', { name: /amount/i }).fill('50.000,01');
  
  await page.getByRole('button', { name: /confirm/i }).click();
  
  // Assert: error message
  await expect(page.getByText(/exceeds daily limit/i)).toBeVisible();
  
  // Assert: transfer NOT confirmed
  await expect(page.getByText(/transfer successful/i)).not.toBeVisible();
});
```

## Workflow

**Input:** User story from `stories/NB-*.md`
**Output:** Test case table with columns: ID, Title, Setup, Input, Expected Result, Open Questions

## Boundaries

- **Do not guess business rules.** If unclear (inclusive limit? timezone for "daily"?), list as open question for PO.
- **Do not read** `seeded-bugs/` or `evals/`. They hold answers for the test lab.
- **Do not edit** `app/` code. Tests call the app as-is.
- **Never change expected result to make test pass.** App failed; don't rewrite the test.
