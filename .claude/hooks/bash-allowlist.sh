#!/bin/bash
# Whitelist allowed bash commands for agents

cmd=$(jq -r '.tool_input.command' 2>/dev/null)
if [ -z "$cmd" ]; then
  exit 0
fi

# Extract the first token (the command)
first_token=$(echo "$cmd" | awk '{print $1}')

# Allow patterns
if [[ "$first_token" == "npx" ]] && [[ "$cmd" =~ playwright\ test ]]; then
  exit 0
elif [[ "$first_token" == "npx" ]] && [[ "$cmd" =~ tsc ]]; then
  exit 0
elif [[ "$first_token" == "curl" ]] && [[ "$cmd" =~ http://localhost:3000 ]]; then
  exit 0
elif [[ "$first_token" == "python" ]] && [[ "$cmd" =~ \.claude/skills/ ]]; then
  exit 0
elif [[ "$first_token" == "npm" ]] && [[ "$cmd" =~ start|test ]]; then
  exit 0
fi

# Deny all others
echo "Command not in allowlist: $cmd" >&2
echo "Allowed: npx playwright test, npx tsc, curl http://localhost:3000, python .claude/skills/*, npm start, npm test" >&2
exit 2
