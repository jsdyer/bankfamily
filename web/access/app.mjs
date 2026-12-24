import {journey,savedCase,changes} from './model.mjs'
import {local} from './local.mjs'
import {$,el,link,read} from '../ui.mjs'

const date = day => new Date(day.slice(0,10)+'T12:00:00Z').toLocaleDateString('en-CA',{
  year:'numeric',month:'short',day:'numeric',timeZone:'UTC'
})
const format = n => n.toLocaleString('en-CA',{maximumFractionDigits:2})
function calculate(){
  const cost=journey(...['km','trips','minutes'].map(id=>$(id).valueAsNumber))
  $('impact').textContent=cost
    ? format(cost.km)+' extra km and '+format(cost.hours)+' extra hours per year, including the return trip.'
    : 'Enter all three amounts from 0 to 5,000. Use a whole number of visits.'
}
for(const id of ['km','minutes','trips']) $(id).oninput=calculate

function show(diary,guide,locations,status){
  let story
  function listing(){
    const key=$('company').value
    const source=locations[key],edition=source.editions[Number($('version').value)]
    const match=key===story.check&&edition.listings.some(row=>row.city===story.local)
    $('local').textContent=match
      ? (story.local===story.city?'This list includes '+story.city+'.':'The highlighted listings are in Moncton, separate from the planned transfer to Riverview.')+' Confirm services directly.'
      : 'Browse a sample of three providers. We have no matching listing here for '+story.city+' in this selection. Other banking options may exist.'
    $('checked').textContent=edition.scope+' · '+edition.province+' · Last checked '+date(source.checked)+(status.pending.includes(key)?' · Refresh pending, showing the last successful capture.':'')
    const previous=source.editions[Number($('version').value)-1]
    const summary=el('div')
    if(previous){
      const {added,missing}=changes(previous.listings,edition.listings)
      if(!added.length&&!missing.length)summary.append('Only the directory metadata changed.')
      else {
        summary.append(el('strong','Changed since '+date(previous.observed)))
        for(const [label,rows] of [['New entry',added],['Previously listed',missing]])
          for(const row of rows)summary.append(el('p',label+' · '+row.city+' · '+row.listing))
        summary.append(el('p','Revised hours or spelling can change a listing. Verify the source before assuming a branch opened or closed.'))
      }
    }else summary.append(el('small','First saved edition. Select a later observation to see changes when available.'))
    $('differences').replaceChildren(summary)
    $('locations').replaceChildren()
    const rows=[...edition.listings].sort((a,b)=>Number(b.city===story.local)-Number(a.city===story.local))
    for(const r of rows){
      const tile=el('div',null,match&&r.city===story.local?'near':'')
      tile.append(el('strong',r.city),r.listing)
      $('locations').append(tile)
    }
    $('official').href=edition.url
  }
  function editions(){
    const versions=locations[$('company').value].editions
    $('version').replaceChildren(...versions.map((v,i)=>new Option(
      date(v.observed)+' · '+v.listings.length+' listed · #'+(i+1),String(i))).reverse())
    listing()
  }
  for(const key of status.active)$('company').add(new Option(locations[key].editions.at(-1).name,key))
  $('company').onchange=editions
  $('version').onchange=listing
  function select(s){
    if(story===s)return
    story=s
    const rows=savedCase(diary,s)
    const first=rows[0],second=rows[1]
    for(const b of $('places').children)b.setAttribute('aria-pressed',String(b.dataset.key===s.id))
    $('kind').textContent=[s.bank.toUpperCase(),s.province,first.pending?'Planned consolidation':second?'Move and closure':'Reported closure'].join(' · ')
    $('link').href='#case='+s.id
    function card(label,city,text){
      const node=el('div')
      node.append(el('small',label),el('strong',city),el('p',text))
      return node
    }
    $('route').replaceChildren(
      card(second?'Moved from':'Original branch'+(s.origin?' · '+s.origin:''),s.city,first.address),
      card(second?'Moved to':s.next?'Receiving branch'+(s.target?' · '+s.target:''):'Receiving branch',
           s.next||(second?s.city:'Unknown'),first.destination||(s.next?'Community named in local coverage.':'No receiving address in these records.')))
    $('context').textContent=s.note
    $('timeline').replaceChildren()
    function event(title,text){
      const p=el('p')
      p.append(el('strong',title),text)
      $('timeline').append(p)
    }
    const refs=new Map()
    for(const row of rows){
      if(row.issued)event(date(row.issued),'The town reported the planned transfer.')
      if(row.plan)event('Planned for '+date(row.plan),row.pending?'Confirmation is still needed.':'This was the announced date.')
      if(row.source){
        event(row.kind==='moved'?'Moved · '+row.address:'Closed · '+row.address,
          'Reported for '+date(row.source.fromDate)+' to '+date(row.source.through)+'.')
        refs.set(row.source.url,'Bank report')
      }
      if(row.reference)refs.set(row.reference,row.pending?'Bank notice':'Local report')
      if(row.followup)refs.set(row.followup,row.townNotice?'Town notice':'Follow-up')
    }
    for(const [label,url]of s.links||[])refs.set(url,label)
    $('sources').replaceChildren(...Array.from(refs,([url,label])=>link(label,url)))
    $('limit').textContent=s.finding||'A fiscal year confirms the period. It does not establish the exact day a counter closed.'
    $('diary').href='../?view=branches&bank='+s.bank+(first.pending?'&scope=notices':'')+'#q='+encodeURIComponent(s.city)
    $('km').value=$('minutes').value=''
    $('trips').value='2'
    $('impact').textContent='The annual estimate includes the return trip.'
    $('company').value=s.check||status.active[0]
    editions()
  }
  for(const s of guide.cases){
    const b=el('button',s.city)
    b.dataset.key=s.id
    b.onclick=()=>{history.replaceState(null,'','#case='+s.id);select(s)}
    $('places').append(b)
  }
  function restore(){
    const key=new URLSearchParams(location.hash.slice(1)).get('case')
    select(guide.cases.find(c=>c.id===key)||story||guide.cases[0])
  }
  window.addEventListener('hashchange',restore)
  restore()
  $('status').hidden=true
  $('app').hidden=false
}
const guide=await read('./guide.json').catch(()=>null)
local(guide?.files||[])
try {
  const [diary,locations,status]=await Promise.all(['../branches.json','locations.json','status.json'].map(read))
  show(diary,guide,locations,status)
} catch {
  $('status').textContent='The community records could not be opened. Try reloading. You can still compare local files below.'
}
