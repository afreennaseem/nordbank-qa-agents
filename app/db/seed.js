const { v4: uuid } = require('uuid');
const bcryptjs = require('bcryptjs');

async function seedDatabase(db) {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Clear existing data
      db.run('DELETE FROM transactions');
      db.run('DELETE FROM payees');
      db.run('DELETE FROM failed_login_attempts');
      db.run('DELETE FROM accounts');
      db.run('DELETE FROM customers');

      // Create customers with hashed passwords
      const alice = {
        id: uuid(),
        email: 'alice@nordbank.test',
        password: 'alice123',
        full_name: 'Alice Andersen'
      };
      const bob = {
        id: uuid(),
        email: 'bob@nordbank.test',
        password: 'bob456',
        full_name: 'Bob Bertelsen'
      };
      const clara = {
        id: uuid(),
        email: 'clara@nordbank.test',
        password: 'clara789',
        full_name: 'Clara Christensen'
      };

      const customers = [alice, bob, clara];
      customers.forEach(customer => {
        const hash = bcryptjs.hashSync(customer.password, 10);
        db.run(
          'INSERT INTO customers (id, email, password_hash, full_name) VALUES (?, ?, ?, ?)',
          [customer.id, customer.email, hash, customer.full_name]
        );
      });

      // Create accounts for each customer
      const accounts = [];

      // Alice's accounts
      const aliceAcc1 = uuid();
      const aliceAcc2 = uuid();
      db.run('INSERT INTO accounts (id, customer_id, account_type, balance_ore) VALUES (?, ?, ?, ?)',
        [aliceAcc1, alice.id, 'Lønkonto', 12500000]); // 125,000 kr
      db.run('INSERT INTO accounts (id, customer_id, account_type, balance_ore) VALUES (?, ?, ?, ?)',
        [aliceAcc2, alice.id, 'Opsparing', 5000000]); // 50,000 kr
      accounts.push({id: aliceAcc1, name: 'Alice Lønkonto', customer: alice.id});
      accounts.push({id: aliceAcc2, name: 'Alice Opsparing', customer: alice.id});

      // Bob's accounts
      const bobAcc1 = uuid();
      const bobAcc2 = uuid();
      db.run('INSERT INTO accounts (id, customer_id, account_type, balance_ore) VALUES (?, ?, ?, ?)',
        [bobAcc1, bob.id, 'Privat', 4500000]); // 45,000 kr
      db.run('INSERT INTO accounts (id, customer_id, account_type, balance_ore) VALUES (?, ?, ?, ?)',
        [bobAcc2, bob.id, 'Gult kort', 20000000]); // 200,000 kr
      accounts.push({id: bobAcc1, name: 'Bob Privat', customer: bob.id});
      accounts.push({id: bobAcc2, name: 'Bob Gult kort', customer: bob.id});

      // Clara's accounts
      const claraAcc1 = uuid();
      const claraAcc2 = uuid();
      db.run('INSERT INTO accounts (id, customer_id, account_type, balance_ore) VALUES (?, ?, ?, ?)',
        [claraAcc1, clara.id, 'Boligkonto', 150000000]); // 1,500,000 kr
      db.run('INSERT INTO accounts (id, customer_id, account_type, balance_ore) VALUES (?, ?, ?, ?)',
        [claraAcc2, clara.id, 'Hverdag', 850000]); // 8,500 kr
      accounts.push({id: claraAcc1, name: 'Clara Boligkonto', customer: clara.id});
      accounts.push({id: claraAcc2, name: 'Clara Hverdag', customer: clara.id});

      // Create payees (valid Danish IBANs: DK + 16 digits = 18 chars total)
      db.run(
        'INSERT INTO payees (id, customer_id, name, iban) VALUES (?, ?, ?, ?)',
        [uuid(), alice.id, 'Bob Bertelsen', 'DK5000000000000006']
      );
      db.run(
        'INSERT INTO payees (id, customer_id, name, iban) VALUES (?, ?, ?, ?)',
        [uuid(), bob.id, 'Alice Andersen', 'DK9100000000000044']
      );
      db.run(
        'INSERT INTO payees (id, customer_id, name, iban) VALUES (?, ?, ?, ?)',
        [uuid(), clara.id, 'External Payee', 'DK5000000000000006']
      );

      // Add some seed transactions
      const txId1 = uuid();
      const txId2 = uuid();
      db.run(
        'INSERT INTO transactions (id, from_account_id, to_account_id, amount_ore, description, tx_type, created_at) VALUES (?, ?, ?, ?, ?, ?, datetime("now", "-2 days"))',
        [txId1, aliceAcc1, bobAcc1, 50000, 'Transfer to Bob', 'transfer']
      );
      db.run(
        'INSERT INTO transactions (id, from_account_id, to_account_id, amount_ore, description, tx_type, created_at) VALUES (?, ?, ?, ?, ?, ?, datetime("now", "-1 day"))',
        [txId2, bobAcc1, aliceAcc2, 100000, 'Repayment to Alice', 'transfer']
      );

      resolve();
    });
  });
}

module.exports = { seedDatabase };
