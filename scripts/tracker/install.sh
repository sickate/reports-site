#!/bin/bash
set -euo pipefail
umask 077
cd "$(dirname "$0")"
target="$HOME/Library/Application Support/InstapReports/ai-tracker"
label=net.instap.reports-ai-tracker
plist="$target/$label.plist"
domain="gui/$(id -u)"
[[ "$(date +%z)" == +0800 ]] || { echo "Expected Paw in Beijing time"; exit 1; }
mkdir -p "$target"
python3.12 -m venv "$target/.venv"
uv pip install --python "$target/.venv/bin/python" -r requirements.txt
cp ./*.py daily.sh "$target/"
if [[ ! -s "$target/snapshot.json" ]]; then
  cp ../../public/data/ai-tracker.json "$target/snapshot.json"
fi
python3.12 - "$target" "$label" "$plist" <<'PY'
import plistlib, sys
target, label, plist = sys.argv[1:]
with open(plist, 'wb') as out:
    plistlib.dump(dict(Label=label, ProgramArguments=['/bin/bash',target+'/daily.sh'],
                       WorkingDirectory=target, StartCalendarInterval=dict(Hour=8,Minute=0),
                       StandardErrorPath=target+'/daily.log', StandardOutPath=target+'/daily.log'),out)
PY
plutil -lint "$plist"
if launchctl print "$domain/$label" >/dev/null 2>&1; then
  launchctl bootout "$domain/$label"
fi
launchctl bootstrap "$domain" "$plist"
launchctl print "$domain/$label"
