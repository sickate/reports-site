import unittest
from update import refresh

ROW = dict(model='Model', family='M', vendor='V', unit='%', protocol='v1', score=0,
           kind='self', environment='sim', url='https://example.org/', release=None)


class UpdateTest(unittest.TestCase):
    def setUp(self):
        self.first = refresh({}, lambda: [ROW, ROW], 'a')

    def test_idempotent(self):
        result = refresh(self.first, lambda: [ROW], 'b')
        self.assertEqual(result['rows'], [dict(ROW, fetched='a')])
        self.assertEqual(result['success'], 'b')

    def test_preserve_on_error(self):
        for batch in ([], [dict(ROW, score=float('nan'))], [ROW, dict(ROW, score=1)]):
            result = refresh(self.first, lambda: batch, 'b')
            self.assertEqual(result['success'], 'a')
            self.assertTrue(result['error'])
            self.assertEqual(result['rows'], self.first['rows'])

    def test_protocol_and_correction(self):
        result = refresh(self.first, lambda: [dict(ROW, score=3), dict(ROW, protocol='v2')], 'b')
        self.assertEqual([r['score'] for r in result['rows']], [3,0])

    def test_libero_aggregations(self):
        from robots import _plus_papers, LIBERO_PLUS_PROTOCOL
        groups = {r['model']: r['protocol'] for r in _plus_papers()}
        self.assertIn('macro', groups['MergeVLA'])
        self.assertIn('augmented', groups['SRPO'])
        self.assertNotEqual(groups['SRPO'], groups['MergeVLA'])
        self.assertEqual(groups['DAGR-WAM (FLUX.2 9B)'], LIBERO_PLUS_PROTOCOL)
        self.assertIn('unverified', groups['GO-2'])
        self.assertEqual(groups['CogACT2'], LIBERO_PLUS_PROTOCOL)
        self.assertEqual(groups['Qwen-RobotManip-Context'], LIBERO_PLUS_PROTOCOL)

    def test_all_failed_preserves_file(self):
        import json
        import runpy
        import tempfile
        from pathlib import Path
        from unittest.mock import patch
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / 'data.json'
            seed = json.dumps({'sources': {'eci': self.first}, 'updated': 'a'})
            path.write_text(seed)
            with patch('sys.argv', ['update.py', '--output', str(path)]), \
                 patch('subprocess.run', side_effect=TimeoutError), self.assertRaises(SystemExit):
                runpy.run_path(str(Path(__file__).with_name('update.py')), run_name='__main__')
            self.assertEqual(path.read_text(), seed)

    def test_aa_snapshot_never_invents_a_score(self):
        from general import _aa_snapshot
        page = ('Artificial Analysis Intelligence Index v5.1 incorporates 9 evaluations. '
                'MiniMax-M4 (Max) scores 43 on the Artificial Analysis Intelligence Index, placing it '
                'below average. MiniMax-M4 was released on December 3, 2026.')
        row = _aa_snapshot('minimax-m4', 'MiniMax-M4', 'MiniMax', page)
        self.assertEqual((row['score'], row['settings'], row['release'], row['protocol']),
                         (43, 'max', '2026-12-03', 'Intelligence Index v5.1'))
        for broken in (page.replace('scores 43', 'is listed'), page.replace('v5.1 incorporates', 'v5.2 incorporates'), ''):
            with self.assertRaises(ValueError):
                _aa_snapshot('minimax-m4', 'MiniMax-M4', 'MiniMax', broken)
        # A raising adapter keeps prior rows and reports the error instead of adding one.
        result = refresh(self.first, lambda: _aa_snapshot('minimax-m4', 'MiniMax-M4', 'MiniMax', ''), 'b')
        self.assertEqual((result['error'], result['rows'], result['success']), ('ValueError', self.first['rows'], 'a'))

    def test_calendar(self):
        from datetime import datetime
        from scheduler import ZONE, next_run
        morning = datetime(2026, 12, 31, 8, tzinfo=ZONE)
        self.assertEqual(next_run(morning.replace(hour=7, minute=59)), morning)
        self.assertEqual(next_run(morning), datetime(2027, 1, 1, 8, tzinfo=ZONE))


if __name__ == '__main__':
    unittest.main()
