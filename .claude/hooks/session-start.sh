#!/bin/bash
# Check if NordBank is running on localhost:3000

timeout 2 curl -s http://localhost:3000/health >/dev/null 2>&1
if [ $? -eq 0 ]; then
  echo '{"systemMessage":"✓ NordBank running on http://localhost:3000"}'
else
  echo '{"systemMessage":"⚠ NordBank not responding on http://localhost:3000 — start with: npm start"}'
fi
