const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');
const { seedDatabase } = require('../db/seed');

let db = null;

function getDB() {
  return db;
}

function initDB() {
  return new Promise((resolve, reject) => {
    const dbPath = path.join(__dirname, '..', 'db', 'nordbank.db');
    db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        reject(err);
      } else {
        db.run('PRAGMA foreign_keys = ON', (err) => {
          if (err) {
            reject(err);
          } else {
            const schemaPath = path.join(__dirname, '..', 'db', 'schema.sql');
            const schema = fs.readFileSync(schemaPath, 'utf8');

            db.exec(schema, async (err) => {
              if (err) {
                reject(err);
              } else {
                try {
                  await seedDatabase(db);
                  resolve();
                } catch (e) {
                  reject(e);
                }
              }
            });
          }
        });
      }
    });
  });
}

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
}

module.exports = {
  initDB,
  getDB,
  run,
  get,
  all
};
