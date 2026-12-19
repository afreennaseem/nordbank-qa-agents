#!/bin/bash
# Prevent edits to protected paths: app/, seeded-bugs/, evals/

file_path=$(jq -r '.tool_input.file_path' 2>/dev/null)
if [ -z "$file_path" ]; then
  exit 0  # Not an Edit/Write, ignore
fi

# Check if path contains protected directories: app/, seeded-bugs/, evals/
if [[ "$file_path" =~ (^|/)(app|seeded-bugs|evals)(/|$) ]]; then
  echo "Cannot edit $file_path — this path is protected (system-under-test, bug reference, eval metrics)." >&2
  exit 2  # Exit code 2 = block the operation
fi

exit 0  # Allow
