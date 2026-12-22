"""Local fallback for sessions without a connection to macOS Service Management."""
import fcntl
import os
import subprocess
import sys
import time
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

ZONE = ZoneInfo('Asia/Shanghai')


def next_run(now):
    today = now.replace(hour=8, minute=0, second=0, microsecond=0)
    return today if now < today else today + timedelta(days=1)


def main():
    os.chdir(Path(__file__).resolve().parent)
    os.umask(0o077)
    lock = open('scheduler.pid', 'a+')
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    lock.truncate(0)
    print(os.getpid(), file=lock, flush=True)
    target = datetime.now(ZONE)
    if '--run-now' not in sys.argv:
        target = next_run(target)
    while True:
        print('Scheduled', target.isoformat(), flush=True)
        while (delay := (target - datetime.now(ZONE)).total_seconds()) > 0:
            time.sleep(min(delay, 30))
        try:
            result = subprocess.run(['/bin/bash', 'daily.sh'], timeout=8100)
            print(datetime.now(ZONE).isoformat(), 'exit', result.returncode, flush=True)
        except (OSError, subprocess.TimeoutExpired) as exc:
            print(datetime.now(ZONE).isoformat(), type(exc).__name__, flush=True)
        target = next_run(datetime.now(ZONE))


if __name__ == '__main__':
    main()
