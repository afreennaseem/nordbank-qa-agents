const express = require('express');
const router = express.Router();
const { getDB } = require('../utils/db');
const { seedDatabase } = require('../db/seed');

router.post('/test/reset', async (req, res) => {
  if (process.env.NODE_ENV !== 'test') {
    return res.status(403).json({ error: 'Reset only available in test mode' });
  }

  try {
    const db = getDB();
    await seedDatabase(db);
    res.json({ success: true, message: 'Database reset to seed state' });
  } catch (err) {
    console.error('Reset error:', err);
    res.status(500).json({ error: 'Failed to reset database' });
  }
});

module.exports = router;
