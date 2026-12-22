#!/bin/bash
set -euo pipefail
umask 077
cd "$(dirname "$0")"
target="$HOME/Library/Application Support/InstapReports/ai-tracker"
label=net.instap.reports-ai-tracker
app="$target/Instap Tracker.app"
plist="$app/Contents/Library/LaunchAgents/$label.plist"
binary="$app/Contents/MacOS/Tracker"
domain="gui/$(id -u)"
[[ "$(date +%z)" == +0800 ]] || { echo "Expected Paw in Beijing time"; exit 1; }
mkdir -p "$app/Contents/MacOS" "$(dirname "$plist")"
if [[ -x "$binary" ]] && "$binary" status; then
  "$binary" unregister
fi
python3.12 -m venv "$target/.venv"
uv pip install --python "$target/.venv/bin/python" -r requirements.txt
cp ./*.py daily.sh "$target/"
if [[ ! -s "$target/snapshot.json" ]]; then
  cp ../../public/data/ai-tracker.json "$target/snapshot.json"
fi
python3.12 - "$target" "$label" "$plist" <<'PY'
import plistlib, sys
target, label, plist = sys.argv[1:]
from pathlib import Path
with (Path(plist).parents[2] / 'Info.plist').open('wb') as out:
    plistlib.dump(dict(CFBundleIdentifier=label+'.app', CFBundleName='Instap Tracker',
                       CFBundleExecutable='Tracker', CFBundleVersion='1', CFBundlePackageType='APPL',
                       LSUIElement=True), out)
with open(plist, 'wb') as out:
    plistlib.dump(dict(Label=label, BundleProgram='Contents/MacOS/Tracker', ProgramArguments=['Tracker', 'refresh'],
                       WorkingDirectory=target, StartCalendarInterval=dict(Hour=8,Minute=0),
                       StandardErrorPath=target+'/daily.log', StandardOutPath=target+'/daily.log'),out)
PY
plutil -lint "$plist"
clang -fobjc-arc -framework Foundation -framework ServiceManagement service.m -o "$binary"
codesign --force --sign - "$app"
codesign --verify "$app"
"$binary" register
launchctl print "$domain/$label"
