"""Frontier benchmark relay: curated Epoch AI Benchmarking Hub series plus ARC-AGI-3.

One protocol per benchmark, one harness/setting per protocol, best score per model.
"""
import csv
import io
import math
import re
from dataclasses import dataclass
from datetime import date, timedelta
from zipfile import ZipFile

from common import get
from general import _family

EPOCH_DATA = 'https://epoch.ai/data/benchmark_data.zip'
EPOCH_HUB = 'https://epoch.ai/benchmarks'
EPOCH_ATTRIBUTION = 'Epoch AI Benchmarking Hub (CC BY 4.0)'
ARC_EVALUATIONS = 'https://arcprize.org/media/data/evaluations.json'
ARC_MODELS = 'https://arcprize.org/media/data/models.json'
ARC_PAGE = 'https://arcprize.org/leaderboard'
STALE_AFTER = timedelta(days=180)


@dataclass(frozen=True)
class Spec:
    protocol: str
    benchmark: str           # key in Epoch benchmark_metadata.csv / edi_scores.csv
    chain: str
    file: str = None         # overrides metadata source_file (empty for HLE, SWE-bench)
    score: str = None        # overrides metadata score_column
    stderr: str = None
    keep: object = None      # row filter: one harness/setting per protocol
    settings: str = 'Best score across evaluated reasoning settings'
    scale: float = None      # overrides metadata scale (raw * scale = fraction)


def _steps(row):
    match = re.search(r'\((\d+) steps\)', row.get('Agent') or '')
    return match and match[1]


# Chains in relay order. A protocol is superseded by Epoch's superseded_by where set,
# otherwise by the next protocol in its chain. Terminal-Bench runs alongside the coding
# chain and is never superseded by it.
CHAINS = {
    'knowledge': ('MMLU', 'GPQA Diamond', "Humanity's Last Exam"),
    'math': ('OTIS Mock AIME', 'FrontierMath Tiers 1–3 (2025)', 'FrontierMath Tiers 1–3 v2',
             'FrontierMath Tier 4 v2'),
    'abstract_reasoning': ('ARC-AGI-1', 'ARC-AGI-2', 'ARC-AGI-3'),
    'computer_use': ('OSWorld', 'OSWorld 2.0', 'Remote Labor Index'),
    'coding': ('SWE-bench Verified', 'FrontierSWE'),
    'coding_terminal': ('Terminal-Bench 2.0',),
}

# Harness and setting choices. Each comment states why the kept subset is comparable.
BENCHMARKS = (
    # HELM (Stanford CRFM) 5-shot runs only. The other rows are vendor technical reports
    # with mixed shot counts and prompting, i.e. self-reports.
    Spec('MMLU', 'MMLU', 'knowledge', stderr=None,
         keep=lambda r: r.get('Source') == 'Stanford CRFM Leaderboard',
         settings='HELM 5-shot (Stanford CRFM)'),
    # Epoch's own runs, one harness.
    Spec('GPQA Diamond', 'GPQA diamond', 'knowledge', stderr='stderr'),
    # Official HLE leaderboard compilation (no tools; it reports calibration error).
    Spec("Humanity's Last Exam", 'HLE', 'knowledge', file='hle_external.csv', score='Accuracy',
         stderr='Accuracy Standard Error', settings='Official leaderboard, no tools'),
    Spec('OTIS Mock AIME', 'OTIS Mock AIME 2024-2025', 'math', stderr='stderr'),
    Spec('FrontierMath Tiers 1–3 (2025)', 'FrontierMath-2025-02-28-Private', 'math', stderr='stderr'),
    Spec('FrontierMath Tiers 1–3 v2', 'FrontierMath-Tiers-1-3-v2-Private', 'math', stderr='stderr'),
    Spec('FrontierMath Tier 4 v2', 'FrontierMath-Tier-4-v2-Private', 'math', stderr='stderr'),
    # ARC Prize semi-private evaluation as compiled by Epoch (ARC-AGI-1 and -2).
    Spec('ARC-AGI-1', 'ARC-AGI', 'abstract_reasoning', settings='ARC Prize semi-private set'),
    Spec('ARC-AGI-2', 'ARC-AGI-2', 'abstract_reasoning', settings='ARC Prize semi-private set'),
    # OSWorld website runs at the 100-step budget (most common, and the largest budget).
    # 15/50-step runs, rows without a step budget and vendor announcements are dropped.
    Spec('OSWorld', 'OSWorld', 'computer_use',
         keep=lambda r: r.get('Source') == 'OS World Website' and _steps(r) == '100',
         settings='OSWorld leaderboard, 100 steps'),
    # Batch-tool setting only ('batch tool' and 'batched tool' are the same interface).
    # It is the most common setting and the one every frontier entry since 2026-04 uses;
    # 'standard' runs are a different action interface and are dropped.
    Spec('OSWorld 2.0', 'OSWorld 2.0', 'computer_use',
         keep=lambda r: (r.get('Tool setting') or '').strip() in ('batch tool', 'batched tool'),
         settings='Batch-tool setting, 500 steps'),
    Spec('Remote Labor Index', 'Remote Labor Index', 'computer_use',
         settings='Remote Labor Index automation rate'),
    # Epoch's own runs (mini-SWE-agent harness), not vendor-reported numbers.
    Spec('SWE-bench Verified', 'SWE-Bench verified', 'coding', file='swe_bench_verified.csv',
         score='Best score (across scorers)', stderr='stderr', scale=1.0),
    Spec('FrontierSWE', 'FrontierSWE', 'coding',
         keep=lambda r: (r.get('Harness') or '').strip() == 'proximus',
         settings='Proximus harness, mean@5'),
    # Terminus 2 is the benchmark's reference agent and the most common agent in the file.
    Spec('Terminal-Bench 2.0', 'Terminal Bench', 'coding_terminal', stderr='Accuracy SE',
         keep=lambda r: (r.get('Agent') or '').strip() == 'Terminus 2',
         settings='Terminus 2 reference agent'),
)
ARC3 = Spec('ARC-AGI-3', None, 'abstract_reasoning',
            settings='ARC Prize semi-private set, standard harness')


def _rows(archive, name):
    try:
        with archive.open(name) as handle:
            return list(csv.DictReader(io.TextIOWrapper(handle, encoding='utf-8-sig')))
    except KeyError:
        raise ValueError(f'{name} missing from Epoch archive') from None


def _float(value):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    return number if math.isfinite(number) else None


def _date(value):
    return date.fromisoformat(value[:10]).isoformat() if value else None


def _best(rows):
    best = {}
    for row in rows:
        key = (row['protocol'], row['model'])
        if key not in best or row['score'] > best[key]['score']:
            best[key] = row
    return list(best.values())


def _record(spec, model, vendor, score, release, url, attribution, **extra):
    return {
        'model': model, 'vendor': vendor, 'family': _family(model, vendor), 'score': score,
        'unit': '%', 'protocol': spec.protocol, 'version': None, 'url': url,
        'release': release, 'evaluated': None, 'published': None, 'settings': spec.settings,
        'kind': 'independent', 'environment': 'digital', 'attribution': attribution,
        'benchmark': spec.benchmark, **extra,
    }


def _epoch_benchmark(archive, spec, meta, models):
    file = spec.file or meta.get('source_file')
    column = spec.score or meta.get('score_column')
    scale = spec.scale if spec.scale is not None else float(meta['scale'])
    if not file or not column:
        raise ValueError(f'{spec.protocol}: no source file in Epoch metadata')
    rows = _rows(archive, file)
    if rows and column not in rows[0]:
        raise ValueError(f'{spec.protocol}: score column {column!r} missing')
    out = []
    for row in rows:
        version = (row.get('Model version') or '').strip()
        raw = _float(row.get(column))
        if not version or raw is None or (spec.keep and not spec.keep(row)):
            continue
        score = raw * scale * 100
        if not -0.5 <= score <= 100.5:
            raise ValueError(f'{spec.protocol}: score {score} outside 0-100')
        info = models.get(version, {})
        model = info.get('model_group') or row.get('Name') or version
        vendor = row.get('Organization') or info.get('organization') or 'Unknown'
        source = (row.get('Source') or '').strip()
        stderr = _float(row.get(spec.stderr)) if spec.stderr else None
        link = (row.get('Source link') or '').strip()
        out.append(_record(
            spec, model, vendor, round(min(max(score, 0), 100), 4),
            _date(row.get('Release date') or info.get('date')), EPOCH_HUB,
            EPOCH_ATTRIBUTION + (f'; original source: {source}' if source else ''),
            country=row.get('Country') or info.get('country') or None,
            model_version=version,
            best_setting=version.rsplit('_', 1)[1] if '_' in version else None,
            stderr=round(stderr * scale * 100, 4) if stderr is not None else None,
            data_url=EPOCH_DATA,
            source_url=link if link.startswith('https://') else None,
        ))
    if not out:
        raise ValueError(f'{spec.protocol}: no rows after filtering')
    return out


def _superseded(spec, meta, protocol_by_key):
    nxt = meta.get('superseded_by')
    if nxt and nxt in protocol_by_key:
        return protocol_by_key[nxt]
    chain = CHAINS[spec.chain]
    i = chain.index(spec.protocol)
    return chain[i + 1] if i + 1 < len(chain) else None


def _percent(value):
    number = _float(value)
    return round(number * 100, 4) if number is not None else None


def benchmark_meta(specs, rows, metadata, edi, today):
    """Difficulty ladder and relay metadata, one entry per curated protocol."""
    protocol_by_key = {s.benchmark: s.protocol for s in (*BENCHMARKS, ARC3) if s.benchmark}
    out = []
    for spec in specs:
        meta, ladder = metadata.get(spec.benchmark, {}), edi.get(spec.benchmark, {})
        dates = [r['release'] for r in rows if r['protocol'] == spec.protocol and r['release']]
        latest = max(dates) if dates else None
        superseded = _superseded(spec, meta, protocol_by_key)
        # Only the maintainer's own superseded_by retires a benchmark; a later rung in our
        # relay chain does not (OSWorld 2.0 stays active although RLI follows it).
        retired = bool(meta.get('superseded_by'))
        stale = latest is None or date.fromisoformat(latest) < today - STALE_AFTER
        out.append({
            'protocol': spec.protocol, 'benchmark': spec.benchmark, 'chain': spec.chain,
            'chain_order': CHAINS[spec.chain].index(spec.protocol),
            'edi': _float(ladder.get('edi')), 'slope': _float(ladder.get('estimated_slope_scaled')),
            'benchmark_release': meta.get('release_date') or ladder.get('benchmark_release_date') or None,
            'random_baseline': _percent(meta.get('random_baseline')),
            'score_ceiling': _percent(meta.get('score_ceiling')),
            'superseded_by_protocol': superseded,
            'retired_by_maintainer': retired,
            'status': 'historical' if retired or stale else 'active',
            'latest': latest, 'settings': spec.settings,
        })
    return out


def parse_epoch(content, specs=BENCHMARKS, today=None):
    today = today or date.today()
    with ZipFile(io.BytesIO(content)) as archive:
        metadata = {r['benchmark']: r for r in _rows(archive, 'benchmark_metadata.csv')}
        edi = {r['benchmark_name']: r for r in _rows(archive, 'epoch_capabilities_index/edi_scores.csv')}
        models = {r['model_version']: r for r in _rows(archive, 'model_metadata.csv')}
        rows = []
        for spec in specs:
            if spec.benchmark not in metadata:
                raise ValueError(f'{spec.benchmark} missing from Epoch metadata')
            rows.extend(_best(_epoch_benchmark(archive, spec, metadata[spec.benchmark], models)))
    return rows, benchmark_meta(specs, rows, metadata, edi, today)


EFFORT = re.compile(r'\s*\((max|xhigh|high|medium|low|minimal|none)\)$', re.I)


def parse_arc3(evaluations, models):
    """ARC-AGI-3 semi-private scores, standard harness only.

    Provider-adapter runs (a lab-supplied harness, up to 100%) and Kaggle/custom systems
    are separate leaderboards and are excluded."""
    by_id = {m['id']: m for m in models}
    rows = []
    for item in evaluations:
        info = by_id.get(item.get('modelId'), {})
        name = info.get('displayName') or ''
        if (item.get('datasetId') != 'v3_Semi_Private' or not name
                or 'adapter' in item['modelId'] or 'adapter' in name.lower()
                or info.get('modelType') == 'Custom'
                or info.get('providerId') in (None, 'Human', 'bespoke')
                or info['providerId'].startswith('ARC Prize')):
            continue
        score = _float(item.get('score'))
        if score is None or not 0 <= score <= 1:
            raise ValueError('ARC-AGI-3 score outside 0-1')
        effort = EFFORT.search(name)
        model = EFFORT.sub('', name).strip()
        vendor = info['providerId']
        rows.append(_record(
            ARC3, model, vendor, round(score * 100, 4), _date(info.get('modelReleaseDate')),
            ARC_PAGE, 'ARC Prize Foundation, ARC-AGI-3 leaderboard (arcprize.org)',
            model_version=item['modelId'], best_setting=effort[1].lower() if effort else None,
            data_url=ARC_EVALUATIONS,
        ))
    if not rows:
        raise ValueError('No ARC-AGI-3 standard-harness rows')
    return _best(rows)


def parse_and_wrap(content, specs=BENCHMARKS, today=None, extra_rows=(), warnings=()):
    rows, meta = parse_epoch(content, specs, today)
    rows = rows + list(extra_rows)
    if extra_rows:
        meta += benchmark_meta([ARC3], rows, {}, {}, today or date.today())
    return {'rows': rows, 'benchmarks': meta, 'warnings': list(warnings)}


def bench():
    content = get(EPOCH_DATA, timeout=(12, 120)).content
    # ARC-AGI-3 is optional: if its JSON moves, the Epoch series still update and the
    # earlier ARC rows stay in the merged history. The warning is published.
    arc, warnings = [], []
    try:
        arc = parse_arc3(get(ARC_EVALUATIONS).json(), get(ARC_MODELS).json())
    except Exception as exc:
        warnings.append(f'ARC-AGI-3: {type(exc).__name__}')
    result = parse_and_wrap(content, extra_rows=arc, warnings=warnings)
    if not arc:
        result['benchmarks'] += benchmark_meta([ARC3], [], {}, {}, date.today())
    return result


def finalize(source, today=None):
    """Recompute latest/status from the merged history, so a protocol whose fetch
    failed today is judged on the rows it keeps."""
    today = today or date.today()
    for meta in source.get('benchmarks', []):
        dates = [r['release'] for r in source['rows'] if r['protocol'] == meta['protocol'] and r.get('release')]
        meta['latest'] = max(dates) if dates else None
        stale = meta['latest'] is None or date.fromisoformat(meta['latest']) < today - STALE_AFTER
        meta['status'] = 'historical' if meta['retired_by_maintainer'] or stale else 'active'
    return source
