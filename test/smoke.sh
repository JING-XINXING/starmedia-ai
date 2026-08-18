#!/usr/bin/env bash
# StarMedia AI 冒烟：首页 HTTP 状态（需先 npm run dev）
set -euo pipefail
BASE="${STARMEDIA_URL:-http://127.0.0.1:48715}"
code="$(curl -s -o /dev/null -w "%{http_code}" "$BASE")"
if [ "$code" != "200" ] && [ "$code" != "307" ] && [ "$code" != "308" ]; then
  echo "unexpected status: $code"
  exit 1
fi
echo "starmedia-ai home status: $code"
