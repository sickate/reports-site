"""Collect public research-benchmark scores from their maintainers and papers."""
import csv
import io
import json
import re
from urllib.parse import urljoin
from zipfile import ZipFile

from bs4 import BeautifulSoup

from common import get

EPOCH_DATA = 'https://epoch.ai/data/benchmark_data.zip'
ERDOS_PAGE = 'https://epoch.ai/benchmarks/frontiermath-erdos'
ERDOS_LAUNCH = 'https://epoch.ai/latest/announcing-frontiermath-erdos'
ERDOS_SCALING = 'https://epoch.ai/publications/inference-scaling-research-mathematics'
ERDOS_STANDARD = 'FrontierMath Erdős · 68 problems · $300 and 72 h per problem'
PHYSICS_PAGE = 'https://www.benchflow.ai/frontierphysics'
PHYSICS_PAPER = 'https://arxiv.org/html/2611.06910v1'
FEYNMAN_REPORT = 'https://www.benchflow.ai/feynman/blog'
RSI_PAGE = 'https://www.vals.ai/benchmarks/rsi_index'
RSI_LEGACY = 'https://www.vals.ai/models/anthropic_claude-fable-5-1'
RSI_LEGACY_OPUS_55 = 'https://www.vals.ai/models/anthropic_claude-opus-5-5'
RSI_HELIUM = 'https://www.vals.ai/models/google_gemini-helium'

# Normalize publisher-specific organization labels across these adapters.
VENDORS = {
    'Claude': 'Anthropic', 'Gemini': 'Google DeepMind', 'Google': 'Google DeepMind',
    'Grok': 'xAI', 'SpaceXAI': 'xAI', 'Moonshot': 'Moonshot AI', 'MoonshotAI': 'Moonshot AI',
    'Thinking Machines': 'Thinking Machines Lab', 'Zhipu AI': 'Z.ai', 'Meta AI': 'Meta',
}
FAMILIES = {
    'OpenAI': 'GPT', 'Anthropic': 'Claude', 'Google DeepMind': 'Gemini', 'xAI': 'Grok',
    'Moonshot AI': 'Kimi', 'Z.ai': 'GLM', 'Alibaba': 'Qwen', 'DeepSeek': 'DeepSeek',
    'Meta': 'Muse', 'Xiaomi': 'MiMo', 'Mistral': 'Mistral', 'MiniMax': 'MiniMax',
    'Thinking Machines Lab': 'Inkling', 'BenchFlow': 'Feynman', 'Tencent': 'Hy',
    'NVIDIA': 'Nemotron',
}
EFFORT = re.compile(r'\s+\((max|xhigh|high|medium|low|none)\)$', re.I)


def _score(model, vendor, score, unit, protocol, url, *, release=None, evaluated=None,
           published=None, settings=None, kind='independent', version=None):
    vendor = VENDORS.get(vendor, vendor)
    family = FAMILIES.get(vendor, model.split()[0])
    return dict(model=model, vendor=vendor, family=family, score=score, unit=unit,
                protocol=protocol, url=url, release=release, evaluated=evaluated,
                published=published, settings=settings, kind=kind, environment='digital',
                version=version)


def _epoch_rows(archive, file):
    with archive.open(file) as handle:
        return list(csv.DictReader(io.TextIOWrapper(handle, encoding='utf-8-sig')))


def _epoch_archive():
    with ZipFile(io.BytesIO(get(EPOCH_DATA).content)) as archive:
        return (_epoch_rows(archive, 'frontiermath_erdos.csv'),
                _epoch_rows(archive, 'model_metadata.csv'))


def _solved(score):
    count = float(score) * 68
    if not 0 <= count <= 68 or abs(count - round(count)) > 0.06:
        raise ValueError('Erdős score does not correspond to a solved count out of 68')
    return round(count)


def erdos():
    runs, models = _epoch_archive()
    model_by_version = {item['model_version']: item for item in models}
    launch_versions = {'gpt-6-astra_max', 'gpt-5.6-sol_max', 'gpt-5.5_xhigh',
                       'claude-fable-5-1_max', 'claude-fable-5_max'}
    rows = []
    for run in runs:
        version = run['Model version']
        model = model_by_version.get(version, {})
        label = model.get('model_group') or EFFORT.sub('', model.get('display_name') or version)
        effort = version.rsplit('_', 1)[-1] if '_' in version else None
        initial = version in launch_versions
        rows.append(_score(label, run['Organization'], _solved(run['mean_score']), 'solved/68',
                           ERDOS_STANDARD, ERDOS_LAUNCH if initial else ERDOS_PAGE,
                           release=run['Release date'] or None,
                           evaluated=run['Started at'][:10] or None,
                           published='2026-09-01' if initial else None,
                           settings=f'{effort} reasoning · one attempt' if effort else 'One attempt',
                           version='August 2026 set'))

    # Figures 1–4 and footnote 7 in Epoch's December scaling study. Larger experiments
    # use a metered budget; released GPT-6.2 Astra prices were lower and vary by method.
    study_runs = [
        ('GPT-6 Astra', 4, '32 independent attempts', 'USD 9,600', '2026-09-03', 'figure-4'),
        ('GPT-6 Astra', 6, 'long trajectory', 'USD 9,600', '2026-09-03', 'figure-4'),
        ('GPT-6 Astra', 5, '32-agent swarm', 'USD 9,600', '2026-09-03', 'figure-4'),
        ('GPT-6.2 Astra', 10, '32 independent attempts', 'USD 9,600 metered', '2026-11-17', 'figure-2'),
        ('GPT-6.2 Astra', 14, 'long trajectory', 'USD 9,600 metered', '2026-11-17', 'figure-2'),
        ('GPT-6.2 Astra', 17, '32-agent swarm', 'USD 5,721 at release prices', '2026-11-17', 'figure-3'),
        ('GPT-6.2 Astra', 11, '32-agent tree swarm', 'USD 4,280 at release prices', '2026-11-17', 'figure-3'),
        ('GPT-6.2 Astra', 14, '32-agent swarm', 'USD 4,280 at release prices', '2026-11-17', 'figure-3'),
    ]
    for model, solved, setup, budget, release, section in study_runs:
        rows.append(_score(model, 'OpenAI', solved, 'solved/68',
                           f'FrontierMath Erdős · 68 problems · {budget} per problem · {setup}',
                           f'{ERDOS_SCALING}#{section}', release=release, published='2026-12-16',
                           settings=setup, version='August 2026 set'))
    rows.append(_score('GPT-6.2 Astra', 'OpenAI', 8, 'solved/68', ERDOS_STANDARD,
                       f'{ERDOS_SCALING}#figure-4', release='2026-11-17', published='2026-12-16',
                       settings='One attempt · separate scaling-study run', version='August 2026 set'))
    return rows


def _benchflow_rows(page, release_dates, original_scores):
    # Only the configurations present in the dated 2 December audit inherit that date.
    audited = {('Claude Fable 5.2', 'Claude Code'): 33.3, ('Claude Sonnet 5.5', 'Claude Code'): 27.4,
               ('GPT-6.2 Astra', 'Codex'): 26.8, ('Gemini 4 Neon', 'Antigravity'): 23.2,
               ('GPT-6.2 Sol', 'Codex'): 21.4, ('Gemini 4 Carbon', 'Antigravity'): 19,
               ('Muse Wonder Full', 'Muse Code'): 10.1, ('Inkling 2 Small', 'Claude Code'): 3}
    leaderboard = page.select_one('#leaderboard')
    protocol = 'FrontierPhysics v0.1 · BenchFlow audited Pass@1 · 56 tasks × 3 attempts · 10 h'
    rows = []
    for item in leaderboard.select('[role="row"].lb-c'):
        label = item.select_one('.lb-nm .nm').get_text(' ', strip=True)
        model = EFFORT.sub('', label)
        # BenchFlow's configuration slug specifies the October 17 checkpoint.
        if model == 'DeepSeek V4.1 Flash':
            model = 'DeepSeek V4.1 Flash 1017'
        effort = EFFORT.search(label)
        harness = item.select_one('.lb-nm .sr-only').get_text(' ', strip=True).lstrip(', ')
        vendor = item.select_one('.lab-mark title').get_text(' ', strip=True)
        number = float(next(item.select_one('.lb-v').stripped_strings))
        settings = f'{harness} · {effort[1]} reasoning' if effort else harness
        in_paper = original_scores.get(label) == number
        source = f'{PHYSICS_PAPER}#A6.T8' if in_paper else f'{PHYSICS_PAGE}#leaderboard'
        rows.append(_score(model, vendor, number, '%', protocol, source,
                           release=release_dates.get(_model_key(model)),
                           published='2026-11-04' if in_paper else (
                               '2026-12-02' if audited.get((model, settings)) == number else None),
                           settings=settings, version='0.1'))
    if not rows:
        raise ValueError('BenchFlow did not publish any leaderboard rows')
    return rows


def _feynman_rows(release_dates):
    # The paper republishes AA experiments on 54 tasks with the two omitted tasks
    # included as unsolved. Its GLM baseline is a mean rubric score instead of Pass@1.
    page = BeautifulSoup(get(FEYNMAN_REPORT).content, 'html.parser')
    published = page.select_one('time[datetime]')['datetime']
    table = page.select_one('table.rows')
    entries = {
        'Feynman-0 Flash': ('BenchFlow', 'first valid trial · 56 tasks · 6–42 h', 'self'),
        'GLM-5.3-Flash': ('Z.ai', 'AA rubric score · 54 tasks rescaled to 56', 'independent'),
        'Gemini 4 Hydrogen': ('Google DeepMind', 'AA Pass@1 · 54 tasks rescaled to 56', 'independent'),
        'Muse Wonder': ('Meta', 'AA Pass@1 · 54 tasks rescaled to 56', 'independent'),
        'Qwen4 Max': ('Alibaba', 'AA Pass@1 · 54 tasks rescaled to 56', 'independent'),
        'Tencent Hy4': ('Tencent', 'AA Pass@1 · 54 tasks rescaled to 56', 'independent'),
        'GPT-6 Luna': ('OpenAI', 'AA Pass@1 · 54 tasks rescaled to 56', 'independent'),
        'Nemotron 3.5 Super VL': ('NVIDIA', 'AA Pass@1 · 54 tasks rescaled to 56', 'independent'),
    }
    rows = []
    for tr in table.select('tbody tr'):
        cells = tr.find_all(['td', 'th'], recursive=False)
        model = next(cells[0].stripped_strings)
        if model not in entries:
            continue
        vendor, setup, kind = entries[model]
        score = float(next(cells[1].stripped_strings))
        settings = 'Claude Code 2.1.285 · first trial · all 56 tasks' if kind == 'self' else 'Stirrup · 3 attempts per task'
        release = published if model == 'Feynman-0 Flash' else release_dates.get(_model_key(model))
        rows.append(_score(model, vendor, score, '%', f'FrontierPhysics v0.1 · {setup}',
                           FEYNMAN_REPORT, release=release, published=published, settings=settings,
                           kind=kind, version='0.1'))
    if not rows:
        raise ValueError('BenchFlow model paper is missing FrontierPhysics rows')
    return rows


def physics():
    page = BeautifulSoup(get(PHYSICS_PAGE).content, 'html.parser')
    _, models = _epoch_archive()
    release_dates = {_model_key(m['model_group']): m['date'] for m in models
                     if m['model_group'] and m['date']}
    release_dates[_model_key('DeepSeek V4.1 Flash 1017')] = '2026-10-17'
    paper = BeautifulSoup(get(PHYSICS_PAPER).content, 'html.parser')
    original_scores = {}
    for tr in paper.select('[id="A6.T8"] tbody tr')[2:]:
        cells = tr.find_all('td', recursive=False)
        label = cells[0].get_text(' ', strip=True).removesuffix(' †')
        original_scores[label] = float(cells[1].get_text(strip=True))
    if not original_scores:
        raise ValueError('FrontierPhysics paper Pass@1 table is missing')
    return _benchflow_rows(page, release_dates, original_scores) + _feynman_rows(release_dates)


def _asset_url(source, asset, prefix):
    links = re.findall(r'"(\./' + re.escape(prefix) + r'[^"/]+)"', asset)
    if not links:
        raise ValueError(f'Vals RSI missing {prefix} asset')
    link = urljoin(source, links[0])
    if not link.startswith('https://www.vals.ai/_astro/'):
        raise ValueError('Unexpected Vals asset host')
    return link


def _model_key(label):
    return re.sub(r'[\W_]+', '', label.casefold())


def _rsi_harnesses(page):
    harnesses = {}
    for label in page.select('#benchmark-content span.break-words'):
        harness = label.find_next_sibling('span')
        if harness and 'foreground-secondary' in harness.get('class', []):
            key = _model_key(EFFORT.sub('', label.get_text(' ', strip=True)))
            harnesses[key] = harness.get_text(' ', strip=True)
    return harnesses


def rsi():
    page = BeautifulSoup(get(RSI_PAGE).content, 'html.parser')
    island = page.select_one('astro-island[component-url*="RsiBenchmarkView."]')
    view_url = urljoin(RSI_PAGE, island['component-url'])
    if not view_url.startswith('https://www.vals.ai/_astro/'):
        raise ValueError('Unexpected Vals benchmark view host')
    view = get(view_url).text
    dataset = get(_asset_url(view_url, view, 'benchmark_view_rsi_index.')).text
    registry = get(_asset_url(view_url, view, 'constants.')).text
    version = re.search(r'\bversion:`([\d.]+)`', dataset)[1]
    overall = json.loads(re.search(r'JSON\.parse\(`({"overall".*?})`\)', dataset)[1])['overall']
    harnesses = _rsi_harnesses(page)
    protocol = f'Vals RSI Index v{version} · four tasks · 24/24/12/30 h · published fallback'
    rows = []
    for key, result in overall.items():
        model = re.search(r'"' + re.escape(key) + r'":\{company:`[^`]+`,country:`[^`]+`,'
                          r'label:`([^`]+)`,release_date:(?:`(\d{4}-\d{2}-\d{2})`|null)', registry)
        label, release = model.groups()
        if key == 'anthropic/claude-opus-5':
            # Use Anthropic's general availability date, as in Epoch's metadata.
            release = '2026-07-24'
        vendor = result['provider']
        model_name = EFFORT.sub('', label)
        harness = result['harness'] or harnesses.get(_model_key(model_name))
        effort = result['reasoning_effort']
        notes = [harness, f'{effort} reasoning' if effort else None]
        if key == 'anthropic/claude-fable-5':
            notes.append('Opus 4.8 fallback in compression, LM training and harness engineering')
        if key == 'anthropic/claude-opus-5-6':
            notes.append('Opus 5.5 fallback in compression and LM training')
        if key == 'openai/gpt-ada':
            notes.append('Post-training internet limited to approved domains and GET requests')
        rows.append(_score(model_name, vendor, round(result['accuracy'] / 100, 4), 'index',
                           protocol, RSI_PAGE, release=release, settings=' · '.join(filter(None, notes)) or None,
                           version=version))

    # Vals' December 18 model update includes one result missing from the chart's
    # data asset. Keep the dated publication until the complete chart supplies it.
    if version == '1.1' and 'google/gemini-helium' not in overall:
        rows.append(_score('Gemini Helium', 'Google DeepMind', 0.2741, 'index', protocol,
                           RSI_HELIUM, release='2026-12-18', published='2026-12-18',
                           settings='Antigravity · high reasoning', version=version))

    # Vals' dated release notes retained these original five-task scores.
    legacy_protocol = 'Vals RSI Index · original five-task benchmark'
    legacy = [('Claude Fable 5.1', 0.3503, '2026-09-01', '2026-09-04', RSI_LEGACY),
              ('Claude Opus 5', 0.3210, '2026-07-24', '2026-09-04', RSI_LEGACY),
              ('Claude Opus 5.5', 0.3713, '2026-09-22', '2026-09-22', RSI_LEGACY_OPUS_55)]
    for model, score, release, published, source in legacy:
        rows.append(_score(model, 'Anthropic', score, 'index', legacy_protocol, source,
                           release=release, published=published, version='original'))
    return rows
