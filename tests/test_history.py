from pathlib import Path
import unittest,json
class TestArchive(unittest.TestCase):
    def test_ids_sources_and_events(self):
        rows=json.loads((Path(__file__).resolve().parents[1]/'web/study.json').read_text())['events']
        self.assertEqual(len({r['id'] for r in rows}),len(rows))
        self.assertEqual(sum(r['kind']=='Failure' and r['country']=='ca' for r in rows),43)
        self.assertTrue(all(r['year']<=2025 and r['kind']=='Failure' for r in rows if r['country']=='us'))
        self.assertTrue(all(r.get('source','').startswith('https://') for r in rows if r['kind']!='Failure'))
        self.assertIn('2023-03-10',[r.get('date') for r in rows if 'SILICON VALLEY BANK' in r['name']])
        self.assertTrue({'Asset purchase','Failure'}<={r['kind'] for r in rows if 'Central Guaranty Trust' in r['name']})
