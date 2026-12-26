// Run from the repository root after tools/data_build.py.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const D = JSON.parse(fs.readFileSync('content/el/data.json', 'utf8'));
const core = fs.readFileSync('src/core/app.js', 'utf8');
const section = (start, end) => core.slice(core.indexOf(start), core.indexOf(end, core.indexOf(start)));
const source = ['lang','chk'].map(n=>fs.readFileSync('src/lang/el/'+n+'.js','utf8')).join('\n');
const BANK = vm.runInNewContext(source+'\n;BANK');
BANK.build(D);
const GTOP = D.grammar.filter(g=>!g.open&&!g.norev);
const GBY = Object.fromEntries(GTOP.map(g=>[g.id,g]));
for(const CURG of GTOP){
  const api=vm.runInNewContext([
    section('const PARTS=', 'function lesPool('),
    section('function bankBlock(', 'function offChk('),
    '({LSTG,LES,lesS,bankBlock})'
  ].join('\n'),{BANK,GTOP,GBY,CURG,OFF:true,ST:{les:{g:CURG.id,stage:'mixkr',by:{}}}});
  const mixed=api.LSTG.filter(st=>st.kind==='mix');
  assert.equal(mixed.map(st=>st.id).join(),CURG.n<3?'':CURG.n<7?'mixrk':'mixrk,mixkr');
  for(const st of mixed){
    const session=api.lesS(st.id);
    const ids=new Set();
    for(let i=0;i<7;i++){
      const block=api.bankBlock(session,i);
      assert.equal(block.length,10);
      assert.equal(new Set(block.map(x=>x.bid)).size,10);
      assert.equal(block.filter(x=>x.t===CURG.id).length,5);
      assert.ok(block.every(x=>GBY[x.t].n<=CURG.n&&(CURG.n<6||GBY[x.t].n>3)));
      if(i<6)block.forEach(x=>ids.add(x.bid));
    }
    assert.equal(ids.size,60);
  }
  for(const st of api.LSTG.filter(s=>s.kind==='all')){
    const session=api.lesS(st.id);
    for(let i=0;i<20;i++){
      const block=api.bankBlock(session,i);
      assert.equal(block.length,st.size);
      assert.ok(block.every(x=>x.t===CURG.id));
    }
  }
}
const hint = vm.runInNewContext(core.match(/function hintRK.*$/m)[0]+';hintRK',{RUC:{}});
for(const [ko,ru] of [['τι κάνεις;','Что ты делаешь?'],['τι κάνετε;','Что вы делаете?'],['τι γίνεται;','Что происходит?']]){
  assert.ok(hint(D.words.find(w=>w.ko===ko)).includes(ru));
}
assert.equal(hint(D.words.find(w=>w.ko==='ναι')),'');
console.log('Mixed and current topic stages and translation hints OK');
