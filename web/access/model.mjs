export function journey(km,trips,mins){
  const input=[km,trips,mins]
  if(input.some(n=>typeof n!=='number'||!Number.isFinite(n)||n<0||n>5000)||!Number.isInteger(trips))return null
  return {km:2*trips*km*12,hours:2*trips*mins*12/60}
}
export function directory(source){
 const lines=source.replace(/\f/g,'\n').split(/\r?\n/)
 const rows=[],errors=[]
 let town='',last=null
 for(let line of lines){
   line=line.trim().replace(/\s+/g,' ')
   if(!line)continue
   if(/^(SECTION II|Routing Numbers|Numéros d|Electronic Paper|Électronique Papier|See also|Voir aussi|LISTE GÉOG)/i.test(line)){last=null;continue}
   const heading=line.match(/^(.+),\s*(AB|BC|MB|NB|NL|NS|NT|NU|ON|PE|QC|SK|YT)(?:\s*[-–].*|\s*)$/)
   if(heading&&heading[1]===heading[1].toUpperCase()&&!/^\d{9}/.test(line)){town=heading[1]+', '+heading[2];last=null;continue}
   const m=line.match(/^(\d{9})\s*(\d{5}\s*-\s*\d{3})\s*(.*)/)
   if(m){
     last={town,route:m[1],micr:m[2].replaceAll(' ',''),address:m[3]}
     rows.push(last)
    }else if(/^\d{9} [A-Za-zÀ-ÿ]/.test(line)){
     last={town,route:line.slice(0,9),micr:'',address:line.slice(10)};rows.push(last)
   }else if(/^\d{9}(?!\))\b/.test(line)){errors.push(line);last=null}
   else if(last&&!/^\d+$/.test(line))last.address=(last.address+' '+line).trim()
 }
 if(!rows.length||errors.length||!rows.some(r=>r.town))throw Error('Use the geographic list with municipality headings and both routing columns. Check for a partial file.')
 return rows
}
export function difference(a,b){
 const group=rows=>{
   const map=new Map()
   for(const r of rows){
     const id=r.route+' / '+r.micr
     if(!map.has(id))map.set(id,[])
     map.get(id).push(r)
   }
   return map
 }
 const left=group(a),right=group(b)
 const signature=rows=>rows.map(r=>r.town+' '+r.address).sort().join('|').normalize('NFC')
 const out=[]
 for(const id of new Set([...left.keys(),...right.keys()])){
   const before=left.get(id)||[],after=right.get(id)||[]
   const kind=!before.length?'Added':!after.length?'Removed':signature(before)!==signature(after)?'Edited':'Same'
   out.push({id,before,after,kind})
 }
 return out
}
export function savedCase(diary,story){
 return [...diary.notices.map(r=>({...r,pending:true})),...diary.records.map(r=>({...r,bank:diary.reports[r.report].bank,source:diary.reports[r.report]}))]
   .filter(r=>r.city===story.city&&r.province===story.province&&story.bank===r.bank)
}
export function changes(before,after){
  const only=(a,b)=>a.filter(x=>!b.some(y=>y.city===x.city&&y.listing===x.listing))
  return {added:only(after,before),missing:only(before,after)}
}
