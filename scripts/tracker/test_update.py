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
