const express = require('express');
const router = express.Router();
const { getDB, run, get, all } = require('../utils/db');
const { validateIBAN, validateIBANChecksum } = require('../utils/validation');
const { requireLogin } = require('../middleware/auth');
const { bugOn } = require('../utils/bugs');
const { v4: uuid } = require('uuid');

router.get('/payees', requireLogin, async (req, res) => {
  try {
    const db = getDB();
    const payees = await all(
      'SELECT * FROM payees WHERE customer_id = ? ORDER BY created_at',
      [req.user.id]
    );

    const error = req.query.error || null;
    res.send(renderPayeesPage(payees, error));
  } catch (err) {
    console.error('Payees page error:', err);
    res.status(500).send('Internal server error');
  }
});

router.post('/payees', requireLogin, async (req, res) => {
  const { name, iban } = req.body;

  if (!name || !iban) {
    return res.redirect('/payees?error=Name and IBAN are required');
  }

  // B4 BUG: IBAN checksum not validated
  let ibanValid;
  if (bugOn('B4')) {
    const cleaned = iban.toUpperCase().replace(/\s/g, '');
    ibanValid = cleaned.startsWith('DK') && cleaned.length === 18 && cleaned.match(/^DK\d{16}$/);
  } else {
    ibanValid = validateIBAN(iban);
  }

  if (!ibanValid) {
    return res.redirect('/payees?error=Invalid IBAN');
  }

  try {
    const db = getDB();

    const existing = await get(
      'SELECT id FROM payees WHERE customer_id = ? AND iban = ?',
      [req.user.id, iban.toUpperCase()]
    );

    if (existing) {
      return res.redirect('/payees?error=This IBAN is already in your payees');
    }

    const payeeId = uuid();
    await run(
      'INSERT INTO payees (id, customer_id, name, iban) VALUES (?, ?, ?, ?)',
      [payeeId, req.user.id, name, iban.toUpperCase()]
    );

    res.redirect('/payees?success=Payee added successfully');
  } catch (err) {
    console.error('Add payee error:', err);
    res.status(500).send('Internal server error');
  }
});

router.post('/payees/:id/delete', requireLogin, async (req, res) => {
  try {
    const db = getDB();

    const payee = await get(
      'SELECT * FROM payees WHERE id = ? AND customer_id = ?',
      [req.params.id, req.user.id]
    );

    if (!payee) {
      return res.redirect('/payees?error=Payee not found');
    }

    await run('DELETE FROM payees WHERE id = ?', [req.params.id]);

    res.redirect('/payees?success=Payee deleted successfully');
  } catch (err) {
    console.error('Delete payee error:', err);
    res.status(500).send('Internal server error');
  }
});

function renderPayeesPage(payees, error) {
  const payeesList = payees.map(p => `
    <tr data-testid="payee-row-${p.id}">
      <td data-testid="payee-name-${p.id}">${escapeHtml(p.name)}</td>
      <td data-testid="payee-iban-${p.id}">${escapeHtml(p.iban)}</td>
      <td>
        <form method="POST" action="/payees/${p.id}/delete" style="display:inline;">
          <button type="submit" class="btn-delete" data-testid="payee-delete-${p.id}" onclick="return confirm('Delete this payee?')">Delete</button>
        </form>
      </td>
    </tr>
  `).join('');

  return `<!DOCTYPE html>
<html lang="da">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NordBank Payees</title>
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
    <h2>Payees (NB-3)</h2>
    ${error ? `<div class="error-message">${escapeHtml(error)}</div>` : ''}

    <form method="POST" action="/payees" class="form">
      <h3>Add New Payee</h3>
      <div class="form-group">
        <label for="name">Name:</label>
        <input type="text" id="name" name="name" data-testid="payee-name-input" required>
      </div>
      <div class="form-group">
        <label for="iban">IBAN (Danish - DK + 16 digits):</label>
        <input type="text" id="iban" name="iban" placeholder="DK5000000000000006" data-testid="payee-iban-input" required>
      </div>
      <div class="form-group">
        <button type="submit" data-testid="payee-add-btn">Add Payee</button>
      </div>
    </form>

    <h3>Your Payees</h3>
    <table data-testid="payees-table">
      <thead>
        <tr>
          <th>Name</th>
          <th>IBAN</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${payeesList}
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
