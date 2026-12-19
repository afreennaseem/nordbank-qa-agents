const http = require('http');
const cookie = require('cookie');

// Test B6: Double-click payment bug
async function testB6() {
  console.log('Testing B6 (Double-click payment bug)...\n');

  // Step 1: Login
  console.log('1. Logging in as alice...');
  const loginCookie = await login('alice@nordbank.test', 'alice123');
  console.log('✓ Login successful, sessionId:', loginCookie.substring(0, 20) + '...\n');

  // Step 2: Get payment data
  console.log('2. Getting account and payee data...');
  const paymentData = await getPaymentData(loginCookie);
  console.log('✓ Account ID:', paymentData.accountId);
  console.log('✓ Payee ID:', paymentData.payeeId, '\n');

  // Step 3: Confirm payment (stores pendingPayment in session)
  console.log('3. Confirming payment (storing in session)...');
  await confirmPayment(loginCookie, paymentData, '5000'); // 50,00 kr
  console.log('✓ Payment confirmed\n');

  // Step 4: Send two payment submissions rapidly (simulate double-click)
  console.log('4. Sending two payment submissions rapidly (simulating double-click)...');
  const promises = [
    submitPayment(loginCookie, 'Request 1'),
    submitPayment(loginCookie, 'Request 2')
  ];
  const results = await Promise.all(promises);
  console.log('✓ Both requests sent\n');

  // Step 5: Check transaction count
  console.log('5. Checking transaction count...');
  const count = await getTransactionCount(loginCookie);
  console.log(`✓ Total payments in history: ${count}\n`);

  if (count >= 2) {
    console.log('✅ B6 BUG CONFIRMED: Double-click created multiple payments!');
  } else {
    console.log('❌ B6 NOT WORKING: Only one payment created');
  }
}

function login(email, password) {
  return new Promise((resolve, reject) => {
    const postData = `email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`;

    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = http.request(options, (res) => {
      let sessionId = null;
      const setCookie = res.headers['set-cookie'];
      if (setCookie) {
        setCookie.forEach(c => {
          if (c.includes('sessionId=')) {
            sessionId = c.split('sessionId=')[1].split(';')[0];
          }
        });
      }
      resolve(sessionId);
    });

    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

function getPaymentData(sessionId) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/payment',
      method: 'GET',
      headers: {
        'Cookie': `sessionId=${sessionId}`
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const accountMatch = data.match(/payment-account-option-([a-f0-9-]+)/);
        const payeeMatch = data.match(/payment-payee-option-([a-f0-9-]+)/);
        resolve({
          accountId: accountMatch ? accountMatch[1] : null,
          payeeId: payeeMatch ? payeeMatch[1] : null
        });
      });
    });

    req.on('error', reject);
    req.end();
  });
}

function confirmPayment(sessionId, paymentData, amountOre) {
  return new Promise((resolve, reject) => {
    const postData = `account_id=${paymentData.accountId}&payee_id=${paymentData.payeeId}&amount=50,00`;

    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/payment/confirm',
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(postData),
        'Cookie': `sessionId=${sessionId}`
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
    });

    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

function submitPayment(sessionId, label) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/payment',
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Cookie': `sessionId=${sessionId}`
      }
    };

    const req = http.request(options, (res) => {
      console.log(`  ${label}: Status ${res.statusCode}`);
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(res.statusCode));
    });

    req.on('error', reject);
    req.end();
  });
}

function getTransactionCount(sessionId) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/history',
      method: 'GET',
      headers: {
        'Cookie': `sessionId=${sessionId}`
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const matches = data.match(/tx_type">payment/g) || [];
        resolve(matches.length);
      });
    });

    req.on('error', reject);
    req.end();
  });
}

testB6().catch(console.error);
