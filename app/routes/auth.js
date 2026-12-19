const express = require('express');
const router = express.Router();
const { getDB, run, get } = require('../utils/db');
const { verifyPassword, validateEmail } = require('../utils/validation');
const { createSession, destroySession } = require('../middleware/auth');
const { bugOn } = require('../utils/bugs');
const { v4: uuid } = require('uuid');

router.get('/login', (req, res) => {
  const error = req.query.error || null;
  res.send(renderLoginPage(error));
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.redirect('/login?error=Email and password are required');
  }

  if (!validateEmail(email)) {
    return res.redirect('/login?error=Invalid email');
  }

  try {
    const db = getDB();

    const lockRecord = await get(
      'SELECT * FROM failed_login_attempts WHERE email = ?',
      [email]
    );

    if (lockRecord && lockRecord.locked_until) {
      const now = new Date();
      const lockedUntil = new Date(lockRecord.locked_until);
      if (now < lockedUntil) {
        return res.redirect('/login?error=Account locked. Try again later.');
      } else {
        await run('DELETE FROM failed_login_attempts WHERE email = ?', [email]);
      }
    }

    const customer = await get(
      'SELECT * FROM customers WHERE email = ?',
      [email]
    );

    if (!customer || !verifyPassword(password, customer.password_hash)) {
      let attempt_count = 1;
      if (lockRecord) {
        attempt_count = lockRecord.attempt_count + 1;
      }

      if (attempt_count >= 3) {
        const lockedUntil = new Date(Date.now() + 15 * 60 * 1000);
        if (lockRecord) {
          await run(
            'UPDATE failed_login_attempts SET attempt_count = ?, last_attempt_at = CURRENT_TIMESTAMP, locked_until = ? WHERE email = ?',
            [attempt_count, lockedUntil.toISOString(), email]
          );
        } else {
          await run(
            'INSERT INTO failed_login_attempts (id, email, attempt_count, locked_until) VALUES (?, ?, ?, ?)',
            [uuid(), email, attempt_count, lockedUntil.toISOString()]
          );
        }
        return res.redirect('/login?error=Too many failed attempts. Account locked for 15 minutes.');
      } else {
        if (lockRecord) {
          await run(
            'UPDATE failed_login_attempts SET attempt_count = ?, last_attempt_at = CURRENT_TIMESTAMP WHERE email = ?',
            [attempt_count, email]
          );
        } else {
          await run(
            'INSERT INTO failed_login_attempts (id, email, attempt_count) VALUES (?, ?, ?)',
            [uuid(), email, attempt_count]
          );
        }
        return res.redirect('/login?error=Invalid email or password');
      }
    }

    // B3 BUG: failed-login counter never resets on successful login
    if (!bugOn('B3')) {
      await run('DELETE FROM failed_login_attempts WHERE email = ?', [email]);
    }

    const sessionId = createSession(customer.id, customer.email);
    res.cookie('sessionId', sessionId, { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 });

    res.redirect('/dashboard');
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).send('Internal server error');
  }
});

router.get('/logout', (req, res) => {
  const sessionId = req.cookies?.sessionId;
  if (sessionId) {
    destroySession(sessionId);
  }
  res.clearCookie('sessionId');
  res.redirect('/login');
});

function renderLoginPage(error) {
  return `<!DOCTYPE html>
<html lang="da">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NordBank Login</title>
  <link rel="stylesheet" href="/css/style.css">
</head>
<body>
  <div class="container">
    <div class="login-box">
      <h1>NordBank Login</h1>
      ${error ? `<div class="error-message">${escapeHtml(error)}</div>` : ''}
      <form method="POST" action="/login">
        <div class="form-group">
          <label for="email">Email:</label>
          <input type="email" id="email" name="email" data-testid="login-email-input" required autofocus>
        </div>
        <div class="form-group">
          <label for="password">Password:</label>
          <input type="password" id="password" name="password" data-testid="login-password-input" required>
        </div>
        <div class="form-group">
          <button type="submit" data-testid="login-submit-btn">Login</button>
        </div>
      </form>
      <p>Test credentials:</p>
      <ul>
        <li>alice@nordbank.test / alice123</li>
        <li>bob@nordbank.test / bob456</li>
        <li>clara@nordbank.test / clara789</li>
      </ul>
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
