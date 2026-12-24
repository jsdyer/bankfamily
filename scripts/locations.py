"""Version the public address or hours fields. Never retain named contacts."""
import datetime,hashlib,json,re,subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from bs4 import BeautifulSoup
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'web/access'
config=json.loads((ROOT/'locations.json').read_bytes())
def parse(k,raw):
    doc=BeautifulSoup(raw.decode('utf-8'),'html.parser')
    t='\n'.join(' '.join(s.split())for s in doc.stripped_strings)
    if k=='omista':
        section=t.split('All Locations\n',1)[1].split('Return to top',1)[0]
        rows=[(city,street)for street,city in re.findall(r'(?m)^(\d[\w .–/-]+)\n([\w .’-]+), New Brunswick\n[A-Z]\d[A-Z] \d[A-Z]\d',section)]
    elif k=='access':
        section=t.split('Interlake Region\n',1)[1].split('Southern Manitoba / Pembina Valley',1)[0]
        rows=re.findall(r'(?m)^([\w .’-]+)\n(Monday to Friday [\d: –\-]+)$',section)
    elif k=='conexus':
        line=re.search(r'(?m)^(\d[\w .-]+), Rocanville, SK$',t)
        rows=[('Rocanville',line[1])] if line and 'Branch locations' in t and 'Hours' in t else []
    else:raise ValueError('Missing parser')
    return sorted([dict(city=city,listing=detail)for city,detail in rows],key=lambda r:(r['city'],r['listing']))

def record(src,old,rows,now,sha):
    if len(rows)<src['minimum'] or len(set((r['city'],r['listing']) for r in rows))!=len(rows):
        raise ValueError('Partial or duplicate list')
    history=old.get('editions',[])[:]
    version={'listings':rows,'name':src['name'],'url':src['url'],'scope':src['scope'],'province':src['province']}
    if not history or any(history[-1][k]!=v for k,v in version.items()):
        history.append(dict(**version,observed=now,sha256=sha))
    return dict(editions=history,checked=now)

def refresh():
    f=OUT/'locations.json'
    data=json.loads(f.read_bytes())if f.exists() else {}
    def run(k):
        src=config[k]
        try:
            raw=subprocess.check_output(['curl','-fsSL','--retry','2','--max-time','55','--max-filesize','4000000','--proto','=https',src['url']])
            stamp=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
            data[k]=record(src,data.get(k,{}),parse(k,raw),stamp,hashlib.sha256(raw).hexdigest())
        except Exception as e:
            print('::warning::Review location data for',k,type(e).__name__)
            if k not in data:raise
            data[k]['pending']=True
    with ThreadPoolExecutor(3)as pool:list(pool.map(run,config))
    pending=[k for k in config if data[k].get('pending')]
    if len(pending)==len(config):raise ValueError('All location checks failed')
    stats=dict(checked_at=min(data[k]['checked']for k in config),pending=pending,active=list(config),
               count=sum(len(data[k]['editions'][-1]['listings'])for k in config))
    for path,payload in [(f,data),(OUT/'status.json',stats)]:
        path.write_text(json.dumps(payload,ensure_ascii=False,indent=2,sort_keys=True)+'\n')
    print(stats)
if __name__=='__main__': refresh()
