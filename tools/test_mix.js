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
    const previousTopics=GTOP.filter(g=>g.n<CURG.n&&(CURG.n<6||g.n>3)&&(CURG.n<15||g.n!==5)&&!(st.dir==='kr'&&g.nokr));
    const pool=topics=>new Set(topics.flatMap(g=>BANK.all(g.id).map(x=>BANK.show(x.ko))));
    const current=pool([CURG]),past=pool(previousTopics),fresh=new Set(),review=new Set();
    let previous=[];
    for(let i=0;i<Math.ceil(Math.max(current.size,past.size)*2/5)+2;i++){
      const block=api.bankBlock(session,i);
      assert.equal(block.length,10);
      assert.equal(new Set(block.map(x=>x.ko)).size,10);
      assert.equal(block.filter(x=>x.t===CURG.id).length,5);
      assert.ok(block.every(x=>!previous.includes(x.ko)),CURG.id+' '+i+' '+block.filter(x=>previous.includes(x.ko)).map(x=>x.bid));
      for(const x of block){
        const own=x.t===CURG.id,available=own?current:past,used=own?fresh:review;
        if(!own)assert.ok(previousTopics.some(g=>g.id===x.t));
        assert.ok(available.has(x.ko));
        if(used.size===available.size)used.clear();
        assert.ok(!used.has(x.ko),CURG.id+' '+st.id+' '+i+' '+x.ko);
        used.add(x.ko);
      }
      previous=block.map(x=>x.ko);
      session.mix=JSON.parse(JSON.stringify(session.mix));
    }
  }
  for(const st of api.LSTG.filter(s=>s.kind==='all')){
    const session=api.lesS(st.id);
    const pool=new Set(BANK.all(CURG.id).map(x=>BANK.show(x.ko))),seen=new Set();
    let last=[];
    assert.equal(st.size,10);
    for(let i=0;i<Math.ceil(pool.size*3/10)+1;i++){
      const block=api.bankBlock(session,i);
      assert.equal(block.length,st.size);
      assert.ok(block.every(x=>x.t===CURG.id));
      assert.equal(new Set(block.map(x=>x.ko)).size,10);
      for(const x of block){
        if(seen.size===pool.size)seen.clear();
        assert.ok(pool.has(x.ko)&&!seen.has(x.ko)&&!last.includes(x.ko),CURG.id+' '+i+' '+x.ko);
        seen.add(x.ko);
      }
      last=block.map(x=>x.ko);
      session.whole=JSON.parse(JSON.stringify(session.whole));
    }
  }
}
// With differently sized pools the midpoint between topics must still be 0.5.
// Draw five times from the same topic while both topics have unused tasks.
for(const [r,expected] of [[0.49,'a'],[0.51,'b']]){
  const math=Object.create(Math);
  math.random=()=>r;
  const bank=vm.runInNewContext(source+'\n;BANK',{Math:math});
  const ids=(prefix,n)=>Array.from({length:n},(_,i)=>prefix+i);
  const result=bank.mixedIds(ids('c',20),[ids('a',100),ids('b',10)],{});
  assert.equal(result.filter(x=>x.startsWith(expected)).length,5);
}
const hint = vm.runInNewContext(core.match(/function hintRK.*$/m)[0]+';hintRK',{RUC:{}});
for(const [ko,ru] of [['τι κάνεις;','Что ты делаешь?'],['τι κάνετε;','Что вы делаете?'],['τι γίνεται;','Что происходит?']]){
  assert.ok(hint(D.words.find(w=>w.ko===ko)).includes(ru));
}
assert.equal(hint(D.words.find(w=>w.ko==='ναι')),'');
console.log('Mixed and current topic stages and translation hints OK');
