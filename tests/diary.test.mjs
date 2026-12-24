import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {entries,filter} from '../web/branch-model.mjs';

const data=JSON.parse(readFileSync(new URL('../web/branches.json',import.meta.url)));
const done=entries(data,false);
const notice=entries(data,true);

test('completed events and proposals are disjoint',()=>{
  assert.equal(done.length,78);
  assert.equal(notice.length,4);
  assert.ok(notice.every(r=>r.issued && !r.report && !r.effective));
  assert.deepEqual(done.filter(r=>r.effective).map(r=>r.effective),['2025-11-07']);
  assert.equal(filter(done,{query:'Rocanville'})[0].plan,'2025-08-22');
});
test('filters cross-check the bank and distinguish a move even at the same address',()=>{
  assert.equal(filter(done,{bank:'rbc',kind:'closed',query:'HSBC'}).length,17);
  assert.equal(filter(done,{bank:'rbc',kind:'moved',province:'ON',query:'270 Kingsway'}).length,1);
  assert.equal(filter(done,{bank:'td',query:'Kingsway'}).length,0);
  assert.equal(filter(done,{bank:'nbc',query:'Levis Alphonse'}).length,1);
  assert.equal(filter(done,{kind:'moved',query:'Barons'}).length,1);
  assert.equal(filter(notice,{query:'Richmond'}).length,1);
});
