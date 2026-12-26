// Run after tools/data_build.py from the repository root.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const D = require('../content/el/data.json');
const core = fs.readFileSync('src/core/app.js','utf8');
const section = (start,end) => core.slice(core.indexOf(start),core.indexOf(end,core.indexOf(start)));
for(const id of ['g14','g16']){
const CURG = D.grammar.find(g=>g.id===id);
const position = D.course.findIndex(s=>s.id==='w15');
const vocab = D.course[position];
assert.deepEqual(D.course.slice(position-1,position+2).map(s=>s.id),['g14','w15','g16']);
assert.equal(vocab.b.length,4);
for(const b of vocab.b)assert.equal(D.words.filter(w=>w.block===b).length,5);
assert.ok(!D.course[position+1].b);
const words = D.words.filter(w=>vocab.b.includes(w.block));
assert.equal(words.length,20);
assert.ok(words.every(w=>w.cat==='num'&&w.ex.length&&w.tr));
const noop=()=>{};
const api=vm.runInNewContext([
  ...['lang','chk'].map(n=>fs.readFileSync('src/lang/el/'+n+'.js','utf8')),
  'BANK.build(D);',
  core.match(/function normIt.*$/m)[0],
  section('const PARTS=','function lesPool('),
  section('function bankBlock(','function offChk('),
  section('function lesHTML()', 'function lesPump('),
  '({BANK,CHK,LES,LS,lesGo,lesStatic,lesHTML,bankBlock})'
].join('\n'),{D,CURG,GTOP:D.grammar,GBY:{[id]:CURG},OFF:true,ST:{},
  $:()=>({querySelector:noop}),esc:String,btn:(id,label)=>label,
  blockHTML:(s,title,foot)=>foot,exSave:noop,saveST:noop,scrollTo:noop,exUpd:noop});
const {CHK,BANK}=api;
const tasks=BANK.all(id);
const count=id==='g14'?90:60;
assert.equal(tasks.length,count);
assert.ok(tasks.every(t=>!/[α-ω]/.test(t.ru)));
assert.equal(CURG.parts.length,count/30);
assert.equal(new Set(tasks.map(x=>x.ru)).size,count);
assert.equal(new Set(tasks.map(x=>BANK.show(x.ko))).size,count);
// No vocabulary-only prompts, including in the whole-topic bank.
for(const task of tasks){
  assert.ok(BANK.show(task.ko).split(' ').some(w=>!words.some(v=>[v.ko,...v.alt].includes(w))&&!['ή','ένα','ένας','μία','μια'].includes(w)),task.ru);
  assert.ok(task.traps.length,task.ru);
}
if(id==='g16')for(const task of CURG.parts[0].ex.flat()){
  assert.match(task.ko,/^(τρεις|τρία|τέσσερις|τέσσερα|δεκατρείς|δεκατρία|δεκατέσσερις|δεκατέσσερα) /);
}
if(id==='g16')for(const task of CURG.parts[1].ex.flat()){
  assert.ok(task.traps.some(t=>t.why.includes('Подлежащее в')),task.ru);
}
let correct=0,errors=0;
for(const x of tasks){
  const item=BANK.item(x,id);
  if(item.ko.includes('γυρίζουν'))assert.equal(CHK.check(item,item.ko.replace('γυρίζουν','επιστρέφουν')).v,'ok');
  for(const pattern of item.alt)for(const a of CHK.expand(pattern,800,true)){
    assert.equal(CHK.check(item,a).v,'ok',a);
    correct++;
  }
  for(const trap of item.traps)for(const a of CHK.expand(trap.a,800,true)){
    const result=CHK.check(item,a);
    assert.equal(result.v,'bad',a);
    assert.equal(result.note,trap.why,a);
    errors++;
  }
}
for(const size of [1,6]){
  const lesson=api.LES();
  lesson.started=true;
  api.lesGo('q1','ex');
  for(const p of CURG.parts){
    const s=api.LS();
    assert.equal(s.stage,p.id);
    for(let i=0;i<size;i++){
      s.bi=i;
      const block=api.lesStatic(s,i);
      assert.equal(block.length,5);
      assert.equal(JSON.stringify(block.map(x=>x.ru)),JSON.stringify(p.ex[i].map(x=>x.ru)));
      s.res[i]=block.map(x=>CHK.check(x,x.ko));
      assert.ok(s.res[i].every(r=>r.v==='ok'));
      const html=api.lesHTML();
      assert.match(html,/Ещё блок/);
      assert.match(html,/Дальше/);
    }
    assert.equal(api.bankBlock(s,6).length,5);
    api.lesGo(p===CURG.parts.at(-1)?'all':CURG.parts[CURG.parts.indexOf(p)+1].id,'ex');
  }
  assert.equal(lesson.stage,'all');
}
console.log(id,count,'tasks,',correct,'accepted answers,',errors,'explained errors, short and full routes OK');
}
