"""Public evaluations for BEHAVIOR, Table30, LIBERO, and LIBERO-Plus."""

import json
import re
from datetime import date

from bs4 import BeautifulSoup

from common import get


BEHAVIOR_ORIGINAL = 'https://proceedings.mlr.press/v205/li23a.html'
BEHAVIOR_2025 = 'https://behavior.stanford.edu/challenge/archive/2025/leaderboard.html'
BEHAVIOR_2026 = 'https://huggingface.co/spaces/behavior-1k/2026-challenge-leaderboard'
BEHAVIOR_CONFIG = 'https://behavior-1k-2026-challenge-leaderboard.hf.space/config'
ROBOCHALLENGE = 'https://robochallenge.ai'
LIBERO_PLUS = 'https://github.com/sylvestf/LIBERO-plus#-libero-plus-benchmark-leaderboard'
LIBERO_PLUS_RAW = 'https://raw.githubusercontent.com/sylvestf/LIBERO-plus/main/README.md'
LIBERO_CORE_PROTOCOL = 'LIBERO original · 4-suite success rate'
LIBERO_PLUS_PROTOCOL = 'LIBERO-Plus v1 · 10,030-case overall success rate'


def _score_row(model, vendor, family, score, protocol, url, *, unit='%', release=None,
               evaluated=None, published=None, settings=None, kind='independent',
               environment='sim', version=None, submitted=None):
    row = dict(model=model, vendor=vendor, family=family, score=score, unit=unit,
               protocol=protocol, url=url, release=release, evaluated=evaluated,
               published=published, settings=settings, kind=kind, environment=environment)
    if version:
        row['version'] = version
    if submitted:
        row['submitted'] = submitted
    return row


def _source_date(value):
    if not value:
        return None
    try:
        return date.fromisoformat(value[:10]).isoformat()
    except ValueError:
        return None


def _jsonl(url):
    return [json.loads(line) for line in get(url).text.splitlines() if line.strip()]


def _behavior_scores(model, vendor, family, year, conditions, url, q, sr, **metadata):
    if q is not None:
        yield _score_row(model, vendor, family, q, f'BEHAVIOR-1K {year} · {conditions} · Q-score',
                         url, unit='Q-score', version=year, **metadata)
    if sr is not None:
        yield _score_row(model, vendor, family, sr, f'BEHAVIOR-1K {year} · {conditions} · full-task success',
                         url, version=year, **metadata)


def _behavior_2025_rows():
    archive = BEHAVIOR_2026 + '/resolve/main/data/2025_results.jsonl'
    for submission in _jsonl(archive):
        model = submission['team']
        vendor = submission['affiliation']
        if vendor in ('Independent', '1'):
            vendor = model
        for field, split, kind in (('validation', 'public validation', 'self'),
                                   ('test', 'held-out test', 'independent')):
            sr = submission[f'{field}_success_rate']
            yield from _behavior_scores(
                model, vendor, model, '2025', f'{submission["track"]} · {split}', BEHAVIOR_2025,
                submission[f'{field}_q_score'], round(sr * 100, 4) if sr is not None else None,
                kind=kind, submitted=_source_date(submission.get('submitted_at')),
                settings='50 household tasks.',
            )


def _behavior_2026_rows():
    config = get(BEHAVIOR_CONFIG).json()
    headers = ('Rank', 'Team', 'Affiliation', 'Method', 'Q Score', 'Full-task SR', 'Submitted')
    # The current-year table precedes the archived table in the public Gradio app.
    table = next(component['props']['value']['data'] for component in config['components']
                 if component['type'] == 'dataframe' and
                 tuple(component['props'].get('headers', ()))[:len(headers)] == headers)
    if not table:
        raise ValueError('The BEHAVIOR 2026 public leaderboard is empty')
    verified = {row['team']: row for row in _jsonl(BEHAVIOR_2026 + '/resolve/main/data/results.jsonl')
                if row.get('verified') is True}
    for _, team, affiliation, method_html, q_html, success_html, submitted, *_ in table:
        q_cell = BeautifulSoup(q_html, 'html.parser')
        is_verified = q_cell.select_one('.score-badge.verified') is not None
        q = float(q_cell.get_text(' ', strip=True).split()[0])
        sr = float(BeautifulSoup(success_html, 'html.parser').get_text(' ', strip=True).split()[0].rstrip('%'))
        vendor = affiliation if affiliation and affiliation != 'Independent' else team
        tags = ', '.join(tag.get_text(strip=True) for tag in BeautifulSoup(method_html, 'html.parser').select('.method-tag'))
        metadata = verified.get(team, {}) if is_verified else {}
        model = {'The North Star': 'Hierarchical Physical RSI', 'Cyber': 'CyberWAM'}.get(
            team, metadata.get('method') or team) if is_verified else team
        if metadata:
            q = round(metadata['q_score'], 6)
            sr = round(metadata['success_rate'] * 100, 4)
        setup = f'100 household tasks. Team {team}.'
        if tags:
            setup += f' Methods: {tags}.'
        split = 'held-out test' if is_verified else 'public validation'
        yield from _behavior_scores(model, vendor, team, '2026', f'RGB-D · {split}', BEHAVIOR_2026, q, sr,
                                    evaluated=_source_date(metadata.get('evaluated_at')), submitted=_source_date(submitted),
                                    settings=setup, kind='independent' if is_verified else 'self')


def _behavior_research_rows():
    institutions = 'Stanford / UT Austin / NVIDIA / partners'
    for model, rates in (
        ('RL-VMC', (0, 0, 0)),
        ('RL-Prim.', (48, 42, 77)),
        ('RL-Prim.Hist.', (55, 63, 88)),
    ):
        for task, score in zip(('StoreDecoration', 'CollectTrash', 'CleanTable'), rates):
            yield _score_row(model, institutions, 'BEHAVIOR RL baselines', score,
                             f'BEHAVIOR-1K CoRL 2022 · {task} · full-task success',
                             BEHAVIOR_ORIGINAL, published='2023-03-06', version='CoRL 2022',
                             settings='Original benchmark paper, Table 2.', kind='self')
    yield from _behavior_scores('Comet (post-challenge)', 'NVIDIA Research', 'Comet', '2025',
                                'Standard · public validation', 'https://arxiv.org/abs/2512.10071v3',
                                0.3453, 15.0, published='2026-01-05', kind='self',
                                settings='50 household tasks. Updated post-training, Table 1.')


def behavior():
    return [*_behavior_2026_rows(), *_behavior_2025_rows(), *_behavior_research_rows()]


# Explicit aliases for models that RoboChallenge's board labels by submitter or nickname.
TABLE30_MODELS = {
    'Baseline Model': ('π0.5 (RoboChallenge baseline)', 'Physical Intelligence', 'π0.5', '2025-04-22'),
    'VLA-DM0.5': ('VLA-DM0.5', 'KDDI Research', 'DM0.5', None),
    'Lira_generalist': ('Qwen-RobotManip', 'Alibaba Qwen', 'Qwen-RobotManip', '2026-06-16'),
    'pi0': ('π0', 'Physical Intelligence', 'π0', '2024-10-31'),
    'pi0_generalist': ('π0 generalist', 'Physical Intelligence', 'π0', '2024-10-31'),
    'pi0.5': ('π0.5', 'Physical Intelligence', 'π0.5', '2025-04-22'),
    'pi05_generalist': ('π0.5 generalist', 'Physical Intelligence', 'π0.5', '2025-04-22'),
    'openvla-oft': ('OpenVLA-OFT', 'Stanford / UC Berkeley', 'OpenVLA', '2025-02-27'),
    'cogact': ('CogACT', 'Microsoft Research / partners', 'CogACT', '2024-11-28'),
    'GR00T': ('GR00T', 'NVIDIA', 'GR00T', None),
    'GR00T-MULTI': ('GR00T-MULTI', 'NVIDIA', 'GR00T', None),
    'DM0_generalist': ('DM0 generalist', 'Dexmal', 'DM0', None),
    'GigaBrain-0.1': ('GigaBrain-0.1', 'GigaAI', 'GigaBrain', None),
}


# Date exact score pairs from the Table30 launch paper and the Qwen-RobotManip report.
TABLE30_V1_DATES = {
    ('pi0.5', 42.67, 61.84): '2025-10-20',
    ('pi0', 28.33, 46.41): '2025-10-20',
    ('Lira_generalist', 45.0, 59.83): '2026-06-16',
}


def _table30_rows(data, version, url):
    for entry in sorted(data, key=lambda row: row.get('task_count') == 30, reverse=True):
        display = entry['display_name'].strip()
        account = entry['user_name'].strip()
        vendor = entry.get('company_name') or account
        model, vendor, family, release = TABLE30_MODELS.get(display, (display, vendor, display, None))
        evaluated = _source_date(entry.get('last_running_end_time'))
        if version == 'V2':
            coverage = '30 tasks' if entry['task_count'] == 30 else 'partial coverage'
            protocol = f'Table30 V2 · {coverage}'
            settings = (f'{entry["task_count"]}/30 tasks evaluated. Single generalist policy. '
                        f'Submitter: {account}.')
            if display == 'VLA-DM0.5':
                settings += ' Built on Dexmal DM0.5.'
        else:
            protocol = 'Table30 V1 · ' + ('generalist' if entry['is_multi_task_model'] else 'task-specific')
            settings = f'30 physical tabletop tasks. Submitter: {account}.'
        kind = 'self' if vendor == 'Dexmal' else 'independent'
        success = round(entry['success_ratio'] * 100, 2)
        progress = round(entry['score'], 2)
        published = TABLE30_V1_DATES.get((display, success, progress)) if version == 'V1' else None
        for name, value, unit in (('success rate', success, '%'), ('progress score', progress, 'points')):
            yield _score_row(model, vendor, family, value, f'{protocol} · {name}', url, unit=unit,
                             release=release, evaluated=evaluated, submitted=_source_date(entry.get('last_submit_time')),
                             published=published, settings=settings, kind=kind, version=version,
                             environment='real')


def table30():
    endpoint = ROBOCHALLENGE + '/api/v2/leaderboard/leaderboard_table30_v2.json'
    leaderboard = get(endpoint).json()
    if not leaderboard:
        raise ValueError('The Table30 V2 public leaderboard is empty')
    original = ROBOCHALLENGE + '/api/v1/leaderboard/leaderboard_all.json'
    return [*_table30_rows(leaderboard, 'V2', endpoint),
            *_table30_rows(get(original).json(), 'V1', original)]


# Published aggregate results, with the first public date of the model where established.
# The cited evaluation and settings identify reproductions and checkpoint-specific results.
LIBERO_REPORTS = (
    ('Diffusion Policy', 'Columbia / MIT / Toyota Research Institute', 'Diffusion Policy', 72.4,
     '2406.09246v2', '2023-03-07', '2024-09-04', 'independent', 'OpenVLA paper, Table 12. Trained from scratch.'),
    ('Octo', 'Octo Model Team', 'Octo', 75.1, '2406.09246v2', '2024-05-20', '2024-09-04',
     'independent', 'OpenVLA paper, Table 12. Fine-tuned per suite.'),
    ('OpenVLA', 'Stanford / UC Berkeley', 'OpenVLA', 76.5, '2406.09246v2', '2024-06-13', '2024-09-04',
     'self', 'Table 12. Fine-tuned per suite, 500 trials per suite and three seeds.'),
    ('TraceVLA', 'TraceVLA authors', 'TraceVLA', 74.8, '2412.10345', '2024-12-13', '2024-12-13',
     'self', 'Fine-tuned with visual trace prompting.'),
    ('SpatialVLA', 'SpatialVLA authors', 'SpatialVLA', 78.1, '2501.15830', '2025-01-27', '2025-01-27',
     'self', 'Four-suite mean.'),
    ('OpenVLA-OFT', 'Stanford / UC Berkeley', 'OpenVLA', 97.1, '2502.19645', '2025-02-27', '2025-02-27',
     'self', 'Table I. Per-suite fine-tuning, wrist camera and proprioception.'),
    ('OpenVLA-OFT (joint)', 'Stanford / UC Berkeley', 'OpenVLA', 96.8, '2502.19645', '2025-02-27', '2025-02-27',
     'self', 'Table XIV. One joint policy trained on four suites.'),
    ('π0', 'Physical Intelligence', 'π0', 94.2, '2502.19645', '2024-10-31', '2025-02-27',
     'independent', 'OpenVLA-OFT paper, Table I. LIBERO fine-tuned checkpoint.'),
    ('π0-FAST', 'Physical Intelligence', 'π0', 85.5, '2502.19645', '2025-01-16', '2025-02-27',
     'independent', 'OpenVLA-OFT paper, Table I. LIBERO fine-tuned checkpoint.'),
    ('π0.5-KI', 'Physical Intelligence', 'π0.5', 96.0, '2505.23705', '2025-05-29', '2025-05-29',
     'self', 'Table 1. Mean of four suites for knowledge insulation from generalist.'),
    ('UniVLA', 'OpenDriveLab', 'UniVLA', 95.2, '2505.06111v1', '2025-05-09', '2025-05-09',
     'self', 'Table I. 500 trials per suite and three seeds.'),
    ('RIPT-VLA', 'RIPT-VLA authors', 'RIPT-VLA', 97.5, '2505.17016', '2025-05-22', '2025-05-22',
     'self', 'Interactive post-training.'),
    ('SmolVLA (0.45B)', 'Hugging Face', 'SmolVLA', 87.3, '2506.01844', '2025-06-02', '2025-06-02',
     'self', 'Table 2. Robot-pretrained checkpoint.'),
    ('SmolVLA (2.25B)', 'Hugging Face', 'SmolVLA', 88.8, '2506.01844', '2025-06-02', '2025-06-02',
     'self', 'Table 2. Model-size ablation.'),
    ('π0 (SmolVLA reproduction)', 'Physical Intelligence', 'π0', 86.0, '2506.01844', '2024-10-31', '2025-06-02',
     'independent', 'SmolVLA paper, Table 2. Robot-pretrained checkpoint.'),
    ('WorldVLA-512×512', 'Alibaba DAMO Academy', 'WorldVLA', 81.8, '2506.21539', '2025-06-26', '2025-06-26',
     'self', '512×512 observations.'),
    ('π0.5', 'Physical Intelligence', 'π0.5', 96.85,
     'https://github.com/Physical-Intelligence/openpi/blob/35106c9bea0f84584e1a9b3a9ee1ae7aba070532/examples/libero/README.md#results',
     '2025-04-22', '2025-09-03', 'self', 'OpenPI pi05_libero checkpoint fine-tuned for 30,000 steps.'),
    ('X-VLA', '2toINF', 'X-VLA', 98.1, '2510.10274', '2025-10-11', '2025-10-11',
     'self', 'Full LIBERO fine-tuned checkpoint.'),
    ('Cosmos Policy', 'NVIDIA', 'Cosmos Policy', 98.5, '2601.16163', '2026-01-22', '2026-01-22',
     'self', 'LIBERO checkpoint fine-tuned from Cosmos-Predict2-2B.'),
    ('GO-2', 'AgiBot', 'GO', 98.5,
     'https://www.agibot.com/news/newsroom/the-unity-of-reasoning-and-action-agibot-56', '2026-04-09', '2026-04-09',
     'self', 'Mean across four suites.'),
    ('MolmoAct2', 'Ai2', 'MolmoAct', 97.2, '2605.02881', '2026-05-04', '2026-05-04',
     'self', 'Table 8. Fine-tuned on four suites.'),
    ('MolmoAct2-Think', 'Ai2', 'MolmoAct', 98.1, '2605.02881', '2026-05-04', '2026-05-04',
     'self', 'Table 8. Depth and action reasoning checkpoint.'),
    ('RLDX-1', 'RLWRLD', 'RLDX', 97.8,
     'https://github.com/RLWRLD/RLDX-1#comparison-with-other-vlas', '2026-05-06', '2026-11-12',
     'self', 'Four-suite average reported in RLDX-1.1 release.'),
    ('RLDX-1.1', 'RLWRLD', 'RLDX', 97.9,
     'https://github.com/RLWRLD/RLDX-1#comparison-with-other-vlas', '2026-11-12', '2026-11-12',
     'self', 'Video-input checkpoint, fine-tuned on LIBERO.'),
    ('GR00T N1', 'NVIDIA', 'GR00T', 93.9, 'https://xiaomi-robotics-0.github.io/assets/paper.pdf#page=7',
     '2025-03-18', '2026-02-13', 'unknown', 'Xiaomi-Robotics-0 comparison, Table 1.'),
    ('Xiaomi-Robotics-0', 'Xiaomi Robotics', 'Xiaomi Robotics', 98.7,
     'https://xiaomi-robotics-0.github.io/assets/paper.pdf#page=7', '2026-02-13', '2026-02-13',
     'self', 'Table 1. Fine-tuned across four suites.'),
    ('GR00T N1.7', 'NVIDIA', 'GR00T', 97.88, '2609.25562', '2026-03-17', '2026-09-22',
     'independent', 'IndustrialVLA-Bench Table 2 protocol-faithful rows, 50 rollouts per task and three seeds.'),
    ('π0.5', 'Physical Intelligence', 'π0.5', 96.52, '2609.25562', '2025-04-22', '2026-09-22',
     'independent', 'IndustrialVLA-Bench Table 2 protocol-faithful rows, 50 rollouts per task and three seeds.'),
    ('Qwen-RobotManip', 'Alibaba Qwen', 'Qwen-RobotManip', 99.1, '2606.17846', '2026-06-16', '2026-06-16',
     'self', 'Table 3. Standard checkpoint.'),
    ('Qwen-RobotManip-Context', 'Alibaba Qwen', 'Qwen-RobotManip', 99.2, '2606.17846', '2026-06-16', '2026-06-16',
     'self', 'Table 3. Context variant.'),
    ('OpenWAM-VTA', 'Stanford University', 'OpenWAM', 98.6, '2610.07922', '2026-10-06', '2026-10-06',
     'self', 'Video-then-action variant, closed-loop evaluation.'),
    ('WeaveVLA (StarVLA)', 'WeaveVLA authors', 'WeaveVLA', 98.3, '2611.31126', '2026-11-23', '2026-11-23',
     'self', 'Table 1. StarVLA-GR00T backbone.'),
    ('WeaveVLA (π0.5)', 'WeaveVLA authors', 'WeaveVLA', 98.2, '2611.31126', '2026-11-23', '2026-11-23',
     'self', 'Table 1. π0.5 backbone.'),
    ('CogACT2', 'CogACT2 authors', 'CogACT', 99.4, '2611.37948', '2026-11-27', '2026-11-27',
     'self', 'Table 3. Five evaluation repeats.'),
    ('DAGR-WAM', 'DAGR-WAM authors', 'DAGR-WAM', 97.7, '2612.14879', '2026-12-09', '2026-12-09',
     'self', 'Table 2. Four-suite mean with a three-epoch stop-gradient window.'),
)

LIBERO_PLUS_MODELS = {
    'OpenVLA': ('Stanford / UC Berkeley', 'OpenVLA', '2024-06-13'),
    'OpenVLA-OFT': ('Stanford / UC Berkeley', 'OpenVLA', '2025-02-27'),
    'OpenVLA-OFT_w': ('LIBERO-Plus authors', 'OpenVLA', None),
    'OpenVLA-OFT_m': ('Stanford / UC Berkeley', 'OpenVLA', '2025-02-27'),
    'OpenVLA-OFT+ (Ours)': ('LIBERO-Plus authors', 'OpenVLA', '2025-10-15'),
    'NORA': ('DeCLaRe Lab', 'NORA', '2025-04-28'),
    'WorldVLA': ('Alibaba DAMO Academy', 'WorldVLA', '2025-06-26'),
    'UniVLA': ('OpenDriveLab', 'UniVLA', '2025-05-09'),
    'π₀': ('Physical Intelligence', 'π0', '2024-10-31'),
    'π₀-Fast': ('Physical Intelligence', 'π0', '2025-01-16'),
    'RIPT-VLA': ('RIPT-VLA authors', 'RIPT-VLA', '2025-05-22'),
}

LIBERO_PLUS_REPORTS = (
    ('AVA-VLA', 'AVA-VLA authors', 'AVA-VLA', 74.7, '2511.18960', '2025-11-24', '2025-11-24',
     'self', 'Benchmark project lists the author-reported average.'),
    ('MergeVLA', 'MergeVLA authors', 'MergeVLA', 72.2, '2511.18810', '2025-11-24', '2025-11-24',
     'self', 'Benchmark project lists the author-reported average.'),
    ('SRPO', 'SRPO authors', 'SRPO', 82.1, '2511.15605', '2025-11-19', '2025-11-19',
     'self', 'Benchmark project lists the author-reported average.'),
    ('GO-2', 'AgiBot', 'GO', 86.6,
     'https://www.agibot.com/news/newsroom/the-unity-of-reasoning-and-action-agibot-56', '2026-04-09', '2026-04-09',
     'self', 'Zero-shot success rate reported at release.'),
    ('RLDX-1', 'RLWRLD', 'RLDX', 84.3,
     'https://github.com/RLWRLD/RLDX-1/tree/main/run_scripts/eval/libero_plus', '2026-05-06', '2026-05-06',
     'self', 'LIBERO checkpoint reused for LIBERO-Plus.'),
    ('Cosmos Policy', 'NVIDIA', 'Cosmos Policy', 82.2, '2606.17846', '2026-01-22', '2026-06-16',
     'unknown', 'Reported baseline in Qwen-RobotManip Table 4.'),
    ('ABot-M0', 'ABot-M0 authors', 'ABot', 80.5, '2606.17846', None, '2026-06-16',
     'unknown', 'Reported baseline in Qwen-RobotManip Table 4.'),
    ('π0.5', 'Physical Intelligence', 'π0.5', 84.4, '2606.17846', '2025-04-22', '2026-06-16',
     'unknown', 'Reported baseline in Qwen-RobotManip Table 4.'),
    ('Qwen-RobotManip', 'Alibaba Qwen', 'Qwen-RobotManip', 89.0, '2606.17846', '2026-06-16', '2026-06-16',
     'self', 'Table 4. Standard checkpoint.'),
    ('Qwen-RobotManip-Context', 'Alibaba Qwen', 'Qwen-RobotManip', 91.4, '2606.17846', '2026-06-16', '2026-06-16',
     'self', 'Table 4. Context variant.'),
    ('StarVLA-GR00T', 'StarVLA Community', 'StarVLA', 74.9, '2611.31126', None, '2026-11-23',
     'independent', 'WeaveVLA Table 2 reproduction. Overall pooled across all 10,030 tasks.'),
    ('WeaveVLA (StarVLA)', 'WeaveVLA authors', 'WeaveVLA', 82.0, '2611.31126', '2026-11-23', '2026-11-23',
     'self', 'Table 2. StarVLA-GR00T backbone, zero-shot.'),
    ('WeaveVLA (π0.5)', 'WeaveVLA authors', 'WeaveVLA', 87.8, '2611.31126', '2026-11-23', '2026-11-23',
     'self', 'Table 2. π0.5 backbone, zero-shot.'),
    ('CogACT2', 'CogACT2 authors', 'CogACT', 94.6, '2611.37948', '2026-11-27', '2026-11-27',
     'self', 'Table 3. Five evaluation repeats, zero-shot transfer.'),
    ('DAGR-WAM (FLUX.2 9B)', 'DAGR-WAM authors', 'DAGR-WAM', 88.3, '2612.14879', '2026-12-09', '2026-12-09',
     'self', 'Table 1. Episode-weighted mean over all 10,030 cases, zero-shot transfer.'),
)


def _paper_rows(points, protocol, version):
    for model, vendor, family, score, source, release, published, kind, settings in points:
        url = source if source.startswith('https://') else 'https://arxiv.org/abs/' + source
        yield _score_row(model, vendor, family, score, protocol, url, release=release,
                         published=published, kind=kind, settings=settings, version=version)


def _libero_plus_rows():
    rows = get(LIBERO_PLUS_RAW).text.splitlines()
    start = next(index for index, row in enumerate(rows) if 'LIBERO-Plus Benchmark Leaderboard' in row)
    board = []
    for row in rows[start + 3:]:
        if not row.startswith('|'):
            break
        model, *_, total = [cell.strip().strip('*') for cell in row.strip().strip('|').split('|')]
        model = re.match(r'\[([^]]+)\]', model).group(1)
        vendor, family, release = LIBERO_PLUS_MODELS.get(model, (model, model, None))
        fine_tuned_plus = model == 'OpenVLA-OFT+ (Ours)'
        protocol = ('LIBERO-Plus v1 · 10,030-case overall success after LIBERO-Plus fine-tuning'
                    if fine_tuned_plus else LIBERO_PLUS_PROTOCOL)
        label = 'OpenVLA-OFT+' if fine_tuned_plus else {'π₀': 'π0', 'π₀-Fast': 'π0-FAST'}.get(model, model)
        setup = {
            'OpenVLA-OFT+ (Ours)': 'Mix-SFT on LIBERO-Plus.',
            'OpenVLA-OFT_w': 'Wrist observation omitted.',
            'OpenVLA-OFT_m': 'Mix-SFT on original LIBERO suites.',
        }.get(model, 'Benchmark authors evaluated across seven perturbation dimensions.')
        board.append(_score_row(label, vendor, family, float(total), protocol, LIBERO_PLUS,
                                release=release, published='2025-10-15' if model in LIBERO_PLUS_MODELS else None,
                                settings=setup, kind='self' if fine_tuned_plus else 'independent',
                                version='Plus v1'))
    if not board:
        raise ValueError('The LIBERO-Plus public leaderboard is empty')
    return board


def _libero_original_rows():
    # The original paper measured lifelong area under the success-rate curve.
    # Each suite is its own protocol and distinct from later VLA experiments.
    suites = ('Long', 'Spatial', 'Object', 'Goal')
    for model, values in (
        ('Sequential fine-tuning', (0.15, 0.20, 0.26, 0.22)),
        ('Experience Replay', (0.32, 0.56, 0.44, 0.49)),
        ('Elastic Weight Consolidation', (0.02, 0.06, 0.16, 0.06)),
        ('PackNet', (0.25, 0.63, 0.60, 0.75)),
        ('Multi-task training', (0.48, 0.83, 0.54, 0.80)),
    ):
        for suite, score in zip(suites, values):
            yield _score_row(model, 'LIBERO authors', 'ResNet-T', score,
                             f'LIBERO 2023 · {suite} · lifelong AUC', 'https://arxiv.org/abs/2306.03310',
                             unit='AUC', published='2023-06-05', kind='self', version='2023',
                             settings='Table 2. ResNet-T, three random seeds.')


def _plus_papers():
    for row in _paper_rows(LIBERO_PLUS_REPORTS, LIBERO_PLUS_PROTOCOL, 'Plus v1'):
        model = row['model']
        if model == 'MergeVLA':
            row['protocol'] = 'LIBERO-Plus · seven-axis macro average · mixed task'
        elif model == 'SRPO':
            row['protocol'] = 'LIBERO-Plus · seven-axis macro average · augmented data'
            row['settings'] = 'Table 2, with augmented data.'
        elif model == 'AVA-VLA':
            row['settings'] = 'Table 4, one policy per suite.'
        elif model in ('GO-2', 'RLDX-1'):
            row['protocol'] = 'LIBERO-Plus · aggregation unverified'
        elif model == 'Qwen-RobotManip-Context':
            row['aggregation_url'] = 'https://arxiv.org/html/2612.14879v1#S5.SS2'
        elif model in ('π0.5', 'Cosmos Policy', 'ABot-M0', 'Qwen-RobotManip', 'CogACT2'):
            # The seven axis rates reproduce the published overall to one decimal
            # with weights 1599, 1550, 1537, 1142, 1076, 1601 and 1525.
            row['aggregation_url'] = 'https://arxiv.org/html/2611.37948v1#A3.T2'
        elif not ('2611.31126' in row['url'] or '2612.14879' in row['url']):
            row['protocol'] = 'LIBERO-Plus · aggregation unverified'
        yield row


def libero():
    return [*_paper_rows(LIBERO_REPORTS, LIBERO_CORE_PROTOCOL, 'original'),
            *_libero_plus_rows(), *_plus_papers(),
            *_libero_original_rows()]
