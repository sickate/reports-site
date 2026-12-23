"""Offline tests for the frontier-benchmark adapter (Epoch zip, ARC-AGI-3, METR TH2)."""
import csv
import io
import unittest
from datetime import date
from unittest.mock import patch
from zipfile import ZipFile

from update import refresh

TODAY = date(2026, 12, 23)


def _csv(header, rows):
    out = io.StringIO()
    writer = csv.writer(out)
    writer.writerow(header)
    writer.writerows(rows)
    return out.getvalue()


def _archive():
    files = {
        'benchmark_metadata.csv': _csv(
            ['benchmark', 'in_eci', 'source_file', 'score_column', 'scale', 'random_baseline',
             'score_ceiling', 'release_date', 'superseded_by'],
            [['GPQA diamond', 'True', 'gpqa_diamond.csv', 'Best score (across scorers)', '1.0',
              '0.25', '0.97', '2023-11-20', ''],
             ['OSWorld', 'True', 'os_world_external.csv', 'Score', '0.01', '0.0', '1.0',
              '2024-04-11', ''],
             ['OSWorld 2.0', 'True', 'osworld_2_external.csv', 'Binary accuracy', '1.0', '0.0',
              '1.0', '2026-06-26', '']]),
        'epoch_capabilities_index/edi_scores.csv': _csv(
            ['benchmark_name', 'is_anchor', 'benchmark_release_date', 'edi', 'estimated_slope_scaled'],
            [['GPQA diamond', 'False', '2023-11-20', '133.8', '0.119'],
             ['OSWorld', 'False', '2024-04-11', '146.4', '0.163'],
             ['OSWorld 2.0', 'False', '2026-06-26', '167.6', '0.207']]),
        'model_metadata.csv': _csv(
            ['model_version', 'model_group', 'date', 'display_name', 'organization', 'country'],
            [['gpt-6_max', 'GPT-6', '2026-09-03', 'GPT-6 (max)', 'OpenAI', 'United States of America'],
             ['gpt-6_low', 'GPT-6', '2026-09-03', 'GPT-6 (low)', 'OpenAI', 'United States of America'],
             ['claude-x', 'Claude X', '2026-07-01', 'Claude X', 'Anthropic', 'United States of America']]),
        'gpqa_diamond.csv': _csv(
            ['Model version', 'mean_score', 'Best score (across scorers)', 'Release date',
             'Organization', 'Country', 'stderr'],
            [['gpt-6_low', '0.80', '0.81', '2026-09-03', 'OpenAI', 'United States of America', '0.02'],
             ['gpt-6_max', '0.90', '0.92', '2026-09-03', 'OpenAI', 'United States of America', '0.01'],
             ['', '0.5', '0.5', '2026-01-01', 'Nobody', '', '']]),
        'os_world_external.csv': _csv(
            ['Model version', 'Score', 'Release date', 'Organization', 'Country', 'Agent', 'Source'],
            [['claude-x', '61.4', '2026-02-17', 'Anthropic', 'United States of America',
              'claude-x (100 steps)', 'OS World Website'],
             ['claude-x', '70.0', '2026-02-17', 'Anthropic', 'United States of America',
              'claude-x (15 steps)', 'OS World Website'],
             ['claude-x', '80.0', '2026-02-17', 'Anthropic', 'United States of America',
              'Claude X', 'Anthropic annoucement']]),
        'osworld_2_external.csv': _csv(
            ['Model version', 'Binary accuracy', 'Tool setting', 'Release date', 'Organization',
             'Country', 'Source'],
            [['gpt-6_max', '0.50', 'standard', '2026-09-03', 'OpenAI', 'United States of America',
              'https://osworld-v2.xlang.ai/'],
             ['gpt-6_max', '0.45', 'batched tool', '2026-09-03', 'OpenAI', 'United States of America',
              'https://osworld-v2.xlang.ai/']]),
    }
    out = io.BytesIO()
    with ZipFile(out, 'w') as archive:
        for name, text in files.items():
            archive.writestr(name, text)
    return out.getvalue()


def _specs():
    from bench import BENCHMARKS
    return [s for s in BENCHMARKS if s.protocol in ('GPQA Diamond', 'OSWorld', 'OSWorld 2.0')]


class EpochBenchTest(unittest.TestCase):
    def setUp(self):
        from bench import parse_epoch
        self.rows, self.meta = parse_epoch(_archive(), _specs(), TODAY)
        self.by = {(r['protocol'], r['model']): r for r in self.rows}

    def test_score_scaling_to_percent(self):
        self.assertAlmostEqual(self.by['GPQA Diamond', 'GPT-6']['score'], 92.0)
        self.assertAlmostEqual(self.by['GPQA Diamond', 'GPT-6']['stderr'], 1.0)
        # OSWorld scores are already in percent (metadata scale 0.01).
        self.assertAlmostEqual(self.by['OSWorld', 'Claude X']['score'], 61.4)
        self.assertTrue(all(0 <= r['score'] <= 100 and r['unit'] == '%' for r in self.rows))

    def test_harness_filtering(self):
        # 100-step runs only, vendor announcement dropped; batch-tool setting only.
        self.assertAlmostEqual(self.by['OSWorld', 'Claude X']['score'], 61.4)
        self.assertAlmostEqual(self.by['OSWorld 2.0', 'GPT-6']['score'], 45.0)
        self.assertIn('OS World Website', self.by['OSWorld', 'Claude X']['attribution'])

    def test_best_per_model(self):
        gpqa = [r for r in self.rows if r['protocol'] == 'GPQA Diamond']
        self.assertEqual(len(gpqa), 1)
        self.assertEqual((gpqa[0]['best_setting'], gpqa[0]['model_version']), ('max', 'gpt-6_max'))
        self.assertEqual(gpqa[0]['benchmark'], 'GPQA diamond')
        self.assertEqual(gpqa[0]['release'], '2026-09-03')

    def test_metadata_and_chain(self):
        meta = {m['protocol']: m for m in self.meta}
        gpqa, osw, osw2 = meta['GPQA Diamond'], meta['OSWorld'], meta['OSWorld 2.0']
        self.assertEqual((gpqa['chain'], gpqa['edi'], gpqa['score_ceiling'], gpqa['random_baseline']),
                         ('knowledge', 133.8, 97.0, 25.0))
        self.assertEqual(gpqa['superseded_by_protocol'], "Humanity's Last Exam")
        self.assertEqual(osw['superseded_by_protocol'], 'OSWorld 2.0')
        # OSWorld: last row older than 180 days. A chain successor alone does not retire.
        self.assertEqual((osw['status'], osw2['status'], gpqa['status']), ('historical', 'active', 'active'))
        self.assertEqual(osw2['chain'], 'computer_use')
        self.assertLess(osw['chain_order'], osw2['chain_order'])
        self.assertEqual(osw2['latest'], '2026-09-03')

    def test_missing_file_raises(self):
        from bench import parse_epoch, BENCHMARKS
        with self.assertRaises(ValueError):
            parse_epoch(_archive(), [s for s in BENCHMARKS if s.protocol == 'MMLU'], TODAY)

    def test_download_failure_keeps_previous_rows(self):
        import bench
        previous = refresh({}, lambda: bench.parse_and_wrap(_archive(), _specs(), TODAY), 'a')
        self.assertTrue(previous['benchmarks'])
        with patch('bench.get', side_effect=ConnectionError('offline')):
            result = refresh(previous, bench.bench, 'b')
        self.assertEqual((result['error'], result['success']), ('ConnectionError', 'a'))
        self.assertEqual(result['rows'], previous['rows'])
        self.assertEqual(result['benchmarks'], previous['benchmarks'])


ARC_MODELS = [
    {'id': 'anthropic-claude-opus-5-6-xhigh', 'displayName': 'Claude Opus 5.6 (XHigh)',
     'modelReleaseDate': '2026-12-21T00:00:00.000Z', 'providerId': 'Anthropic', 'modelType': 'CoT'},
    {'id': 'anthropic-claude-opus-5-6-low', 'displayName': 'Claude Opus 5.6 (Low)',
     'modelReleaseDate': '2026-12-21T00:00:00.000Z', 'providerId': 'Anthropic', 'modelType': 'CoT'},
    {'id': 'anthropic-claude-opus-5-6-max-provider-adapter',
     'displayName': 'Claude Opus 5.6 - Provider Adapter (Max)',
     'modelReleaseDate': '2026-12-21T00:00:00.000Z', 'providerId': 'Anthropic', 'modelType': 'CoT'},
    {'id': 'tufa-labs-2026', 'displayName': 'Tufa Labs', 'modelReleaseDate': '2026-12-04T00:00:00.000Z',
     'providerId': 'ARC Prize 2026', 'modelType': 'Custom'},
]
ARC_EVALS = [
    {'datasetId': 'v3_Semi_Private', 'modelId': 'anthropic-claude-opus-5-6-xhigh', 'score': 0.8656},
    {'datasetId': 'v3_Semi_Private', 'modelId': 'anthropic-claude-opus-5-6-low', 'score': 0.7664},
    {'datasetId': 'v3_Semi_Private', 'modelId': 'anthropic-claude-opus-5-6-max-provider-adapter', 'score': 1.0},
    {'datasetId': 'v3_Private_Eval', 'modelId': 'tufa-labs-2026', 'score': 0.72},
    {'datasetId': 'v2_Semi_Private', 'modelId': 'anthropic-claude-opus-5-6-low', 'score': 0.95},
]


class ArcAndMetrTest(unittest.TestCase):
    def test_arc_agi_3_standard_harness_only(self):
        from bench import parse_arc3
        rows = parse_arc3(ARC_EVALS, ARC_MODELS)
        self.assertEqual(len(rows), 1)
        row = rows[0]
        self.assertEqual((row['protocol'], row['model'], row['best_setting'], row['release']),
                         ('ARC-AGI-3', 'Claude Opus 5.6', 'xhigh', '2026-12-21'))
        self.assertAlmostEqual(row['score'], 86.56)

    def test_metr_th2_pooled(self):
        from general import parse_metr_th2
        doc = {'chart': 'headline/panel2', 'panels': [{'tables': [{'name': 'models', 'rows': [
            {'series': 'TH1.1 and TH2', 'model': 'GPT-6 Astra', 'released': '2026-09-03',
             'frontier': True, 'horizon_minutes': 2416.0, 'horizon_minutes_low_95': 792.0,
             'horizon_minutes_high_95': 158701.0},
            {'series': 'TH1.1 and TH2', 'model': 'Claude Opus 5.5', 'released': '2026-09-22',
             'frontier': False, 'horizon_minutes': 2337.0, 'horizon_minutes_low_95': 715.0,
             'horizon_minutes_high_95': 75177.0}]}]}]}
        rows = parse_metr_th2(doc)
        self.assertEqual([r['protocol'] for r in rows], ['Time Horizon 2 (pooled, 50% success)'] * 2)
        self.assertEqual((rows[0]['vendor'], rows[0]['confidence_low'], rows[0]['confidence_high']),
                         ('OpenAI', 792.0, 158701.0))
        self.assertEqual((rows[1]['vendor'], rows[1]['family']), ('Anthropic', 'Claude'))
        with self.assertRaises(ValueError):
            parse_metr_th2(dict(doc, chart='headline/panel3'))


class StatusTest(unittest.TestCase):
    def test_protocol_status(self):
        from update import protocol_status
        sources = {
            'metr': {'rows': [{'protocol': 'Time Horizon v1.1 (50% success)'},
                              {'protocol': 'Time Horizon 2 (pooled, 50% success)'}]},
            'bench': {'rows': [], 'benchmarks': [{'protocol': 'MMLU', 'status': 'historical'}]},
        }
        self.assertEqual(protocol_status(sources), {
            'metr': {'Time Horizon v1.1 (50% success)': 'historical',
                     'Time Horizon 2 (pooled, 50% success)': 'active'},
            'bench': {'MMLU': 'historical'},
        })


if __name__ == '__main__':
    unittest.main()
