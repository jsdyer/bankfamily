import {$, el, link, count} from './ui.mjs';
import {entries, filter} from './branch-model.mjs';

const day = value => new Date(value+'T00:00:00Z').toLocaleDateString('en-US',
  {year:'numeric',month:'short',day:'numeric',timeZone:'UTC'});
const types = {closed:'Closed',moved:'Relocated',move:'Proposed move',consolidation:'Proposed consolidation'};

function card(r) {
  const item = el('article',null,'branch-entry '+r.kind);
  const timing = el('div',null,'branch-date');
  timing.append(el('strong',types[r.kind]),el('span',r.info.label));
  const where = el('div');
  where.append(el('h3',r.city+', '+r.province),el('p',r.address,'branch-street'));
  const evidence = el('div',null,'branch-evidence');
  if (r.report) {
    if (r.effective) {
      evidence.append(el('strong','Closed '+day(r.effective)),
        link('CambridgeToday follow-up',r.report.url));
    } else {
      if (r.plan) evidence.append(el('strong','Planned for '+day(r.plan)));
      evidence.append(el('span',(r.kind==='moved' ? 'Moved' : 'Closed')+' between '+day(r.report.fromDate)+' and '+day(r.report.through)),
        link(r.info.label+' report · p. '+r.report.url.split('#page=')[1]+'',r.report.url));
    }
    if (r.destination) where.append(el('p','Moved to '+r.destination,'branch-destination'));
    if (r.report.note) where.append(el('p',r.report.note,'note'));
    if (r.context) where.append(el('p',r.context,'note'));
    if (r.reference) evidence.append(link(r.effective ? 'Earlier coverage' : r.plan ?
      'Announced date' : 'TD’s account of the move',r.reference));
    if (r.followup) evidence.append(link('Local follow-up',r.followup));
  } else {
    where.append(el('p','Proposed destination · '+r.destination,'branch-destination'));
    if (r.resume) where.append(el('p','Service proposed from '+day(r.resume),'note'));
    evidence.append(el('strong','Planned for '+day(r.plan)),
      link(r.townNotice?'Bank notice':'Bank notice · '+day(r.issued),r.reference));
    if(r.townNotice) evidence.append(link('Town notice · '+day(r.issued),r.followup));
  }
  if(['Salisbury','Teulon','Rocanville','Saint John','Dresden'].includes(r.city))
    evidence.append(link('Explore the local evidence →','./access/#case='+r.city.toLowerCase().replaceAll(' ','-')));
  item.append(timing,where,evidence);
  return item;
}

export function start(data, params) {
  $('study').innerHTML = `
    <div class="sheet" id="branch-intro">
      <div class="eyebrow">Canadian branch diary · Selected records</div>
      <h2>Did the branch close or move?</h2>
      <div class="tools"><button id="outcomes">Reported outcomes</button><button id="notices">Notices only</button></div>
      <p id="branch-scope"></p>
      <div class="controls-grid">
        <label>Bank<select id="branch-bank"></select></label>
        <label>Province<select id="branch-province"></select></label>
        <label>Change<select id="branch-kind"></select></label>
        <label>Street, city or name<input type="search" id="branch-query" maxlength="120" placeholder="Try Jasper"></label>
      </div>
      <div class="tools">
        <button id="branch-clear">Clear filters</button><a id="branch-share">Link to these results</a>
        <span id="branch-more"></span>
      </div>
      <div id="branch-count" role="status"></div>
    </div>
    <div class="sheet" id="branch-box">
      <p id="branch-guidance" class="note"></p>
      <div id="branch-results"></div><button id="branch-next">Show more</button>
    </div>
    <details class="sheet"><summary>What counts as a closure?</summary>
      <p>We use a bank’s reported decision for a street address or a dated account after a closure. A branch can close while accounts move to an existing location. We label a relocation only when the bank identifies a move.</p>
      <p>An institution changing names, merging, or disappearing from a directory provides no evidence that a branch closed. ATM changes are outside this selection. These addresses are historical and cannot confirm where to bank today.</p>
      <p>We link each bank to the exact legal name in the federal directory. Our short bank IDs are local to this tool. Search text stays in your browser unless you share a link containing your filters.</p>
      <p><a href="https://www.canada.ca/en/financial-consumer-agency/services/banking/branch-closures.html">Read FCAC’s guide to branch notices and meetings</a> · <a href="./branches.json" download>Download reviewed sources (JSON)</a></p>
    </details>`;
  const bank=$('branch-bank'), province=$('branch-province'), kind=$('branch-kind'), query=$('branch-query');
  const outcomes=entries(data,false), notices=entries(data,true);
  let preview, pool, limit;
  function options(select, title, pairs, value) {
    select.replaceChildren(new Option(title,''),...pairs.map(([v,text])=>new Option(text,v)));
    if (pairs.some(([key])=>key===value)) select.value=value;
  }
  function setup(onlyNotices, initial) {
    preview=onlyNotices;
    pool=preview ? notices : outcomes;
    $('outcomes').setAttribute('aria-pressed',String(!preview));
    $('notices').setAttribute('aria-pressed',String(preview));
    $('branch-scope').textContent = (preview ?
      'These bank notices give proposed dates. We keep them separate until a later source confirms what happened.' :
      'Browse TD, RBC and National Bank reports for the year ending October 2025, plus a later closure in Cambridge. This pilot covers selected banks and dates.')+' Reviewed '+day(data.reviewed)+'.';
    $('branch-guidance').textContent = preview ?
      'A notice describes a plan. The links show what the bank proposed and when.' :
      'A report confirms the outcome within its fiscal year. A planned date can differ from the last day of service.';
    query.placeholder=preview ? 'Try Burnaby' : 'Try Jasper';
    const ids=[...new Set(pool.map(r=>r.bank))];
    options(bank,'All listed banks',ids.map(id=>[id,data.banks[id].label]),initial?.get('bank'));
    const places=[...new Set(pool.map(r=>r.province))].sort();
    options(province,'All provinces',places.map(p=>[p,p]),initial?.get('province'));
    options(kind,'All changes',[...new Set(pool.map(r=>r.kind))].map(k=>[k,types[k]]),initial?.get('kind'));
    query.value=initial ? (new URLSearchParams(location.hash.slice(1)).get('q') || '').slice(0,120) : '';
    reset();
  }
  function draw() {
    const values={bank:bank.value,province:province.value,kind:kind.value,query:query.value};
    const results=filter(pool,values);
    const state=new URLSearchParams({view:'branches'});
    if(preview) state.set('scope','notices');
    for(const key of ['bank','province','kind']) if(values[key]) state.set(key,values[key]);
    const url='?'+state+(values.query?'#'+new URLSearchParams({q:values.query}):'');
    $('branch-share').href=url;
    history.replaceState(null,'',url);
    const related=$('branch-more');
    related.replaceChildren();
    const selected=data.banks[bank.value];
    if(selected) {
      related.append(link('Find '+selected.label+' in name lookup','./#'+new URLSearchParams({q:selected.name})));
      if(selected.history) related.append(' · ',link('Bank history','?'+new URLSearchParams({view:'history',name:selected.history})));
    }
    const totals=$('branch-count');
    totals.replaceChildren();
    for(const key of preview ? ['consolidation','move'] : ['closed','moved']) {
      const n=results.filter(r=>r.kind===key).length;
      const item=el('span');
      item.append(el('b',count(n)),' '+types[key].toLowerCase());
      if (preview && n!==1) item.append('s');
      totals.append(item);
    }
    const list=$('branch-results');
    list.replaceChildren(...results.slice(0,limit).map(card));
    if(!results.length) list.append(el('p','No records match this selection. Try another province or clear the filters. Other branches may be outside our coverage.'));
    $('branch-next').hidden=results.length<=limit;
    $('branch-next').textContent='Show '+Math.max(0,Math.min(results.length-limit,12))+' more';
  }
  function reset(){ limit=12; draw(); }
  $('branch-next').onclick=()=>{ limit+=12; draw(); };
  for(const input of [bank,province,kind]) input.onchange=reset;
  query.oninput=reset;
  $('branch-clear').onclick=()=>setup(preview);
  $('outcomes').onclick=()=>setup(false);
  $('notices').onclick=()=>setup(true);
  setup(params.get('scope')==='notices' || (!params.has('scope') &&
        notices.some(r=>r.bank===params.get('bank')) && !outcomes.some(r=>r.bank===params.get('bank'))), params);
}
