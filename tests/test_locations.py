import unittest,json
from scripts.locations import config,parse,record,OUT
class LocalAccess(unittest.TestCase):
    def test_listings(self):
        data=json.loads((OUT/'locations.json').read_text())
        status=json.loads((OUT/'status.json').read_text())
        self.assertEqual(status['count'],sum(len(data[k]['editions'][-1]['listings'])for k in config))
        for k in config:
            self.assertTrue(data[k]['editions'])
            self.assertTrue(all(set(row)=={'city','listing'}for v in data[k]['editions']for row in v['listings']))
    def test_observations(self):
        src=config['conexus']
        a=parse('conexus',b'<p>Branch locations</p><b>12 Main St., Rocanville, SK</b><b>Hours</b>')
        self.assertEqual(a,[{'city':'Rocanville','listing':'12 Main St.'}])
        v=record(src,{},a,'day1','aaa')
        w=record(src,v,a,'day2','bbb')
        self.assertEqual(w['editions'],v['editions'])
        self.assertEqual(w['checked'],'day2')
        b=[dict(a[0],listing='123 Main St.')]
        x=record(src,w,b,'day3','ccc')
        y=record(src,x,b+a,'day4','ddd')
        self.assertEqual([r['listings'] for r in y['editions']],[a,b,b+a])
        for rows in [[],a+a]:
            with self.assertRaises(ValueError):record(src,y,rows,'day5','ee')
