const express = require('express');
const router = express.Router();
const { getDB, run, get, all } = require('../utils/db');
const { parseCurrencyInput, formatCurrency } = require('../utils/formatting');
const { validateAmount } = require('../utils/validation');
const { requireLogin } = require('../middleware/auth');
const { bugOn } = require('../utils/bugs');
const { v4: uuid } = require('uuid');

const DAILY_LIMIT_ORE = 5000000; // 50,000 kr

router.get('/transfer', requireLogin, async (req, res) => {
  try {
    const db = getDB();
    const accounts = await all(
      'SELECT id, account_type, balance_ore FROM accounts WHERE customer_id = ? ORDER BY created_at',
      [req.user.id]
    );

    const error = req.query.error || null;
    res.send(renderTransferPage(accounts, error));
  } catch (err) {
    console.error('Transfer page error:', err);
    res.status(500).send('Internal server error');
  }
});

router.post('/transfer', requireLogin, async (req, res) => {
  const { from_account_id, to_account_id, amount, description } = req.body;

  if (!from_account_id || !to_account_id || !amount) {
    return res.redirect('/transfer?error=All fields are required');
  }

  if (from_account_id === to_account_id) {
    return res.redirect('/transfer?error=From and to accounts must be different');
  }

  let amountOre = parseCurrencyInput(amount);

  // B1 BUG: float rounding (use floating point instead of integer øre)
  if (bugOn('B1')) {
    amountOre = parseFloat(amount.replace('.', '').replace(',', '.'));
  }

  if (!validateAmount(amountOre)) {
    return res.redirect('/transfer?error=Invalid amount');
  }

  try {
    const db = getDB();

    const fromAccount = await get(
      'SELECT * FROM accounts WHERE id = ? AND customer_id = ?',
      [from_account_id, req.user.id]
    );

    const toAccount = await get(
      'SELECT * FROM accounts WHERE id = ? AND customer_id = ?',
      [to_account_id, req.user.id]
    );

    if (!fromAccount || !toAccount) {
      return res.redirect('/transfer?error=Invalid accounts');
    }

    if (fromAccount.balance_ore < amountOre) {
      return res.redirect('/transfer?error=Insufficient funds');
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayISO = today.toISOString();

    const dailyTotal = await new Promise((resolve, reject) => {
      db.get(
        `SELECT COALESCE(SUM(amount_ore), 0) as total FROM transactions
         WHERE from_account_id = ? AND tx_type = 'transfer' AND created_at >= ?`,
        [from_account_id, todayISO],
        (err, row) => {
          if (err) reject(err);
          else resolve(row?.total || 0);
        }
      );
    });

    // B2 BUG: daily limit checked before adding current transfer
    const checkAmount = bugOn('B2') ? dailyTotal : (dailyTotal + amountOre);
    if (checkAmount > DAILY_LIMIT_ORE) {
      const remaining = formatCurrency(DAILY_LIMIT_ORE - dailyTotal);
      return res.redirect(`/transfer?error=Daily limit exceeded. Remaining: ${remaining}`);
    }

    const txId = uuid();
    await run(
      `UPDATE accounts SET balance_ore = balance_ore - ? WHERE id = ?`,
      [amountOre, from_account_id]
    );
    await run(
      `UPDATE accounts SET balance_ore = balance_ore + ? WHERE id = ?`,
      [amountOre, to_account_id]
    );
    await run(
      `INSERT INTO transactions (id, from_account_id, to_account_id, amount_ore, description, tx_type)
       VALUES (?, ?, ?, ?, ?, 'transfer')`,
      [txId, from_account_id, to_account_id, amountOre, description || null]
    );

    res.redirect('/dashboard?success=Transfer completed successfully');
  } catch (err) {
    console.error('Transfer error:', err);
    res.status(500).send('Internal server error');
  }
});

function renderTransferPage(accounts, error) {
  const accountOptions = accounts.map(acc =>
    `<option value="${acc.id}" data-testid="account-option-${acc.id}">${escapeHtml(acc.account_type)} - ${formatCurrency(acc.balance_ore)}</option>`
  ).join('');

  return `<!DOCTYPE html>
<html lang="da">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NordBank Transfer</title>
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
    <h2>Transfer Money (NB-2)</h2>
    ${error ? `<div class="error-message">${escapeHtml(error)}</div>` : ''}
    <form method="POST" action="/transfer" class="form">
      <div class="form-group">
        <label for="from_account_id">From Account:</label>
        <select id="from_account_id" name="from_account_id" data-testid="transfer-from-select" required>
          <option value="">Select account</option>
          ${accountOptions}
        </select>
      </div>
      <div class="form-group">
        <label for="to_account_id">To Account:</label>
        <select id="to_account_id" name="to_account_id" data-testid="transfer-to-select" required>
          <option value="">Select account</option>
          ${accountOptions}
        </select>
      </div>
      <div class="form-group">
        <label for="amount">Amount (DKK):</label>
        <input type="text" id="amount" name="amount" placeholder="1.234,56" data-testid="transfer-amount-input" required>
      </div>
      <div class="form-group">
        <label for="description">Description:</label>
        <input type="text" id="description" name="description" data-testid="transfer-description-input">
      </div>
      <div class="form-group">
        <button type="submit" data-testid="transfer-submit-btn">Transfer</button>
      </div>
    </form>
    <p><strong>Daily limit:</strong> 50.000 kr.</p>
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
