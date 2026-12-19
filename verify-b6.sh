#!/bin/bash

echo "Starting NordBank with B6 bug enabled..."
cd app
BUGS=B6 npm start &
APP_PID=$!

sleep 3

echo -e "\n---\nResetting database..."
curl -s -X POST http://localhost:3000/test/reset > /dev/null

sleep 2

echo "Running B6 test script..."
node test-b6.js

echo -e "\n---\nFinal transaction count:"
sqlite3 db/nordbank.db "SELECT COUNT(*) as payment_count FROM transactions WHERE tx_type='payment';"

kill $APP_PID 2>/dev/null
wait $APP_PID 2>/dev/null
