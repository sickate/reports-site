"""General capability and task horizon benchmark sources."""

import csv
import io
import math
import re
from datetime import date

import yaml

from common import get

ECI_CSV = 'https://epoch.ai/data/eci_scores.csv'
ECI_URL = 'https://epoch.ai/eci#downloads'
METR_URL = 'https://metr.org/time-horizons/'
AA_URL = 'https://artificialanalysis.ai'

FAMILY_PREFIXES = (
    ('GPT', ('gpt',)), ('o-series', ('o1', 'o3', 'o4')), ('Claude', ('claude',)),
    ('Gemini', ('gemini',)), ('Gemma', ('gemma',)), ('PaLM', ('palm',)),
    ('Grok', ('grok',)), ('Qwen', ('qwen', 'codeqwen', 'qwq', 'qvq')),
    ('DeepSeek', ('deepseek',)), ('Kimi', ('kimi',)), ('GLM', ('glm', 'chatglm', 'codegeex')),
    ('MiniMax', ('minimax', 'abab')), ('MiMo', ('mimo', 'xiaomi mimo')),
    ('Llama', ('llama', 'codellama', 'code llama', 'open_llama')),
    ('Muse', ('muse',)), ('Mistral', ('mistral', 'mixtral', 'magistral', 'devstral', 'codestral', 'ministral')),
    ('Nemotron', ('nemotron', 'nvidia nemotron')), ('Nova', ('nova', 'amazon nova')),
    ('Phi', ('phi',)), ('Yi', ('yi-', 'yi ')), ('InternLM', ('internlm',)),
    ('Ling', ('ling', 'ring', 'bailing')), ('Seed', ('seed', 'doubao')),
    ('Step', ('step',)), ('Solar', ('solar',)), ('Command', ('command',)),
    ('Falcon', ('falcon',)), ('Inkling', ('inkling',)), ('Jamba', ('jamba',)),
    ('K2 Think', ('k2 think', 'k2-think')), ('EXAONE', ('exaone', 'k-exaone')),
    ('Baichuan', ('baichuan',)), ('StarCoder', ('starcoder',)), ('Dbrx', ('dbrx',)),
    ('Granite', ('granite',)), ('Tencent HY', ('hunyuan', 'tencent hy')),
)


def _family(model, vendor):
    name = model.casefold()
    for family, prefixes in FAMILY_PREFIXES:
        if name.startswith(prefixes):
            return family
    return vendor if vendor != 'Unknown' else model


def _record(model, vendor, family, score, unit, protocol, version, url, release,
            settings=None, published=None, **metadata):
    return {
        'model': model, 'vendor': vendor, 'family': family, 'score': score,
        'unit': unit, 'protocol': protocol, 'version': version, 'url': url,
        'release': str(release) if release else None, 'evaluated': None,
        'published': published, 'settings': settings, 'kind': 'independent',
        'environment': 'digital', **metadata,
    }


def eci():
    rows = csv.DictReader(io.StringIO(get(ECI_CSV).text))
    required = {'Model', 'Display name', 'Organization', 'eci', 'date'}
    if not required.issubset(rows.fieldnames or []):
        raise ValueError('Epoch AI General ECI columns have changed')

    records = []
    for row in rows:
        model = row['Display name'] or row['Model']
        vendor = row['Organization'] or 'Unknown'
        score = float(row['eci'])
        if not math.isfinite(score):
            raise ValueError(f'Invalid General ECI score for {model}')
        records.append(_record(
            model, vendor, _family(model, vendor), score, 'index points',
            'General ECI (Bayesian, 2026-11-04)', 'Bayesian 2026-11-04', ECI_URL,
            date.fromisoformat(row['date']),
            settings='Highest published score per benchmark across evaluated settings',
            attribution='Epoch AI, Epoch Capabilities Index (CC BY 4.0)',
            data_url=ECI_CSV, country=row.get('Country (of organization)') or None,
            confidence_low=float(row['eci_ci_low']) if row.get('eci_ci_low') else None,
            confidence_high=float(row['eci_ci_high']) if row.get('eci_ci_high') else None,
        ))
    if not records:
        raise ValueError('Empty Epoch AI General ECI score export')
    return records


# Names and settings used in METR's public chart, keyed by its data identifiers.
METR_MODELS = {
    'gpt2': ('GPT-2', 'OpenAI', 'GPT', None),
    'davinci_002': ('GPT-3', 'OpenAI', 'GPT', 'davinci-002'),
    'gpt_3_5_turbo_instruct': ('GPT-3.5', 'OpenAI', 'GPT', 'GPT-3.5 Turbo Instruct'),
    'gpt_4': ('GPT-4', 'OpenAI', 'GPT', None),
    'gpt_4_turbo': ('GPT-4 Turbo', 'OpenAI', 'GPT', None),
    'gpt_4_1106': ("GPT-4 Nov '23", 'OpenAI', 'GPT', '1106 snapshot'),
    'gpt_4_0125': ("GPT-4 Jan '24", 'OpenAI', 'GPT', '0125 snapshot'),
    'gpt_4o': ('GPT-4o', 'OpenAI', 'GPT', None),
    'gpt_5': ('GPT-5', 'OpenAI', 'GPT', None),
    'gpt_5_2025_08_07': ('GPT-5', 'OpenAI', 'GPT', '2025-08-07 snapshot'),
    'gpt_5_1_codex_max': ('GPT-5.1-Codex-Max', 'OpenAI', 'GPT', None),
    'gpt_5_2': ('GPT-5.2', 'OpenAI', 'GPT', 'high reasoning effort'),
    'gpt_5_3_codex': ('GPT-5.3-Codex', 'OpenAI', 'GPT', 'high reasoning effort'),
    'gpt_5_4': ('GPT-5.4', 'OpenAI', 'GPT', 'xhigh reasoning effort'),
    'gpt-oss-120b': ('gpt-oss-120b', 'OpenAI', 'GPT', None),
    'o1_preview': ('o1-preview', 'OpenAI', 'o-series', None),
    'o1_elicited': ('o1', 'OpenAI', 'o-series', 'METR elicitation'),
    'o1': ('o1', 'OpenAI', 'o-series', None),
    'o3': ('o3', 'OpenAI', 'o-series', None),
    'o4-mini': ('o4-mini', 'OpenAI', 'o-series', None),
    'claude_3_opus': ('Claude 3 Opus', 'Anthropic', 'Claude', None),
    'claude_3_5_sonnet': ('Claude 3.5 Sonnet (June)', 'Anthropic', 'Claude', None),
    'claude_3_5_sonnet_20240620': ('Claude 3.5 Sonnet (June)', 'Anthropic', 'Claude', None),
    'claude_3_5_sonnet_20241022': ('Claude 3.5 Sonnet (October)', 'Anthropic', 'Claude', None),
    'claude_3_7_sonnet': ('Claude 3.7 Sonnet', 'Anthropic', 'Claude', None),
    'claude_4_opus': ('Claude Opus 4', 'Anthropic', 'Claude', None),
    'claude_4_sonnet': ('Claude Sonnet 4', 'Anthropic', 'Claude', None),
    'claude_4_1_opus': ('Claude Opus 4.1', 'Anthropic', 'Claude', None),
    'claude_sonnet_4_5': ('Claude Sonnet 4.5', 'Anthropic', 'Claude', None),
    'claude_opus_4_5': ('Claude Opus 4.5', 'Anthropic', 'Claude', None),
    'claude_opus_4_6': ('Claude Opus 4.6', 'Anthropic', 'Claude', None),
    'claude_mythos_preview_early': ('Claude Mythos Preview (early)', 'Anthropic', 'Claude', None),
    'gemini_2_5_pro_preview': ('Gemini 2.5 Pro Preview', 'Google', 'Gemini', None),
    'gemini_3_pro': ('Gemini 3 Pro', 'Google', 'Gemini', None),
    'gemini_3_1_pro': ('Gemini 3.1 Pro', 'Google', 'Gemini', None),
    'deepseek_r1': ('DeepSeek-R1', 'DeepSeek', 'DeepSeek', None),
    'deepseek_r1_0528': ('DeepSeek-R1-0528', 'DeepSeek', 'DeepSeek', None),
    'deepseek_v3': ('DeepSeek-V3', 'DeepSeek', 'DeepSeek', None),
    'deepseek_v3_0324': ('DeepSeek-V3-0324', 'DeepSeek', 'DeepSeek', None),
    'qwen_2_72b': ('Qwen2-72B', 'Alibaba', 'Qwen', None),
    'qwen_2_5_72b': ('Qwen2.5-72B', 'Alibaba', 'Qwen', None),
    'kimi_k2_thinking': ('Kimi K2 Thinking', 'Moonshot AI', 'Kimi', 'inference via Novita AI'),
    'grok_4': ('Grok 4', 'xAI', 'Grok', None),
}

# Publication dates apply to individually identified additions to the official chart.
METR_PUBLICATIONS = {
    ('1.0', 'deepseek_r1'): '2025-03-06',
    ('1.0', 'claude_3_7_sonnet'): '2025-04-04',
    ('1.0', 'o3'): '2025-04-16',
    ('1.0', 'o4-mini'): '2025-04-16',
    ('1.0', 'grok_4'): '2025-07-20',
    ('1.0', 'claude_sonnet_4_5'): '2025-09-30',
    ('1.0', 'gpt_5_1_codex_max'): '2025-11-19',
    ('1.0', 'kimi_k2_thinking'): '2025-11-19',
    ('1.0', 'claude_opus_4_5'): '2025-12-19',
    ('1.1', 'gemini_3_pro'): '2026-02-03',
    ('1.1', 'gpt_5_1_codex_max'): '2026-02-03',
    ('1.1', 'gpt_5_2'): '2026-02-04',
    ('1.1', 'claude_opus_4_6'): '2026-02-20',
    ('1.1', 'gpt_5_3_codex'): '2026-02-20',
    ('1.1', 'gpt_5_4'): '2026-04-10',
    ('1.1', 'gemini_3_1_pro'): '2026-04-15',
    ('1.1', 'claude_mythos_preview_early'): '2026-05-08',
}


# METR's 2026-11-20 update pools TH1.1 with the new TH2 suite. There is no YAML export
# yet; this is the per-figure JSON behind the headline 50% chart (content-hashed name,
# so re-register it if METR republishes). METR published no pooled 80% series.
METR_TH2_POST = 'https://metr.org/blog/2026-11-20-q4-2026-capability-update/'
METR_TH2_JSON = 'https://metr.org/assets/images/q4-2026-capability-update/cad6b5d98261f80c.json'
METR_TH2_PROTOCOL = 'Time Horizon 2 (pooled, 50% success)'
METR_VENDORS = (('GPT', 'OpenAI'), ('o1', 'OpenAI'), ('o3', 'OpenAI'), ('o4', 'OpenAI'),
                ('Claude', 'Anthropic'), ('Gemini', 'Google'), ('Grok', 'xAI'),
                ('DeepSeek', 'DeepSeek'), ('Kimi', 'Moonshot AI'), ('Qwen', 'Alibaba'))


def parse_metr_th2(doc):
    if doc.get('chart') != 'headline/panel2':
        raise ValueError('Unexpected METR TH2 figure')
    table = next((t for t in doc['panels'][0]['tables'] if t['name'] == 'models'), None)
    rows = [r for r in (table or {}).get('rows', []) if r.get('series') == 'TH1.1 and TH2']
    if not rows:
        raise ValueError('Empty METR TH2 figure')
    records = []
    for row in rows:
        model = row['model']
        vendor = next((v for prefix, v in METR_VENDORS if model.startswith(prefix)), 'Unknown')
        score = float(row['horizon_minutes'])
        if not math.isfinite(score) or score <= 0:
            raise ValueError(f'Invalid METR TH2 estimate for {model}')
        records.append(_record(
            model, vendor, _family(model, vendor), score, 'minutes', METR_TH2_PROTOCOL,
            '2 (pooled TH1.1 + TH2)', METR_TH2_POST, row['released'],
            settings='Pooled TH1.1 + TH2 task suites · 95% CI', published='2026-11-20',
            attribution='METR, Q4 2026 capability update', data_url=METR_TH2_JSON,
            confidence_low=row.get('horizon_minutes_low_95'),
            confidence_high=row.get('horizon_minutes_high_95'),
            frontier=bool(row.get('frontier')),
        ))
    return records


def metr():
    # TH2 sits behind a hashed asset URL that changes when METR republishes. A TH2
    # failure must not stop the 1.0/1.1 series; earlier TH2 rows stay merged in.
    warnings = []
    try:
        records = parse_metr_th2(get(METR_TH2_JSON).json())
    except Exception as exc:
        records = []
        warnings.append(f'METR TH2: {type(exc).__name__}')
    for version in ('1.0', '1.1'):
        data_url = f"https://metr.org/assets/benchmark_results_{version.replace('.', '_')}.yaml"
        data = yaml.safe_load(get(data_url).text)
        benchmark = f'METR-Horizon-v{version}'
        if data['benchmark_name'] != benchmark or not data['results']:
            raise ValueError(f'Unexpected METR Time Horizon {version} export')

        for key, row in data['results'].items():
            # The 1.1 chart carries over three 1.0 estimates for older models.
            if row['benchmark_name'] != benchmark:
                continue
            model_id = key.removesuffix('_inspect')
            model, vendor, family, effort = METR_MODELS.get(
                model_id, (model_id, 'Unknown', model_id, None),
            )
            for threshold in (50, 80):
                metric = row['metrics'].get(f'p{threshold}_horizon_length')
                if not metric or metric.get('estimate') is None:
                    continue
                score = float(metric['estimate'])
                if not math.isfinite(score):
                    raise ValueError(f'Invalid METR estimate for {model}')
                scaffolds = list(filter(None, row.get('scaffolds', [])))
                settings = [effort] if effort else []
                if scaffolds:
                    settings.append('Scaffolds: ' + '; '.join(scaffolds))
                if score > 16 * 60:
                    settings.append('METR flags estimates above 16 hours as unreliable')
                records.append(_record(
                    model, vendor, family, score, 'minutes',
                    f'Time Horizon v{version} ({threshold}% success)', version, METR_URL,
                    row['release_date'], settings=' | '.join(settings) or None,
                    published=METR_PUBLICATIONS.get((version, model_id)),
                    attribution='METR, Task-Completion Time Horizons (CC BY 4.0)',
                    data_url=data_url, confidence_low=metric.get('ci_low'),
                    confidence_high=metric.get('ci_high'),
                ))
    return {'rows': records, 'warnings': warnings}


AA_REPORTS = 'https://artificialanalysiscdn.com/public-reports'
AA_ARTICLES = f'{AA_URL}/articles'

# Selected individual scores from public launch coverage. Keep the score's own
# index version and the model release date separate from its publication date.
AA_CITATIONS = (
    ('pre-v2 (Q1 2025)', None, f'{AA_REPORTS}/china-report-2025-q1-artificial-analysis.pdf#page=3', (
        ('GPT-4o (May 2024)', 'OpenAI', '2024-05-13', None, 76),
        ('o1-preview', 'OpenAI', '2024-09-12', None, 86),
        ('DeepSeek-V3', 'DeepSeek', '2024-12-26', None, 79),
        ('DeepSeek-R1', 'DeepSeek', '2025-01-20', None, 89),
        ('Qwen2.5-72B-Instruct', 'Alibaba', '2024-09-19', None, 77),
    )),
    ('2.0', None, f'{AA_REPORTS}/state-of-ai-2025-q2-highlights-artificial-analysis.pdf#page=16', (
        ('Grok 4', 'xAI', '2025-07-09', None, 73),
        ('o3', 'OpenAI', '2025-04-16', None, 70),
        ('DeepSeek-R1-0528', 'DeepSeek', '2025-05-28', None, 68),
        ('Claude Opus 4', 'Anthropic', '2025-05-22', 'extended thinking', 64),
        ('MiniMax-M1-80k', 'MiniMax', '2025-06-16', '80k thinking budget', 63),
        ('Qwen3-235B-A22B', 'Alibaba', '2025-04-28', 'reasoning', 62),
        ('Kimi K2 (Jul 2025)', 'Moonshot AI', '2025-07-12', None, 58),
        ('Llama 4 Maverick', 'Meta AI', '2025-04-05', None, 51),
    )),
    ('2.0', None, f'{AA_REPORTS}/china-report-2025-q2-highlights-artificial-analysis.pdf#page=6', (
        ('DeepSeek 67B', 'DeepSeek', '2023-11-29', None, 20),
        ('DeepSeek-V2', 'DeepSeek', '2024-05-07', None, 23),
        ('DeepSeek-V3', 'DeepSeek', '2024-12-26', None, 46),
        ('DeepSeek-R1', 'DeepSeek', '2025-01-20', None, 60),
    )),
    ('2.2', '2025-08-15', 'https://pdf.dfcfw.com/pdf/H3_AP202508151728169994_1.pdf#page=11', (
        ('GPT-5', 'OpenAI', '2025-08-07', 'high', 69),
        ('Grok 4', 'xAI', '2025-07-09', None, 68),
        ('o3', 'OpenAI', '2025-04-16', None, 67),
        ('Qwen3-235B-A22B-Thinking (Jul 2025)', 'Alibaba', '2025-07-25', 'reasoning', 64),
        ('Claude Sonnet 4', 'Anthropic', '2025-05-22', 'thinking', 59),
        ('GLM-4.5', 'Z.ai', '2025-07-28', None, 56),
    )),
    ('3.0', None, f'{AA_REPORTS}/state-of-ai-2025-q3-highlights-artificial-analysis.pdf#page=12', (
        ('GPT-5', 'OpenAI', '2025-08-07', 'high', 68),
    )),
    ('4.0', None, f'{AA_REPORTS}/state-of-ai-2025-year-end-highlights-artificial-analysis.pdf#page=14', (
        ('GPT-5.2', 'OpenAI', '2025-12-11', 'xhigh', 51),
        ('Claude Opus 4.5', 'Anthropic', '2025-11-24', None, 50),
        ('Gemini 3 Pro', 'Google DeepMind', '2025-11-18', 'preview, high', 48),
        ('Kimi K2.5', 'Moonshot AI', '2026-01-27', None, 47),
        ('GLM-4.7', 'Z.ai', '2025-12-22', None, 42),
        ('DeepSeek-V3.2', 'DeepSeek', '2025-12-01', None, 42),
        ('Kimi K2 Thinking', 'Moonshot AI', '2025-11-06', None, 41),
    )),
    ('4.1', '2026-06-15', f'{AA_ARTICLES}/artificial-analysis-intelligence-index-v4-1', (
        ('Claude Fable 5', 'Anthropic', '2026-06-09', 'Opus 4.8 fallback', 60),
        ('Claude Opus 4.8', 'Anthropic', '2026-05-28', 'max', 56),
        ('GPT-5.5', 'OpenAI', '2026-04-23', 'xhigh', 55),
        ('Gemini 3.1 Pro', 'Google DeepMind', '2026-02-19', 'preview', 46),
        ('DeepSeek-V4-Pro', 'DeepSeek', '2026-04-24', 'max', 44),
        ('MiniMax-M3', 'MiniMax', '2026-06-01', None, 44),
        ('Kimi K2.6', 'Moonshot AI', '2026-04-20', None, 43),
        ('MiMo-V2.5-Pro', 'Xiaomi', '2026-04-22', None, 42),
    )),
    ('4.1', '2026-07-17', f'{AA_ARTICLES}/four-frontier-launches-in-eight-days-six-labs-now-field-a-model-above-50-on-the-artificial-analysis-intelligence-index', (
        ('GPT-5.6 Sol', 'OpenAI', '2026-07-09', 'max', 59),
        ('Kimi K3', 'Moonshot AI', '2026-07-16', None, 57),
        ('Grok 4.5', 'xAI', '2026-07-08', 'high', 54),
        ('GLM-5.2', 'Z.ai', '2026-06-16', 'max', 51),
        ('Muse Spark 1.1', 'Meta AI', '2026-07-09', 'xhigh', 51),
    )),
    ('4.3', '2026-09-07', f'{AA_ARTICLES}/artificial-analysis-intelligence-index-v4-3', (
        ('Claude Fable 5.1', 'Anthropic', '2026-09-01', 'max with fallback', 53),
        ('GPT-6 Astra', 'OpenAI', '2026-09-03', 'max', 53),
        ('Claude Opus 5', 'Anthropic', '2026-07-24', 'max', 51),
        ('Muse Spark 1.3', 'Meta AI', '2026-09-02', 'max', 48),
        ('GPT-5.6 Sol', 'OpenAI', '2026-07-09', 'max', 47),
        ('GLM-5.3-Flash', 'Z.ai', '2026-08-20', None, 42),
        ('Qwen3.8 2.4T A95B', 'Alibaba', None, None, 40),
        ('DeepSeek V4 Pro 0813', 'DeepSeek', '2026-08-13', 'max', 36),
    )),
    ('4.3.2', '2026-10-26', f'{AA_ARTICLES}/gpt-6-1-terra-pushes-the-cost-efficiency-frontier', (
        ('GPT-6.1 Terra', 'OpenAI', '2026-10-26', 'max', 48),
    )),
    ('5.0', '2026-10-27', f'{AA_ARTICLES}/artificial-analysis-intelligence-index-v5', (
        ('Claude Opus 5.5', 'Anthropic', '2026-09-22', 'max', 58),
        ('GPT-6 Astra', 'OpenAI', '2026-09-03', 'max', 57),
        ('GPT-6.1 Sol', 'OpenAI', '2026-09-29', 'max', 55),
        ('Kimi K3.1 Pro', 'Moonshot AI', '2026-10-23', None, 46),
        ('DeepSeek V4.1 Flash 1017', 'DeepSeek', '2026-10-17', 'max', 32),
        ('GLM-5.3', 'Z.ai', '2026-08-14', 'max', 32),
    )),
    ('5.1', '2026-12-18', f'{AA_ARTICLES}/artificial-analysis-intelligence-index-v5-1', (
        ('Claude Fable 5.2', 'Anthropic', '2026-11-09', 'max', 62),
        ('GPT-6.3 Astra', 'OpenAI', '2026-12-11', 'max', 61),
        ('Gemini 4 Neon', 'Google DeepMind', '2026-11-18', 'xhigh', 59),
        ('Claude Opus 5.5', 'Anthropic', '2026-09-22', 'max', 55),
        ('Gemini 4 Carbon', 'Google DeepMind', '2026-11-10', 'high', 55),
        ('GPT-6.2 Sol', 'OpenAI', '2026-11-17', 'max', 54),
        ('Kimi K3.1 Pro', 'Moonshot AI', '2026-10-23', None, 43),
        ('DeepSeek V4.1 Flash 1214', 'DeepSeek', '2026-12-14', 'max', 38),
        ('Mistral 5 Flash Preview', 'Mistral AI,Nvidia', '2026-12-17', 'max', 37),
        ('Muse Ember 1.1', 'Meta AI', '2026-12-08', 'max', 37),
        ('Amazon Ergo', 'Amazon', '2026-12-01', None, 35),
    )),
    ('5.1', '2026-12-18', f'{AA_ARTICLES}/gemini-helium', (
        ('Gemini Helium', 'Google DeepMind', '2026-12-18', 'xhigh', 55),
        ('Gemini Helium', 'Google DeepMind', '2026-12-18', 'high', 50),
        ('Gemini 4 Hydrogen', 'Google DeepMind', '2026-11-12', 'xhigh', 50),
    )),
    ('5.1', '2026-12-21', f'{AA_ARTICLES}/claude-opus-5-6-and-sonnet-5-6', (
        ('Claude Opus 5.6', 'Anthropic', '2026-12-21', 'max with default fallback', 65),
        ('Claude Opus 5.6', 'Anthropic', '2026-12-21', 'xhigh with default fallback', 62),
        ('Claude Opus 5.6', 'Anthropic', '2026-12-21', 'low with default fallback', 59),
        ('Claude Sonnet 5.6', 'Anthropic', '2026-12-21', 'high with default fallback', 54),
    )),
)


def _aa_record(version, published, url, observation, **metadata):
    model, vendor, release, settings, score = observation
    label = version if version.startswith('pre-v') else f'v{version}'
    return _record(
        model, vendor, _family(model, vendor), score, 'index points',
        f'Intelligence Index {label}', version, url, release, settings, published,
        attribution='Source: Artificial Analysis (artificialanalysis.ai)', **metadata,
    )


def _card_table(repo, expected_heading, score_label, num_models):
    url = f'https://huggingface.co/{repo}'
    text = get(f'{url}/raw/main/README.md').text
    table = [line.strip().strip('|').split('|') for line in text.splitlines()
             if line.strip().startswith('|')]
    table = [[re.sub(r'[*`]', '', cell).strip() for cell in row] for row in table]
    heading = next((row for row in table if row[0] == expected_heading), [])
    scores = next((row for row in table if row[0] == score_label), [])
    if len(heading) != num_models + 1 or len(scores) != len(heading):
        raise ValueError(f'Unexpected Intelligence Index table in {repo}')
    return url, dict(zip(heading[1:], map(float, scores[1:])))


def _aa_model_cards():
    # The card was published during v3.0 and lists that version's ten benchmarks.
    repo = 'MiniMaxAI/MiniMax-M2'
    url, scores = _card_table(repo, 'Metric (AA)', 'AA Intelligence', 8)
    models = {
        'MiniMax-M2': ('MiniMax-M2', 'MiniMax', '2025-10-27', None),
        'Claude Sonnet 4': ('Claude Sonnet 4', 'Anthropic', '2025-05-22', None),
        'Claude Sonnet 4.5': ('Claude Sonnet 4.5', 'Anthropic', '2025-09-29', None),
        'Gemini 2.5 Pro': ('Gemini 2.5 Pro', 'Google DeepMind', '2025-06-05', None),
        'GPT-5 (thinking)': ('GPT-5', 'OpenAI', '2025-08-07', 'thinking'),
        'GLM-4.6': ('GLM-4.6', 'Z.ai', '2025-09-30', None),
        'Kimi K2 0905': ('Kimi K2 0905', 'Moonshot AI', '2025-09-05', None),
        # The December V3.2 release postdates this table. It compares with V3.2-Exp.
        'DeepSeek-V3.2': ('DeepSeek-V3.2-Exp', 'DeepSeek', '2025-09-29', None),
    }
    for name, score in scores.items():
        kind = 'unknown' if name == 'MiniMax-M2' else 'independent'
        yield _aa_record('3.0', '2025-10-27', url, (*models[name], score), kind=kind)

    repo = 'meta-models/Muse-Glimmer-1.5-30B'
    url, scores = _card_table(repo, 'Benchmark', 'Artificial Analysis Intelligence Index<br>(v5.0.2)', 5)
    models = {
        'Muse Glimmer 1.5<br>(xhigh)': ('Muse Glimmer 1.5', 'Meta AI', '2026-12-18', 'xhigh'),
        'Muse Glimmer 1.0<br>(high)': ('Muse Glimmer 1.0', 'Meta AI', None, 'high'),
        'Inkling 2 Mini<br>(xhigh)': ('Inkling 2 Mini', 'Thinking Machines', '2026-11-20', 'xhigh'),
        'Qwen 3.8-27B<br>(xhigh)': ('Qwen3.8-27B', 'Alibaba', '2026-08-14', 'xhigh'),
        'Qwen4-35B-A3B<br>(xhigh)': ('Qwen4-35B-A3B', 'Alibaba', '2026-12-04', 'xhigh'),
    }
    for name, score in scores.items():
        yield _aa_record('5.0.2', '2026-12-18', url, (*models[name], score))

    url = 'https://huggingface.co/inclusionAI/Ling-3.0-flash-VL'
    text = get(f'{url}/raw/main/README.md').text
    score = re.search(
        r'Ling-3\.0-flash-VL achieves a score of \*\*(\d+)\*\* on the Artificial Analysis Intelligence Index v4\.1\.1',
        text,
    )
    if not score:
        raise ValueError('Missing versioned Intelligence Index score in InclusionAI model card')
    yield _aa_record('4.1.1', None, url, (
        'Ling-3.0-flash-VL', 'InclusionAI', None, None, int(score[1]),
    ), kind='unknown')


# DeepSeek V4.1 Flash 1214 is already cited from the v5.1 launch article above.
AA_SNAPSHOTS = (
    ('minimax-m4', 'MiniMax-M4', 'MiniMax'),
)
_MONTHS = ('January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
           'September', 'October', 'November', 'December')


def _aa_snapshot(slug, model, vendor, page=None):
    """Parse one v5.1 Intelligence Index score from a public model page."""
    url = f'{AA_URL}/models/{slug}'
    if page is None:
        from bs4 import BeautifulSoup
        page = BeautifulSoup(get(url).content, 'html.parser').get_text(' ', strip=True)
    if 'Intelligence Index v5.1 incorporates' not in page:
        raise ValueError(f'{slug}: page is not on Intelligence Index v5.1')
    name = re.escape(model)
    score = re.search(rf'{name} \((\w+)\) scores (\d{{1,3}}) on the Artificial Analysis Intelligence Index', page)
    if not score:
        raise ValueError(f'{slug}: Intelligence Index score not found')
    released = re.search(rf'{name} was released on ({"|".join(_MONTHS)}) (\d{{1,2}}), (\d{{4}})', page)
    release = (date(int(released[3]), _MONTHS.index(released[1]) + 1, int(released[2])).isoformat()
               if released else None)
    return _aa_record('5.1', None, url, (model, vendor, release, score[1].lower(), int(score[2])))


def aa():
    """Refresh public model-card results alongside cited historical observations."""
    records = [
        _aa_record(version, published, url, observation)
        for version, published, url, observations in AA_CITATIONS
        for observation in observations
    ]
    records.extend(_aa_model_cards())
    # Versioned v5.1 snapshots read from live model pages. A failed or unrecognised page
    # raises, so the source reports an error and no row is invented.
    for slug, model, vendor in AA_SNAPSHOTS:
        records.append(_aa_snapshot(slug, model, vendor))
    return records
