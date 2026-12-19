const express = require('express');
const router = express.Router();
const { getDB, run, get, all } = require('../utils/db');
const { parseCurrencyInput, formatCurrency, maskIBAN } = require('../utils/formatting');
const { validateAmount } = require('../utils/validation');
const { requireLogin } = require('../middleware/auth');
const { bugOn } = require('../utils/bugs');
const { v4: uuid } = require('uuid');

const DAILY_LIMIT_ORE = 5000000; // 50,000 kr

router.get('/payment', requireLogin, async (req, res) => {
  try {
    const db = getDB();
    const accounts = await all(
      'SELECT id, account_type, balance_ore FROM accounts WHERE customer_id = ? ORDER BY created_at',
      [req.user.id]
    );

    const payees = await all(
      'SELECT id, name, iban FROM payees WHERE customer_id = ? ORDER BY created_at',
      [req.user.id]
    );

    const error = req.query.error || null;
    res.send(renderPaymentPage(accounts, payees, error));
  } catch (err) {
    console.error('Payment page error:', err);
    res.status(500).send('Internal server error');
  }
});

router.post('/payment/confirm', requireLogin, async (req, res) => {
  const { account_id, payee_id, amount, description } = req.body;

  if (!account_id || !payee_id || !amount) {
    return res.redirect('/payment?error=All fields are required');
  }

  const amountOre = parseCurrencyInput(amount);
  if (!validateAmount(amountOre)) {
    return res.redirect('/payment?error=Invalid amount');
  }

  try {
    const db = getDB();

    const account = await get(
      'SELECT * FROM accounts WHERE id = ? AND customer_id = ?',
      [account_id, req.user.id]
    );

    const payee = await get(
      'SELECT * FROM payees WHERE id = ? AND customer_id = ?',
      [payee_id, req.user.id]
    );

    if (!account || !payee) {
      return res.redirect('/payment?error=Invalid account or payee');
    }

    if (account.balance_ore < amountOre) {
      return res.redirect('/payment?error=Insufficient funds');
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayISO = today.toISOString();

    const dailyTotal = await new Promise((resolve, reject) => {
      db.get(
        `SELECT COALESCE(SUM(amount_ore), 0) as total FROM transactions
         WHERE from_account_id = ? AND tx_type = 'payment' AND created_at >= ?`,
        [account_id, todayISO],
        (err, row) => {
          if (err) reject(err);
          else resolve(row?.total || 0);
        }
      );
    });

    if (dailyTotal + amountOre > DAILY_LIMIT_ORE) {
      const remaining = formatCurrency(DAILY_LIMIT_ORE - dailyTotal);
      return res.redirect(`/payment?error=Daily limit exceeded. Remaining: ${remaining}`);
    }

    // Store confirmation data in session for final submission
    req.session.pendingPayment = {
      account_id,
      payee_id,
      payee_name: payee.name,
      payee_iban: payee.iban,
      amount: amountOre,
      description: description || null,
      account_balance: account.balance_ore
    };

    res.send(renderConfirmationPage(payee, amountOre, description || ''));
  } catch (err) {
    console.error('Payment confirmation error:', err);
    res.status(500).send('Internal server error');
  }
});

router.post('/payment', requireLogin, async (req, res) => {
  if (!req.session?.pendingPayment) {
    return res.redirect('/payment?error=No pending payment');
  }

  const payment = req.session.pendingPayment;

  try {
    const db = getDB();

    const account = await get(
      'SELECT * FROM accounts WHERE id = ? AND customer_id = ?',
      [payment.account_id, req.user.id]
    );

    if (!account) {
      delete req.session.pendingPayment;
      return res.redirect('/payment?error=Account not found');
    }

    if (account.balance_ore < payment.amount) {
      delete req.session.pendingPayment;
      return res.redirect('/payment?error=Insufficient funds');
    }

    const txId = uuid();
    await run(
      `UPDATE accounts SET balance_ore = balance_ore - ? WHERE id = ?`,
      [payment.amount, payment.account_id]
    );

    await run(
      `INSERT INTO transactions (id, from_account_id, amount_ore, description, tx_type, payee_iban)
       VALUES (?, ?, ?, ?, 'payment', ?)`,
      [txId, payment.account_id, payment.amount, payment.description, payment.payee_iban]
    );

    // B6 BUG: double-click creates two payments (don't clear pending payment)
    if (!bugOn('B6')) {
      delete req.session.pendingPayment;
    }

    res.redirect('/dashboard?success=Payment completed successfully');
  } catch (err) {
    console.error('Payment error:', err);
    delete req.session.pendingPayment;
    res.status(500).send('Internal server error');
  }
});

function renderPaymentPage(accounts, payees, error) {
  const accountOptions = accounts.map(acc =>
    `<option value="${acc.id}" data-testid="payment-account-option-${acc.id}">${escapeHtml(acc.account_type)} - ${formatCurrency(acc.balance_ore)}</option>`
  ).join('');

  const payeeOptions = payees.map(p =>
    `<option value="${p.id}" data-testid="payment-payee-option-${p.id}">${escapeHtml(p.name)} (${escapeHtml(p.iban)})</option>`
  ).join('');

  return `<!DOCTYPE html>
<html lang="da">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NordBank Payment</title>
  <link rel="stylesheet" href="/css/style.css">
</head>
<body>
  <nav class="navbar">
    <div class="container">
      <h1>NordBank</h1>
      <div class="nav-right">
        <a href="/dashboard" class="btn" data-testid="dashboard-btn">Dashboard</a>
        <a href="/logout" class="btn-logout" data-testid="logout-btn">Logout</a>
      </div>
    </div>
  </nav>
  <div class="container">
    <h2>Pay a Payee (NB-4)</h2>
    ${error ? `<div class="error-message">${escapeHtml(error)}</div>` : ''}
    <form method="POST" action="/payment/confirm" class="form">
      <div class="form-group">
        <label for="account_id">From Account:</label>
        <select id="account_id" name="account_id" data-testid="payment-account-select" required>
          <option value="">Select account</option>
          ${accountOptions}
        </select>
      </div>
      <div class="form-group">
        <label for="payee_id">Payee:</label>
        <select id="payee_id" name="payee_id" data-testid="payment-payee-select" required>
          <option value="">Select payee</option>
          ${payeeOptions}
        </select>
      </div>
      <div class="form-group">
        <label for="amount">Amount (DKK):</label>
        <input type="text" id="amount" name="amount" placeholder="1.234,56" data-testid="payment-amount-input" required>
      </div>
      <div class="form-group">
        <label for="description">Description:</label>
        <input type="text" id="description" name="description" data-testid="payment-description-input">
      </div>
      <div class="form-group">
        <button type="submit" data-testid="payment-review-btn">Review</button>
      </div>
    </form>
    <p><strong>Daily limit:</strong> 50.000 kr.</p>
  </div>
</body>
</html>`;
}

function renderConfirmationPage(payee, amountOre, description) {
  return `<!DOCTYPE html>
<html lang="da">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Confirm Payment</title>
  <link rel="stylesheet" href="/css/style.css">
</head>
<body>
  <nav class="navbar">
    <div class="container">
      <h1>NordBank</h1>
      <div class="nav-right">
        <a href="/dashboard" class="btn" data-testid="dashboard-btn">Dashboard</a>
        <a href="/logout" class="btn-logout" data-testid="logout-btn">Logout</a>
      </div>
    </div>
  </nav>
  <div class="container">
    <h2>Confirm Payment</h2>
    <div class="confirmation-box">
      <div class="confirm-row">
        <label>Payee:</label>
        <strong data-testid="confirm-payee-name">${escapeHtml(payee.name)}</strong>
      </div>
      <div class="confirm-row">
        <label>IBAN:</label>
        <strong data-testid="confirm-payee-iban">${escapeHtml(maskIBAN(payee.iban))}</strong>
      </div>
      <div class="confirm-row">
        <label>Amount:</label>
        <strong data-testid="confirm-amount">${formatCurrency(amountOre)}</strong>
      </div>
      ${description ? `
      <div class="confirm-row">
        <label>Description:</label>
        <strong data-testid="confirm-description">${escapeHtml(description)}</strong>
      </div>
      ` : ''}
    </div>

    <div class="actions">
      <form method="POST" action="/payment" style="display:inline;">
        <button type="submit" class="btn" data-testid="payment-confirm-btn">Confirm & Pay</button>
      </form>
      <a href="/payment" class="btn-secondary" data-testid="payment-cancel-btn">Cancel</a>
    </div>
  </div>
</body>
</html>`;
}

function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

module.exports = router;
