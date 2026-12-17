import {diaryLink,$,num,el,action,link,state,saveCsv} from './explore.mjs';
const norm=s=>(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const FDIC='https://banks.data.fdic.gov/bankfind-suite/failures';
export function start(data,p){
  $('study').innerHTML=`
  <div class="sheet">
    <div class="eyebrow">Historical names · Canada and the United States</div>
    <h2>What became of that bank?</h2>
    <p>An old banking name can disappear after a merger or a rebrand. Follow a Canadian family through time, or look for an institution on a deposit insurer’s failure list.</p>
    <div class="tools"><button id="ex-td">TD through time</button><button id="ex-royal">From Halifax to RBC</button><button id="ex-central">Central Guaranty</button><button id="ex-svb">Silicon Valley Bank</button></div>
    <div class="controls-grid">
      <label>Coverage<select id="hist-area"><option value="ca">Canada</option><option value="us">United States</option></select></label>
      <label id="hist-type-label">Event<select id="hist-type"></select></label>
      <label id="hist-state-label">State or territory<select id="hist-state"></select></label>
      <label>Search names or places<input id="hist-search" type="search" placeholder="Name or city"></label>
    </div>
    <p class="note" id="hist-scope"></p>
    <div id="decades" aria-label="Events by decade"></div>
    <div class="tools"><button id="all-years">All decades</button><strong id="range-hist" role="status"></strong><a id="study-share">Link to view</a><button id="download-hist">Save filtered CSV</button></div>
  </div>
  <div class="history-grid">
    <section class="sheet" id="event-panel" tabindex="-1" aria-live="polite"></section>
    <section class="sheet"><h3>Event timeline</h3><div id="ledger-list"></div><button id="more-events">Show more</button></section>
  </div>
  <details class="sheet"><summary>How to read this archive</summary>
    <p>The Canadian name changes, acquisitions and mergers are selected examples backed by each institution’s history. The family label groups related events. Buying assets or a business does not necessarily transfer a legal identity, charter or every account.</p>
    <p>Canadian failures come from <a href="${data.cdic}">CDIC’s member history</a>, including trust and mortgage companies. CDIC began in 1967. US entries come from <a href="${FDIC}">FDIC BankFind</a>, using only records marked FAILURE from 1934 through 2025. The separate assistance category is excluded. The two lists cover different institutions and years.</p>
    <p>The height of each bar is the record count in that decade relative to the highest count for your filters. A blank decade means no matching entries in this collection. These counts cannot establish the risk of any bank. Check present-day names in the Canadian lookup.</p>
    <p>Sources reviewed December 2026 · <a href="${data.fdic}">FDIC data file</a> · <a href="./study.json">Saved historical edition</a></p>
  </details>`;
  const country=$('hist-area'),kind=$('hist-type'),region=$('hist-state'),query=$('hist-search');
  const rows=data.events.map(r=>({...r,text:norm([r.name,r.to,r.family,r.city,r.region,r.cert,r.bid].filter(Boolean).join(' '))}));
  for(const [c,key] of [[kind,'kind'],[region,'region']]){
    c.add(new Option('All '+(key==='kind'?'events':'locations'),''));
    for(const name of [...new Set(rows.map(r=>r[key]).filter(Boolean))].sort())c.add(new Option(name,name));
  }
  function set(c,value){c.value=value||'';if(c.selectedIndex<0)c.selectedIndex=0}
  set(country,p.get('area'));set(kind,p.get('type'));set(region,p.get('region'));query.value=(p.get('name')||'').slice(0,200);
  let period=Number(p.get('decade'))||0,selected=p.get('record'),limit=25,items=[];
  const decade=r=>Math.floor(r.year/10)*10;
  const source=r=>r.source||(r.country==='ca'?data.cdic:FDIC);
  function recipe(area,text,type=''){
    country.value=area;query.value=text;region.value='';kind.value=type;period=0;reset();
  }
  $('ex-td').onclick=()=>recipe('ca','TD');
  $('ex-royal').onclick=()=>recipe('ca','RBC');
  $('ex-central').onclick=()=>recipe('ca','Central Guaranty Trust');
  $('ex-svb').onclick=()=>recipe('us','Silicon Valley Bank');
  function detail(row){
    const box=$('event-panel');
    box.replaceChildren();
    if(!row){box.append(el('h3','No matching entry'),el('p','Try part of the name, clear the decade or change the coverage.'),action('Reset filters',()=>recipe(country.value,'')));return}
    box.append(el('div',(row.date||row.year)+' · '+row.kind,'eyebrow'),el('h2',row.name));
    if(row.to){
      box.append(el('div','↓  '+(row.kind.includes('change')?'Later name':'Combined or acquiring institution'),'note'),el('h3',row.to),el('p',row.note));
      box.append(link('Find a registered name','./#'+new URLSearchParams({q:row.to})));
      const diary=diaryLink(row.to,'history');
      if(diary)box.append(' · ',diary);
    }else if(row.country==='us'){
      box.append(el('p',[row.city,row.region].filter(Boolean).join(', ')),el('p','FDIC failure ID '+row.id.slice(5)+(row.cert?' · Certificate '+row.cert:'')));
      if(row.bid)box.append(el('p','FDIC bidder or disposition field · '+row.bid,'story'),el('p','This field can describe how a failure was handled, including a payout. It does not establish that the bank continued under another name.','note'));
      if(row.cert)box.append(link('BankFind certificate record','https://banks.data.fdic.gov/bankfind-suite/bankfind/details/'+row.cert));
    }else box.append(el('p','CDIC lists this member institution as a failure in '+row.year+'. The year alone does not identify a successor or describe what happened to individual accounts.'));
    const sourceLine=el('p');box.append(sourceLine);sourceLine.append(link(row.kind==='Failure'?(row.country==='ca'?'CDIC history ↗':'FDIC failures ↗'):'Institution history ↗',source(row)));
    const related=rows.filter(r=>r.id!==row.id&&r.country===row.country&&((row.family&&r.family===row.family)||(norm(row.name)===norm(r.name)))).sort((a,b)=>a.year-b.year);
    if(related.length){
      box.append(el('h3',row.family?row.family+' family and matching names':'Other records with this name'));
      for(const r of related)box.append(action(r.year+' · '+r.name+' · '+r.kind,()=>{selected=r.id;kind.value='';region.value='';query.value=row.family&&r.family===row.family?row.family:r.name;period=0;draw()},'related-event'));
    }
  }
  function draw(){
    const ca=country.value==='ca';
    $('hist-type-label').hidden=!ca;$('hist-state-label').hidden=ca;
    $('hist-scope').textContent=ca?'Selected Canadian changes and CDIC member failures, including trust and mortgage companies. Tap a decade to filter the timeline.':'FDIC failures through 2025. Search the original name, city, FDIC certificate number or published bidder field.';
    const q=norm(query.value);
    const pool=rows.filter(r=>r.country===country.value&&(ca?!kind.value||r.kind===kind.value:!region.value||r.region===region.value)&&(!q||(q==='td'?r.family==='TD'||r.text.split(' ').includes('td'):r.text.includes(q))));
    const counts=new Map();
    for(const r of pool)counts.set(decade(r),(counts.get(decade(r))||0)+1);
    if(!counts.has(period))period=0;
    const chart=$('decades');chart.replaceChildren();
    const top=Math.max(1,...counts.values());
    for(const [year,total] of [...counts].sort((a,b)=>a[0]-b[0])){
      const b=action('',()=>{period=period===year?0:year;reset()},'decade-event');
      b.setAttribute('aria-pressed',String(period===year));
      const bar=el('i');bar.style.height=Math.max(2,total/top*76)+'px';
      b.append(el('strong',num(total)),bar,el('span',year+'s'));chart.append(b);
    }
    items=pool.filter(r=>!period||decade(r)===period);
    const r=items.find(r=>r.id===selected)||items[0];
    selected=r?.id;
    $('range-hist').textContent=num(items.length)+' '+(items.length===1?'event':'events')+(period?' · '+period+'s':' across all decades');
    $('all-years').disabled=!period;
    $('download-hist').disabled=!items.length;
    const list=$('ledger-list');list.replaceChildren();
    for(const e of items.slice(0,limit)){
      const b=action('',()=>{selected=e.id;draw();$('event-panel').focus()},'event');
      b.append(el('span',(e.date||e.year)+' · '+e.kind+(e.region?' · '+e.region:'')),el('strong',e.name));
      if(e.to)b.append(el('span','→ '+e.to));
      b.setAttribute('aria-pressed',String(e.id===selected));list.append(b);
    }
    $('more-events').hidden=limit>=items.length;
    detail(r);
    const fields={area:country.value};
    if(query.value)fields.name=query.value;
    if(period)fields.decade=period;
    if(ca&&kind.value)fields.type=kind.value;
    if(!ca&&region.value)fields.region=region.value;
    if(selected)fields.record=selected;
    state(fields);
  }
  function reset(){limit=25;selected=null;draw()}
  for(const control of [country,kind,region])control.onchange=()=>{period=0;reset()};
  query.oninput=reset;
  $('all-years').onclick=()=>{period=0;reset()};
  $('more-events').onclick=()=>{limit+=50;draw()};
  $('download-hist').onclick=()=>saveCsv('bank-events',[['Source ID','Country','Year or date','Event','Name','Related institution','City','State','FDIC bid field','Source'],...items.map(r=>[r.id,r.country,r.date||r.year,r.kind,r.name,r.to,r.city,r.region,r.bid,source(r)])]);
  draw();
}
