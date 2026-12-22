#!/bin/bash
set -euo pipefail
umask 077
cd "$(dirname "$0")"
exec >>daily.log 2>&1
echo "$(date -u) starting daily refresh"
cp snapshot.json previous.json
.venv/bin/python -u update.py --output snapshot.json
# Only a validated, complete JSON document is made visible. No executable files are synced.
for attempt in 1 2 3; do
  if ssh -o BatchMode=yes -o ConnectTimeout=15 -o ServerAliveInterval=20 tzhu@maru '
    set -eu
    cd /var/www/reports/scripts
    tmp=$(mktemp .ai-tracker.XXXXXXXX)
    trap '\''unlink "$tmp"'\'' EXIT
    cat > "$tmp"
    python3 -m json.tool "$tmp" >/dev/null
    chmod 644 "$tmp"
    mv -f "$tmp" ai-tracker.json
    trap - EXIT
  ' < snapshot.json && curl --fail --silent --show-error --max-time 45 "https://reports.instap.net/scripts/ai-tracker.json?t=$(date +%s)" | cmp -s snapshot.json -; then
    echo "$(date -u) published and verified $(shasum -a 256 snapshot.json)"
    exit 0
  fi
  echo "sync or verification failed (attempt $attempt)"
  sleep $((attempt * 10))
done
exit 1
