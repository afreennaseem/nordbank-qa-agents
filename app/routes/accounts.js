const express = require('express');
const router = express.Router();
const { getDB, get, all } = require('../utils/db');
const { formatCurrency, toDanishDate } = require('../utils/formatting');
const { requireLogin } = require('../middleware/auth');

router.get('/dashboard', requireLogin, async (req, res) => {
  try {
    const db = getDB();
    const accounts = await all(
      'SELECT * FROM accounts WHERE customer_id = ? ORDER BY created_at',
      [req.user.id]
    );

    res.send(renderDashboard(req.user, accounts));
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).send('Internal server error');
  }
});

router.get('/accounts/:id', requireLogin, async (req, res) => {
  try {
    const db = getDB();
    const account = await get(
      'SELECT * FROM accounts WHERE id = ? AND customer_id = ?',
      [req.params.id, req.user.id]
    );

    if (!account) {
      return res.status(404).send('Account not found');
    }

    const transactions = await all(
      `SELECT * FROM transactions
       WHERE (from_account_id = ? OR to_account_id = ?)
       ORDER BY created_at DESC`,
      [account.id, account.id]
    );

    res.send(renderAccountDetail(req.user, account, transactions));
  } catch (err) {
    console.error('Account detail error:', err);
    res.status(500).send('Internal server error');
  }
});

function renderDashboard(user, accounts) {
  const accountsList = accounts.map(acc => `
    <div class="account-card">
      <h3 data-testid="account-type-${acc.id}">${escapeHtml(acc.account_type)}</h3>
      <p class="balance" data-testid="account-balance-${acc.id}">${formatCurrency(acc.balance_ore)}</p>
      <a href="/accounts/${acc.id}" class="btn" data-testid="account-link-${acc.id}">View Transactions</a>
    </div>
  `).join('');

  return `<!DOCTYPE html>
<html lang="da">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NordBank Dashboard</title>
  <link rel="stylesheet" href="/css/style.css">
</head>
<body>
  <nav class="navbar">
    <div class="container">
      <h1>NordBank</h1>
      <div class="nav-right">
        <span data-testid="user-email">${escapeHtml(user.email)}</span>
        <a href="/logout" class="btn-logout" data-testid="logout-btn">Logout</a>
      </div>
    </div>
  </nav>
  <div class="container">
    <h2>Welcome, ${escapeHtml(user.full_name)}</h2>
    <div class="actions">
      <a href="/transfer" class="btn" data-testid="transfer-btn">Transfer</a>
      <a href="/payees" class="btn" data-testid="payees-btn">Payees</a>
      <a href="/payment" class="btn" data-testid="payment-btn">Pay a Payee</a>
      <a href="/history" class="btn" data-testid="history-btn">Transaction History</a>
    </div>
    <h3>Your Accounts</h3>
    <div class="accounts-grid">
      ${accountsList}
    </div>
  </div>
</body>
</html>`;
}

function renderAccountDetail(user, account, transactions) {
  const txList = transactions.map(tx => {
    const isOutgoing = tx.from_account_id === account.id;
    const amount = isOutgoing ? `-${formatCurrency(tx.amount_ore)}` : `+${formatCurrency(tx.amount_ore)}`;
    const otherAccount = isOutgoing ? tx.to_account_id : tx.from_account_id;
    return `
      <tr data-testid="transaction-row-${tx.id}">
        <td>${toDanishDate(tx.created_at)}</td>
        <td>${escapeHtml(tx.description || 'N/A')}</td>
        <td class="amount">${amount}</td>
      </tr>
    `;
  }).join('');

  return `<!DOCTYPE html>
<html lang="da">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NordBank Account</title>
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
    <h2>${escapeHtml(account.account_type)}</h2>
    <p class="balance" data-testid="account-balance">${formatCurrency(account.balance_ore)}</p>
    <h3>Transactions</h3>
    <table data-testid="transactions-table">
      <thead>
        <tr>
          <th>Date</th>
          <th>Description</th>
          <th>Amount</th>
        </tr>
      </thead>
      <tbody>
        ${txList}
      </tbody>
    </table>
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
