const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');
require('dotenv').config();

const { initDB } = require('./utils/db');
const { attachUser, requireLogin } = require('./middleware/auth');
const { initBugs, getEnabledBugs } = require('./utils/bugs');

const authRoutes = require('./routes/auth');
const accountsRoutes = require('./routes/accounts');
const transferRoutes = require('./routes/transfers');
const payeesRoutes = require('./routes/payees');
const paymentRoutes = require('./routes/payments');
const historyRoutes = require('./routes/history');
const testRoutes = require('./routes/test');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cookieParser());
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Attach user to request
app.use(attachUser);

// Routes
app.use('/', authRoutes);
app.use('/', accountsRoutes);
app.use('/', transferRoutes);
app.use('/', payeesRoutes);
app.use('/', paymentRoutes);
app.use('/', historyRoutes);
app.use('/', testRoutes);

// Home redirect
app.get('/', (req, res) => {
  if (req.user) {
    res.redirect('/dashboard');
  } else {
    res.redirect('/login');
  }
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).send(`
    <!DOCTYPE html>
    <html>
    <head><title>Error</title></head>
    <body>
      <h1>Internal Server Error</h1>
      <p>${process.env.NODE_ENV === 'dev' ? err.message : 'Something went wrong'}</p>
    </body>
    </html>
  `);
});

// Initialize DB and start server
async function start() {
  try {
    initBugs(process.env.BUGS || 'none');
    const enabledBugs = getEnabledBugs();
    if (enabledBugs.length > 0) {
      console.log('Seeded bugs enabled:', enabledBugs.join(', '));
    }

    await initDB();
    console.log('Database initialized');

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
