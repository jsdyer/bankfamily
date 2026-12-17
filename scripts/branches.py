"""Fail closed if a reviewed branch record loses its evidence or bank identity."""
from collections import Counter
from datetime import date
from urllib.parse import urlsplit
import re

PROVINCES = set("AB BC MB NB NL NS NT NU ON PE QC SK YT".split())


def check(condition, message):
    if not condition:
        raise ValueError('Branch Diary · '+message)


def source(url):
    parsed = urlsplit(url)
    check(parsed.scheme == 'https' and parsed.hostname and not parsed.username
          and not any(c.isspace() for c in url), 'Invalid evidence link')


def validate_institutions(data, rows):
    # OSFI's file has no persistent numeric ID column. Local IDs require a unique exact legal name.
    institutions = Counter(r['name'] for r in rows if r['group']=='Banks')
    for bank in data['banks'].values():
        check(institutions[bank['name']]==1, 'Check OSFI mapping for '+bank['name'])


def validate(data):
    reviewed = date.fromisoformat(data['reviewed'])
    banks, reports = data['banks'], data['reports']
    check(len(banks)==len({v['name'] for v in banks.values()}), 'Ambiguous institution names')
    for key, bank in banks.items():
        check(re.fullmatch('[a-z0-9-]+',key) and bank['label'] and bank['name'], 'Missing bank identity')
    seen, counts, represented = set(), Counter(), set()

    def identify(item, bank):
        check(bank in banks and item['province'] in PROVINCES and item['city'].strip()
              and item['address'].strip(), 'Missing bank or location')
        represented.add(bank)
        address = tuple(re.sub(r'[^\w]', '', s.casefold()) for s in (bank,item['province'],item['city'],item['address']))
        check(address not in seen, 'Duplicate branch address. Review the evidence before combining reports.')
        seen.add(address)
        for key in ('reference','followup'):
            if key in item:
                source(item[key])

    for key, report in reports.items():
        source(report['url'])
        check(date.fromisoformat(report['fromDate'])<=date.fromisoformat(report['through'])<=reviewed,
              'Invalid reporting window '+key)
        check(report['bank'] in banks and report['closed']+report['moved']>0, 'Invalid report '+key)
    for item in data['records']:
        key, kind = item['report'], item['kind']
        check(key in reports and kind in ('closed','moved') and 'issued' not in item, 'Unknown outcome or source')
        report = reports[key]
        identify(item, report['bank'])
        counts[key,kind]+=1
        check(bool(item.get('destination'))==(kind=='moved'), 'Check relocation address')
        if item.get('destination') == item['address']:
            check(item.get('context'), 'Same-address move needs explanation')
        if 'plan' in item:
            check(item.get('reference') and report['fromDate']<=date.fromisoformat(item['plan']).isoformat()<=report['through'],
                  'Unverified planned date')
        if 'effective' in item:
            check(report['fromDate']==report['through']==date.fromisoformat(item['effective']).isoformat()
                  and item.get('reference'), 'Missing exact-day evidence')
    for key, report in reports.items():
        for kind in ('closed','moved'):
            check(report[kind]==counts[key,kind], 'Reconcile '+key+' '+kind+' count')
    for item in data['notices']:
        identify(item,item['bank'])
        check(item.get('reference') and item['kind'] in ('move','consolidation') and item['destination']
              and 'report' not in item and 'effective' not in item, 'Invalid announcement')
        issued, plan = date.fromisoformat(item['issued']), date.fromisoformat(item['plan'])
        check(issued<=reviewed and issued<=plan, 'Reversed notice dates')
        if 'resume' in item:
            check(plan<=date.fromisoformat(item['resume']), 'Service date precedes move')
    check(represented==set(banks), 'Unused bank mapping')
