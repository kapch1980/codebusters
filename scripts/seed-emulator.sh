#!/bin/sh
# Make an email an admin in the LOCAL emulator (bypasses rules with the emulator's owner token).
# Usage: sh scripts/seed-emulator.sh admin@example.com
EMAIL="${1:-admin@example.com}"
curl -s -X PATCH -H "Authorization: Bearer owner" -H "Content-Type: application/json" \
  "http://127.0.0.1:8080/v1/projects/demo-codebusters/databases/(default)/documents/admins/$EMAIL" \
  -d '{"fields":{"role":{"stringValue":"admin"}}}' > /dev/null && echo "✓ $EMAIL is an admin in the emulator"
