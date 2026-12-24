import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {directory,difference,savedCase,journey} from '../web/access/model.mjs'
test('monthly round trips include both directions and twelve months',()=>{
 assert.deepEqual(journey(12.5,2,10),{km:600,hours:8})
 assert.deepEqual(journey(1,0,1),{km:0,hours:0})
 for(const v of [-1,NaN,Infinity,5001,''])assert.equal(journey(1,1,v),null)
 assert.equal(journey(1,1.25,1),null)
})
test('group duplicate routing pairs while retaining leading zeros and blank paper numbers',()=>{
 const base='CITY, NB\n001000094 00094-010 First St\n001000094 00094-010 Other St\n012345678 Union\n'
 const a=directory(base+'011111111 11111-111 Third\n')
 const b=directory(base.replace('First','Second')+'022222222 22222-222 New\n')
 assert.deepEqual(difference(a,b).map(x=>x.kind),['Edited','Same','Removed','Added'])
 assert.equal(a[2].micr,'')
 assert.equal(a[0].route,'001000094')
 assert.ok(difference(a,[...a].reverse()).every(r=>r.kind==='Same'))
 assert.throws(()=>directory('001000094 00094-010 First'))
 assert.throws(()=>directory(base+'012345679 6'))
})
test('keep proposals distinct from reported moves and closures',()=>{
 const json=file=>JSON.parse(fs.readFileSync('web/'+file+'.json'))
 const groups=json('access/guide').cases.map(c=>savedCase(json('branches'),c))
 assert.deepEqual(groups.map(g=>g.length),[1,1,1,1,2])
 assert.equal(groups[0][0].pending,true)
 assert.equal(groups.flat().filter(r=>r.pending).length,1)
 assert.deepEqual(groups.at(-1).map(r=>r.kind),['moved','closed'])
})
import {changes} from '../web/access/model.mjs'
test('directory differences detect an hours edit without treating a row reorder as a change',()=>{
 const a={city:'Test',listing:'9 to 4'},b={city:'Test',listing:'9 to 5'},c={city:'Town',listing:'10 to 3'}
 assert.deepEqual(changes([a,c],[c,a]),{added:[],missing:[]})
 assert.deepEqual(changes([a,c],[c,b]),{added:[b],missing:[a]})
})
