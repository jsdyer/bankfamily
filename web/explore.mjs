// Name lookup and history share a page. The branch archive has independent filters.
export const $ = id => document.getElementById(id);
const branchBanks=JSON.parse($('branch-keys')?.textContent || '{}');
export function diaryLink(name, field='name') {
  const key=Object.keys(branchBanks).find(id=>branchBanks[id][field]===name);
  return key ? link(branchBanks[key].label+' branch records','?view=branches&bank='+key) : null;
}
export const num = x => x.toLocaleString('en-CA');
export const pct = (n,total) => total ? (100*n/total).toFixed(1)+'%' : '—';
export function el(tag,content,cls){
  const n=document.createElement(tag);
  if(cls)n.className=cls;
  if(content!=null)n.textContent=content;
  return n;
}
export function link(label,url){
  const a=el('a',label);
  a.href=url;
  return a;
}
export function action(label,run,cls){
  const b=el('button',label,cls); b.type='button'; b.onclick=run; return b;
}
export function saveCsv(name,rows){
  const text=rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
  const u=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8;'}));
  const a=link('Save',u); a.download=name+'.csv'; a.click();
  setTimeout(()=>URL.revokeObjectURL(u),2000);
}
let shown=false, initialized=false, localHash=location.hash;
const options=new URLSearchParams(location.search);
let selection=new URLSearchParams(options);
export function state(fields){
  selection=new URLSearchParams({view:'history',...fields});
  const url='?'+selection;
  $('study-link').href=url;
  $('study-share').href=url;
  if(shown)history.replaceState(null,'',url);
}
async function turn(open){
  if(open&&!shown) localHash=location.hash;
  shown=open;
  $('study').hidden=!open;
  $('local-panel').hidden=open;
  $('study-tabs').querySelector('[aria-current]')?.removeAttribute('aria-current');
  $(open?'study-link':'local-link').setAttribute('aria-current','page');
  if(!open){
    history.replaceState(null,'',location.pathname+localHash);
    dispatchEvent(new Event('resize'));
    return;
  }
  if(initialized){history.replaceState(null,'','?'+selection);return}
  initialized=true;
  try{
    const [response,app]=await Promise.all([fetch('./study.json'),import('./study.mjs')]);
    if(!response.ok)throw Error('Missing edition');
    app.start(await response.json(),options);
  }catch(err){
    initialized=false;console.error(err);
    $('study').replaceChildren(el('p','The historical records could not open. Select the tab to retry.'));
  }
}
async function diary() {
  $('study').hidden=false;
  $('local-panel').hidden=true;
  $('local-link').removeAttribute('aria-current');
  $('branch-link').setAttribute('aria-current','page');
  try {
    const [response,app]=await Promise.all([fetch('./branches.json'),import('./branches.mjs')]);
    if(!response.ok)throw Error('Missing branch edition');
    app.start(await response.json(),options);
  } catch(err) {
    console.error(err);
    $('study').replaceChildren(el('p','The branch records could not open. Select Branch diary to retry.'));
  }
}
if(options.get('view')==='branches') diary();
else for(const [id,open] of [['study-link',true],['local-link',false]]){
  $(id).onclick=e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();turn(open);
  };
}
if(options.get('view')==='history')turn(true);

