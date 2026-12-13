"""Reproduce the banking-history edition, retaining failures only, never assistance."""
import datetime as dt, html, json, re, sys
from pathlib import Path
from urllib.request import urlopen
ROOT=Path(__file__).resolve().parents[1]
CDIC='https://www.cdic.ca/about/our-history/history-of-failures/'
FDIC='https://api.fdic.gov/banks/failures?limit=10000&fields=ID,NAME,FAILDATE,CITY,PSTALP,BIDNAME,RESTYPE,CERT&format=json'
def build(cdic,fdic,changes):
    events=[]
    para=next(p for p in re.findall(r'<p[^>]*>(.*?)</p>',cdic,re.S) if '1996 – Security Home Mortgage' in p)
    for item in re.split(r'<br\s*/?>',para):
        year,name=html.unescape(re.sub('<[^>]*>','',item)).strip().split(' – ',1)
        if not name or not year.isdigit():raise ValueError('Review CDIC formatting')
        events.append(dict(year=int(year),name=name,kind='Failure',country='ca',id='cdic-'+year+'-'+re.sub('[^a-z0-9]+','-',name.lower())))
    if len(events)!=43:raise ValueError('Review the CDIC edition before changing coverage')
    if fdic['meta']['total']!=len(fdic['data']):raise ValueError('Partial FDIC response')
    for row in fdic['data']:
        d=row['data']
        if d['RESTYPE']!='FAILURE':continue
        date=dt.datetime.strptime(d['FAILDATE'],'%m/%d/%Y').date()
        if date.year>2025:continue
        bid=d.get('BIDNAME','')
        events.append(dict(year=date.year,date=date.isoformat(),name=d['NAME'],city=d.get('CITY'),region=d.get('PSTALP'),bid=bid if bid!='0' else '',cert=d.get('CERT'),country='us',id='fdic-'+d['ID'],kind='Failure'))
    for entry in changes:
        if not entry['source'].startswith('https://'):raise ValueError('Missing evidence')
        events.append(dict(**entry,country='ca',id='ca-'+str(entry['year'])+'-'+re.sub('[^a-z0-9]+','-',entry['name'].lower())))
    if len(set(e['id'] for e in events))!=len(events) or len(events)<3500:raise ValueError('Check coverage and duplicate identifiers')
    return dict(cdic=CDIC,fdic=FDIC,events=sorted(events,key=lambda x:(x['year'],x.get('date','')),reverse=True))
if __name__=='__main__':
    def read(name,url):
        return (Path(sys.argv[1])/name).read_bytes() if len(sys.argv)>1 else urlopen(url,timeout=40).read()
    result=build(read('cdic',CDIC).decode(),json.loads(read('fd.json',FDIC)),json.loads((ROOT/'scripts/lineage.json').read_text()))
    (ROOT/'web/study.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n')
    print(len(result['events']))

