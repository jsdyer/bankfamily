import {difference,directory} from './model.mjs'
const $=id=>document.getElementById(id)
const node=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el}
export function local(known) {
 const files=[null,null],generation=[0,0],busy=new Set()
 let results=[],limit=12
 function search(){
   const term=$('search').value.trim().toUpperCase(),kind=$('show').value
   const list=results.filter(r=>(kind==='All'||kind===r.kind||(kind==='Changed'&&r.kind!=='Same'))&&
     (!term||r.id.includes(term)||[...r.before,...r.after].some(row=>(row.town+' '+row.address).toUpperCase().includes(term))))
   $('matches').replaceChildren()
   $('found').textContent=list.length===1?'1 routing pair matches':list.length.toLocaleString('en-CA')+' routing pairs match'
   for(const item of list.slice(0,limit)){
     const card=node('div','');card.className='record'
     card.append(node('strong',item.id+(files.every(Boolean)?' · '+item.kind:'')))
     for(const side of ['before','after']){
       for(const r of item[side])card.append(node('p',(side==='before'?'Earlier':'Later')+' · '+r.town+' · '+r.address))
     }
     $('matches').append(card)
   }
   $('more').hidden=limit>=list.length
 }
 function compare(){
   $('find').hidden=true
   if(!files.some(Boolean)||busy.size)return
   const [a,b]=files
   if(a&&b&&a.kind&&b.kind&&a.kind!==b.kind){$('report').textContent='Choose two editions of the same list type.';return}
   if(a&&b&&a.date&&b.date&&a.date>b.date){$('report').textContent='Put the older edition on the left.';return}
   const pair=!!(a&&b)
   results=difference(a?.rows||[],b?.rows||[])
   $('report').textContent=pair?['Added','Removed','Edited','Same'].map(k=>k+' '+results.filter(r=>r.kind===k).length).join(' · '):'One list loaded. Search it below or choose a second edition.'
   $('show').disabled=!pair;$('show').value=pair&&a.digest!==b.digest?'Changed':'All'
   $('find').hidden=false;limit=12;search()
 }
 async function read(i,f){
   const rev=++generation[i],box=$(i?'second':'first')
   files[i]=null;box.textContent='';$('find').hidden=true;$('report').textContent=''
   if(!f){busy.delete(i);compare();return}
   busy.add(i)
   try{
     if(!f.size||f.size>12000000)throw Error('Use a file smaller than 12 MB.')
     const bytes=new Uint8Array(await f.arrayBuffer())
     const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
     const identified=known.find(x=>x.digest===digest)
     let text
     if(new TextDecoder().decode(bytes.slice(0,5))==='%PDF-'){
       const {pdfText}=await import('./pdf.mjs')
       text=await pdfText(bytes,(n,m)=>{if(rev===generation[i])box.textContent='Reading page '+n+' of '+m})
     }else text=new TextDecoder().decode(bytes)
     if(rev!==generation[i])return
     const name=identified?.name||f.name,kind=name.match(/(Credit_Union|Banks|Trust_Companies)/i)?.[0]?.toLowerCase()
     const date=name.match(/\d{4}-\d\d-\d\d/)?.[0]
     const rows=directory(text)
     files[i]={rows,kind,date,digest}
     box.textContent=(date?date+' · ':'')+rows.length.toLocaleString('en-CA')+' rows'+(identified?' · matches reviewed file':' · verify edition')
   }catch(e){if(rev===generation[i])box.textContent='Could not read a geographic list. Choose the original PDF or a text export.'}
   finally{if(rev===generation[i]){busy.delete(i);compare()}}
 }
 for(const [i,id]of ['before','after'].entries())$(id).onchange=e=>read(i,e.target.files[0])
 $('more').onclick=()=>{limit+=24;search()}
 $('show').onchange=$('search').oninput=()=>{limit=12;search()}
 $('reset').onclick=()=>{
   for(const id of ['before','after','search'])$(id).value=''
   for(const id of ['first','second','report','matches','found'])$(id).replaceChildren()
   files.fill(null);generation[0]++;generation[1]++;busy.clear();results=[];$('find').hidden=true
 }
}
