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
  assert.ok(!api.LSTG.some(st=>st.kind==='mix'));
  assert.ok(!api.LES().stage.startsWith('mix'));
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
console.log('Current topic only, saved stages and translation hints OK');
