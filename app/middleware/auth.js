const { getDB } = require('../utils/db');

const sessions = new Map();

function generateSessionId() {
  return require('crypto').randomBytes(16).toString('hex');
}

function createSession(customerId, email) {
  const sessionId = generateSessionId();
  const sessionData = {
    customerId,
    email,
    createdAt: Date.now()
  };
  sessions.set(sessionId, sessionData);
  return sessionId;
}

function getSession(sessionId) {
  return sessions.get(sessionId);
}

function destroySession(sessionId) {
  sessions.delete(sessionId);
}

function requireLogin(req, res, next) {
  const sessionId = req.cookies?.sessionId;
  if (!sessionId) {
    return res.redirect('/login');
  }

  const session = getSession(sessionId);
  if (!session) {
    res.clearCookie('sessionId');
    return res.redirect('/login');
  }

  req.session = session;
  next();
}

async function attachUser(req, res, next) {
  const sessionId = req.cookies?.sessionId;
  if (sessionId) {
    const session = getSession(sessionId);
    if (session) {
      const db = getDB();
      const customer = await new Promise((resolve, reject) => {
        db.get('SELECT * FROM customers WHERE id = ?', [session.customerId], (err, row) => {
          if (err) reject(err);
          else resolve(row);
        });
      });
      req.user = customer;
      req.session = session;
    }
  }
  next();
}

module.exports = {
  createSession,
  getSession,
  destroySession,
  requireLogin,
  attachUser
};
