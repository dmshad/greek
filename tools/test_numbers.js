// Run after tools/data_build.py from the repository root.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const D = require('../content/el/data.json');
const core = fs.readFileSync('src/core/app.js','utf8');
const section = (start,end) => core.slice(core.indexOf(start),core.indexOf(end,core.indexOf(start)));
for(const id of ['g15','g17','g19','g21','g23','g25']){
const CURG = D.grammar.find(g=>g.id===id);
const position = D.course.findIndex(s=>s.id==='w16');
const vocab = D.course[position];
const added = D.course[position-2];
assert.deepEqual(D.course.slice(12,17).map(s=>s.id),['g13','w14','g15','w16','g17']);
const cards = D.words.filter(w=>added.b.includes(w.block));
assert.equal(cards.length,20);
assert.equal(new Set(D.words.map(w=>w.id)).size,D.words.length);
for(const card of cards){
  assert.ok(card.ex.length&&card.tr);
  assert.equal(D.words.filter(w=>w.ko===card.ko).length,1);
}
assert.equal(D.words.find(w=>w.id==='a1-145').ko,'μηδέν');
assert.equal(D.words.find(w=>w.id==='a1-165').ko,'το διαβατήριο');
assert.deepEqual(D.course.slice(position-1,position+2).map(s=>s.id),['g15','w16','g17']);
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
const count=id==='g17'?60:['g23','g25'].includes(id)?120:90;
assert.equal(tasks.length,count);
for(const t of tasks){
  const prompt=id==='g25'?t.ru.replace(/^\(Прочитай вслух «[α-ωάέήίόύώ]+»\.\) /,''):t.ru;
  assert.doesNotMatch(prompt,/[α-ω]/i);
}
assert.equal(CURG.parts.length,count/30);
assert.equal(new Set(tasks.map(x=>x.ru)).size,count);
assert.equal(new Set(tasks.map(x=>BANK.show(x.ko))).size,count);
// No vocabulary-only prompts, including in the whole-topic bank.
for(const task of tasks){
  assert.ok(BANK.show(task.ko).split(' ').some(w=>!words.some(v=>[v.ko,...v.alt].includes(w))&&!['ή','ένα','ένας','μία','μια'].includes(w)),task.ru);
  assert.ok(task.traps.length,task.ru);
}
if(id==='g17')for(const task of CURG.parts[0].ex.flat()){
  assert.match(task.ko,/^(τρεις|τρία|τέσσερις|τέσσερα|δεκατρείς|δεκατρία|δεκατέσσερις|δεκατέσσερα) /);
}
if(id==='g17')for(const task of CURG.parts[1].ex.flat()){
  assert.ok(task.traps.some(t=>t.why.includes('Подлежащее в')),task.ru);
}
if(id==='g17'){
  const forms=CURG.parts[0].ex.flat().map(x=>x.ko.split(' ')[0]);
  assert.equal(new Set(forms).size,8);
  for(const form of new Set(forms))assert.ok(forms.filter(w=>w===form).length>=3);
  assert.notEqual(CHK.check(BANK.item(tasks[0],id),'Εσύ τρεις σκύλοι').v,'ok');
}
if(id==='g19'){
  assert.deepEqual(D.course.slice(16,19).map(s=>s.id),['g17','w18','g19']);
  const home=D.course[17];
  assert.equal(home.b.length,4);
  for(const b of home.b)assert.equal(D.words.filter(w=>w.block===b&&w.tr&&w.ex.length).length,5);
  assert.ok(!D.course[18].b);
  for(const [n,answer] of [[7,'Εγώ βλέπω τον σκύλο του οδηγού'],[21,'Τρεις φίλοι του γείτονα ζουν σε μια πολυκατοικία'],[26,'Αυτός ανοίγει την πόρτα του γείτονα'],[27,'Πληρώνουμε εμείς το ενοίκιο του πατέρα'],[52,'Η κόρη της γειτόνισσας έχει χελώνα']]){
    assert.equal(CHK.check(BANK.item(tasks[n-1],id),answer).v,'ok',answer);
  }
  assert.notEqual(CHK.check(BANK.item(tasks[20],id),'Εσύ '+BANK.show(tasks[20].ko)).v,'ok');
}
if(id==='g21'){
  assert.deepEqual(D.course.slice(18,21).map(s=>s.id),['g19','w20','g21']);
  const furniture=D.course[19];
  assert.equal(furniture.b.length,4);
  for(const b of furniture.b)assert.equal(D.words.filter(w=>w.block===b&&w.tr&&w.ex.length).length,5);
  assert.ok(!D.course[20].b);
  for(const [n,answer] of [[4,'Οι καθρέπτες είναι στο υπνοδωμάτιο'],[33,'Τα φώτα στο σπίτι δεν λειτουργούν'],[42,'Τα φύλλα χαρτιού είναι στον φάκελο'],[61,'Ένα ρολόι δεν λειτουργεί'],[77,'Δύο κινητά τηλέφωνα είναι στο υπνοδωμάτιο']]){
    assert.equal(CHK.check(BANK.item(tasks[n-1],id),answer).v,'ok',answer);
  }
  for(const [n,answer] of [[16,'Εσύ τρεις καναπέδες'],[40,'Τα κινητά δεν εργάζονται'],[61,'Ένα ρολόι δεν δουλεύουν']]){
    assert.notEqual(CHK.check(BANK.item(tasks[n-1],id),answer).v,'ok',answer);
  }
}
if(id==='g23'){
  assert.deepEqual(D.course.slice(20,23).map(s=>s.id),['g21','w22','g23']);
  const food=D.words.filter(w=>D.course[21].b.includes(w.block));
  assert.equal(food.length,20);
  assert.ok(food.every(w=>w.ex.length&&w.tr&&!/[α-ω]/i.test(w.ru+(w.hintRK||''))));
  assert.ok(!D.course[22].b);
  for(const [n,answer] of [[10,'Η αδελφή βλέπει τα σκυλιά'],[31,'Εγώ παίρνω τις τομάτες'],[48,'Η μητέρα φτιάχνει τον μουσακά'],[72,'Εσύ προσθέτεις το ελαιόλαδο στα λαχανικά'],[83,'Τα κρεβάτια είναι στα υπνοδωμάτια'],[99,'Τα αγόρια επιστρέφουν σπίτι'],[111,'Τα παιδιά κάνουν τα μαθήματά τους'],[118,'Οι σερβιτόρες φέρνουν τα πιάτα']]){
    assert.equal(CHK.check(BANK.item(tasks[n-1],id),answer).v,'ok',answer);
  }
  for(const [n,answer] of [[1,'Εσύ περιμένω τους φίλους'],[1,'Περιμένω τους φίλοι'],[3,'Ψάχνουμε στις δασκάλες'],[10,'Η αδερφή βλέπει τα σκύλους'],[61,'Δίνω το ψωμί τα παιδιά'],[91,'Εγώ οι δάσκαλοι φεύγουν']]){
    assert.notEqual(CHK.check(BANK.item(tasks[n-1],id),answer).v,'ok',answer);
  }
}
if(id==='g25'){
  assert.deepEqual(D.course.slice(22,25).map(s=>s.id),['g23','w24','g25']);
  const cafe=D.words.filter(w=>D.course[23].b.includes(w.block));
  assert.equal(cafe.length,20);
  assert.ok(cafe.every(w=>w.ex.length&&w.tr&&!/[α-ω]/i.test(w.ru+(w.hintRK||''))));
  assert.ok(!D.course[24].b);
  for(const [n,answer] of [[1,'Εσύ με βλέπεις;'],[8,'Ο αστυνομικός μάς βλέπει'],[8,'Ο αστυνομικός μας βλέπει'],[51,'Ψάχνω τη ζάχαρη. Τη βρίσκεις στο ντουλάπι;'],[53,'Εγώ παίρνω το μενού. Εγώ το διαβάζω.'],[68,'Οι τηλεοράσεις λειτουργούν. Τις αγοράζουμε.'],[91,'Εσείς με καταλαβαίνετε; Θα ήθελα ένα μενού.'],[105,'Βλέπετε τα μενού; Τα διαβάζουμε.']]){
    assert.equal(CHK.check(BANK.item(tasks[n-1],id),answer).v,'ok',answer);
  }
  for(const [n,answer] of [[1,'Εγώ με βλέπεις'],[1,'Με εσύ βλέπεις'],[2,'Περιμένω σε'],[53,'Παίρνω το μενού. Τον διαβάζω.'],[53,'Παίρνω τον κατάλογο. Το διαβάζω.'],[105,'Βλέπετε τα μενού; Τους διαβάζουμε.']]){
    assert.notEqual(CHK.check(BANK.item(tasks[n-1],id),answer).v,'ok',answer);
  }
}
let correct=0,errors=0;
for(const x of tasks){
  const item=BANK.item(x,id);
  if(item.ko.includes('γυρίζουν'))assert.equal(CHK.check(item,item.ko.replace('γυρίζουν','επιστρέφουν')).v,'ok');
  if(item.ko.includes('δουλεύουν')){
    const synonym=id==='g21'||id==='g25'||item.ko.includes('φορτιστές')?'λειτουργούν':'εργάζονται';
    assert.equal(CHK.check(item,item.ko.replace('δουλεύουν',synonym)).v,'ok');
  }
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
      assert.match(html,i===5?/С первого блока/:/Ещё блок/);
      assert.match(html,/Дальше/);
    }
    assert.deepEqual(api.lesStatic(s,6),api.lesStatic(s,0));
    assert.equal(api.bankBlock(s,6).length,5);
    api.lesGo(p===CURG.parts.at(-1)?'all':CURG.parts[CURG.parts.indexOf(p)+1].id,'ex');
  }
  assert.equal(lesson.stage,'all');
}
console.log(id,count,'tasks,',correct,'accepted answers,',errors,'explained errors, short and full routes OK');
}
