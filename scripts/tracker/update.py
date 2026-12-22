"""Refresh a public snapshot. Each adapter runs with a separate failure boundary."""
import argparse
import importlib
import json
import math
import os
import subprocess
import sys
import tempfile
from datetime import date, datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

GROUPS = {'general': ('aa', 'eci', 'metr'), 'science': ('erdos', 'physics', 'rsi'),
          'robots': ('behavior', 'table30', 'libero')}
SOURCES = {k: group for group, keys in GROUPS.items() for k in keys}


def now():
    return datetime.now(timezone.utc).isoformat(timespec='seconds')


def validate(row):
    for field in ('vendor', 'family', 'model', 'unit', 'protocol', 'url'):
        if not isinstance(row.get(field), str) or not row[field].strip():
            raise ValueError(field)
    link = urlsplit(row['url'])
    if link.scheme != 'https' or not link.hostname or link.username:
        raise ValueError('url')
    if row['kind'] not in ('self', 'independent', 'unknown') or row['environment'] not in ('real', 'sim', 'digital'):
        raise ValueError('provenance')
    if type(row['score']) not in (int, float) or not math.isfinite(row['score']):
        raise ValueError('score')
    for key in ('evaluated', 'published', 'release', 'submitted'):
        if row.get(key):
            date.fromisoformat(row[key])
    return tuple(row.get(k) for k in ('protocol', 'environment', 'unit', 'vendor', 'model',
                                      'settings', 'kind', 'evaluated', 'release', 'published', 'submitted'))


def refresh(previous, fetch, stamp):
    try:
        rows = fetch()
        stamp = stamp or now()
        if not rows:
            raise ValueError('empty')
        merged = {validate(r): r for r in previous.get('rows', [])}
        batch = {}
        for row in rows:
            key = validate(row)
            if key in batch and batch[key]['score'] != row['score']:
                raise ValueError('conflicting scores')
            batch[key] = row
        for key, row in batch.items():
            old = merged.get(key, {})
            if row != {k: v for k, v in old.items() if k != 'fetched'}:
                merged[key] = dict(row, fetched=stamp)
        return dict(rows=list(merged.values()), success=stamp, error=None, received=len(batch))
    except Exception as exc:
        # Never publish exception text, URLs with API keys or local paths.
        print(type(exc).__name__, str(exc)[:180], file=sys.stderr)
        return dict(previous, error=type(exc).__name__, received=0)


def pull(source):
    result = subprocess.run([sys.executable, __file__, '--source', source],
                            timeout=480, stdout=subprocess.PIPE, check=True)
    return json.loads(result.stdout)


def save(path, data):
    with tempfile.NamedTemporaryFile('w', dir=path.parent, delete=False) as out:
        json.dump(data, out, ensure_ascii=False, allow_nan=False, separators=(',', ':'))
        out.write('\n')
    os.replace(out.name, path)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--source', choices=SOURCES)
    parser.add_argument('--output', type=Path, default=Path(__file__).resolve().parents[2] / 'public/data/ai-tracker.json')
    args = parser.parse_args()
    if args.source:
        print(json.dumps(getattr(importlib.import_module(SOURCES[args.source]), args.source)(), allow_nan=False))
    else:
        snapshot = json.loads(args.output.read_text()) if args.output.exists() else {'sources': {}}
        for source in SOURCES:
            previous = snapshot['sources'].get(source, {'rows': [], 'success': None})
            def fetch():
                return pull(source)
            result = refresh(previous, fetch, None)
            snapshot['sources'][source] = result
            print(now(), source, result['received'], len(result['rows']), result['error'] or 'OK', flush=True)
        if all(s['error'] for s in snapshot['sources'].values()):
            sys.exit('All adapters failed. Keeping the last successful snapshot.')
        snapshot['updated'] = now()
        save(args.output, snapshot)
