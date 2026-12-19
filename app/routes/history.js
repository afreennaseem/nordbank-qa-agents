const express = require('express');
const router = express.Router();
const { getDB, all, get } = require('../utils/db');
const { formatCurrency, toDanishDate } = require('../utils/formatting');
const { requireLogin } = require('../middleware/auth');
const { bugOn } = require('../utils/bugs');

router.get('/history', requireLogin, async (req, res) => {
  try {
    const db = getDB();
    const { from, to } = req.query;

    let query = `
      SELECT t.*,
             fa.account_type as from_account_type,
             ta.account_type as to_account_type
      FROM transactions t
      LEFT JOIN accounts fa ON t.from_account_id = fa.id
      LEFT JOIN accounts ta ON t.to_account_id = ta.id
      WHERE (
        (t.from_account_id IN (SELECT id FROM accounts WHERE customer_id = ?))`;

    // B5 BUG: transfer shown on sender only (omit receiver query)
    if (!bugOn('B5')) {
      query += `
        OR
        (t.to_account_id IN (SELECT id FROM accounts WHERE customer_id = ?))`;
    }
    query += `
      )
    `;

    const params = [req.user.id];
    if (!bugOn('B5')) {
      params.push(req.user.id);
    }

    if (from) {
      query += ` AND DATE(t.created_at) >= DATE(?)`;
      params.push(from);
    }

    if (to) {
      query += ` AND DATE(t.created_at) <= DATE(?)`;
      params.push(to);
    }

    query += ` ORDER BY t.created_at DESC`;

    const transactions = await new Promise((resolve, reject) => {
      db.all(query, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    });

    res.send(renderHistoryPage(transactions, from, to));
  } catch (err) {
    console.error('History error:', err);
    res.status(500).send('Internal server error');
  }
});

function renderHistoryPage(transactions, fromDate, toDate) {
  const txList = transactions.map(tx => {
    let details = '';
    if (tx.tx_type === 'transfer') {
      details = `Transfer: ${escapeHtml(tx.from_account_type || 'Unknown')} → ${escapeHtml(tx.to_account_type || 'Unknown')}`;
    } else if (tx.tx_type === 'payment') {
      details = `Payment to ${escapeHtml(tx.payee_iban || 'Unknown')}`;
    }

    return `
      <tr data-testid="history-row-${tx.id}">
        <td data-testid="history-date-${tx.id}">${toDanishDate(tx.created_at)}</td>
        <td data-testid="history-type-${tx.id}">${escapeHtml(tx.tx_type)}</td>
        <td data-testid="history-details-${tx.id}">${details}</td>
        <td data-testid="history-description-${tx.id}">${escapeHtml(tx.description || '-')}</td>
        <td class="amount" data-testid="history-amount-${tx.id}">-${formatCurrency(tx.amount_ore)}</td>
      </tr>
    `;
  }).join('');

  return `<!DOCTYPE html>
<html lang="da">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NordBank Transaction History</title>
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
    <h2>Transaction History (NB-5)</h2>

    <form method="GET" action="/history" class="filter-form">
      <div class="form-group">
        <label for="from">From Date:</label>
        <input type="date" id="from" name="from" value="${escapeHtml(fromDate || '')}" data-testid="history-from-date-input">
      </div>
      <div class="form-group">
        <label for="to">To Date:</label>
        <input type="date" id="to" name="to" value="${escapeHtml(toDate || '')}" data-testid="history-to-date-input">
      </div>
      <div class="form-group">
        <button type="submit" data-testid="history-filter-btn">Filter</button>
        <a href="/history" class="btn-secondary" data-testid="history-clear-btn">Clear</a>
      </div>
    </form>

    <table data-testid="history-table">
      <thead>
        <tr>
          <th>Date</th>
          <th>Type</th>
          <th>Details</th>
          <th>Description</th>
          <th>Amount</th>
        </tr>
      </thead>
      <tbody>
        ${txList || '<tr><td colspan="5">No transactions found</td></tr>'}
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
