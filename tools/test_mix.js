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
for (const n of [5,6,7,9,11,13,14]) {
  const CURG = GBY['g'+n] || {n};
  for (const dir of ['rk','kr']) {
    const LBY = {mix:{kind:'mix',dir}};
    const saved = {bl:{0:[{t:'g1'}],1:[{t:'g3'}],2:[{t:'g1'}]},ans:{1:['α']},res:{2:[{}]}};
    const api = vm.runInNewContext([
      section('const MIX_PREV=', 'const PREVG='),
      section('function lesS(id)', 'const LS='),
      section('function bankBlock(', 'function offChk('),
      '({MIX_PREV,lesS,bankBlock})'
    ].join('\n'),{BANK,GTOP,GBY,CURG,OFF:true,LBY,LES:()=>({by:{mix:saved}})});
    assert.equal(api.MIX_PREV.some(g=>g.n<=3), n<6);
    api.lesS('mix');
    assert.equal(Boolean(saved.bl[0]), n<6);
    assert.ok(saved.bl[1] && saved.bl[2]);
    if (n<7) continue;
    const session={stage:'mix'};
    for(let i=0;i<20;i++){
      const block=api.bankBlock(session,i);
      assert.equal(block.length,10);
      assert.equal(block.filter(x=>x.t===CURG.id).length,5);
      assert.ok(block.every(x=>GBY[x.t].n>3&&GBY[x.t].n<=n));
    }
  }
}
const hint = vm.runInNewContext(core.match(/function hintRK.*$/m)[0]+';hintRK',{RUC:{}});
for(const [ko,ru] of [['τι κάνεις;','Что ты делаешь?'],['τι κάνετε;','Что вы делаете?'],['τι γίνεται;','Что происходит?']]){
  assert.ok(hint(D.words.find(w=>w.ko===ko)).includes(ru));
}
assert.equal(hint(D.words.find(w=>w.ko==='ναι')),'');
console.log('Mixed blocks, saved answers and translation hints OK');
