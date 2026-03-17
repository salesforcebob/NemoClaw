#!/usr/bin/env bash
# SPDX-FileCopyrightText: Copyright (c) 2026 NVIDIA CORPORATION & AFFILIATES. All rights reserved.
# SPDX-License-Identifier: Apache-2.0
#
# Test Gemini inference routing through OpenShell provider

set -euo pipefail

GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

info() { echo -e "${GREEN}[test-gemini]${NC} $1"; }
fail() { echo -e "${RED}[test-gemini]${NC} $1"; exit 1; }

[ -n "${GOOGLE_API_KEY:-}" ] || fail "GOOGLE_API_KEY required"

info "Testing Gemini provider via inference.local..."

PAYLOAD=$(cat <<'EOF'
{
  "model": "gemini-2.5-flash",
  "messages": [
    {"role": "user", "content": "Say 'hello world' and nothing else."}
  ],
  "max_tokens": 20
}
EOF
)

RESPONSE=$(curl -sS https://inference.local/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d "$PAYLOAD" 2>&1)

if echo "$RESPONSE" | jq -e '.choices[0].message.content' > /dev/null 2>&1; then
  CONTENT=$(echo "$RESPONSE" | jq -r '.choices[0].message.content')
  info "Success: $CONTENT"
  exit 0
else
  fail "Inference failed: $RESPONSE"
fi
