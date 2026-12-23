#!/bin/bash
# Install or update the daily AI tracker job on Paw as a launchd LaunchAgent.
# Idempotent: re-run after every merged change to scripts/tracker to sync the runtime copy.
set -euo pipefail
umask 077
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
target="$HOME/Library/Application Support/InstapReports/ai-tracker"
label=net.instap.reports-ai-tracker
plist="$HOME/Library/LaunchAgents/$label.plist"
domain="gui/$(id -u)"
[[ "$(date +%z)" == +0800 ]] || { echo "Expected Asia/Shanghai time (launchd uses local time)"; exit 1; }

mkdir -p "$target" "$(dirname "$plist")"
[[ -x "$target/.venv/bin/python" ]] || python3.12 -m venv "$target/.venv"
uv pip install --quiet --python "$target/.venv/bin/python" -r requirements.txt
cp ./*.py daily.sh requirements.txt "$target/"
# Earlier scheduling modes; their files must not linger next to the launchd job.
rm -rf "$target/scheduler.py" "$target/Instap Tracker.app" "$target/daily.plist" "$target/register.plist" \
  "$target/scheduler.log" "$target/scheduler.pid"
if [[ ! -s "$target/snapshot.json" ]]; then
  cp ../../public/data/ai-tracker.json "$target/snapshot.json"
fi

python3 - "$target" "$label" "$plist" <<'PY'
import plistlib, sys
target, label, plist = sys.argv[1:]
with open(plist, 'wb') as out:
    plistlib.dump(dict(
        Label=label,
        ProgramArguments=['/bin/bash', f'{target}/daily.sh'],
        WorkingDirectory=target,
        # Local time; install refuses to run unless the machine is on +0800.
        StartCalendarInterval=dict(Hour=8, Minute=0),
        EnvironmentVariables=dict(PATH='/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin'),
        StandardOutPath=f'{target}/launchd.log',
        StandardErrorPath=f'{target}/launchd.log',
        ProcessType='Background',
    ), out)
PY
plutil -lint "$plist"
launchctl bootout "$domain/$label" 2>/dev/null || true
# bootout returns before launchd has released the job; bootstrap can fail with EIO until it has.
for try in 1 2 3 4 5; do
  launchctl bootstrap "$domain" "$plist" && break
  [[ $try == 5 ]] && exit 1
  sleep 1
done
launchctl print "$domain/$label" | grep -E '^\s*(state|path|program) ='
echo "Installed $label; run once now with: launchctl kickstart $domain/$label"
