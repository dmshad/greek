// Run the packaged app in script order with local progress and no cloud connection.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('index.html','utf8');
const data = html.match(/id="data">([\s\S]*?)<\/script>/)[1];
const app = html.match(/<script>\s*\n([\s\S]*?)<\/script>/)[1];
assert.match(html, /id="mm" hidden><button data-m="train">Тема<\/button>/);
const noop = ()=>{};
function start(progress, position='w6', inspect, layout=2, previousApp=null) {
  const values = new Map([
    ['el:coursePos_trainer',JSON.stringify({cur:position,ts:Date.now(),layout})],
    ['el:trainer',JSON.stringify(progress)]
  ]);
  if(previousApp)values.set('el:app',previousApp);
  const localStorage = {getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
  const nodes = new Map();
  function node(id) {
    if(!nodes.has(id)) nodes.set(id,{
      textContent:id==='data'?data:'', innerHTML:'', dataset:{}, style:{setProperty:noop},
      classList:{toggle:noop,add:noop,remove:noop},listeners:{},addEventListener(type,fn){(this.listeners[type]??=[]).push(fn);},
      querySelector:node,querySelectorAll:()=>[],scrollIntoView:noop,removeAttribute:noop,focus:noop,blur:noop
    });
    return nodes.get(id);
  }
  const document = Object.assign(node('document'),{getElementById:id=>['gcard','tcard'].includes(id) && !node('list').innerHTML.includes(id) ? null : node(id),body:node('body'),documentElement:node('html')});
  const context = vm.createContext({document,addEventListener:noop,window:{},localStorage,scrollTo:noop,setTimeout:noop,clearTimeout:noop,clearInterval:noop,setInterval:noop,requestAnimationFrame:noop});
  vm.runInContext(app,context);
  assert.doesNotMatch(node('list').innerHTML,/Загрузка/);
  if(inspect)return inspect(expr=>vm.runInContext(expr,context));
  assert.equal(vm.runInContext('TREADY && COURSE.cur',context),'w6');
  return vm.runInContext('SS()',context);
}
for(const app of [null,'dict','gram','rev','stat','wk']){
  start({},'w14',read=>assert.equal(read('S.app'),'train'),2,app);
}
const session = {stage:'s0',dir:'rk',seen:1,bn:1,pos:0,q:[{id:'a1-055'}],ph:'q',res:{},cur:{st:'shown',r:'bad',v:'ошибка'}};
const saved = {sess:{theme:'9,10,11,12',cur:'s0',by:{s0:session}}};
assert.equal(start(saved).cur.v,'ошибка');
assert.equal(start({rs:{rk:session}}).stage,'s0');
assert.equal(start({}).stage,'s0');
console.log('Topic 6 startup with saved answers and fresh progress OK');

const old = {course:{cur:'g15'},les:{g:'g15',stage:'q1',started:true,view:'ex',by:{
  q1:{kind:'les',stage:'q1',bi:0,bl:{0:[{t:'g15',ko:'μηδέν',ru:'0'}]},ans:{0:['μηδέν']},res:{}}
}}};
for(const position of ['w15','g15']){
  start(position==='g15'?old:{},position,read=>{
    assert.equal(read('TREADY && COURSE.cur'),'w16');
    assert.equal(read('CURG'),null);
    assert.equal(read('CURW.map(a=>a.length).join()'),'5,5,5,5');
    assert.equal(read('D.tables.some(t=>t.n===11)'),true);
    assert.equal(read('COURSE.steps[COURSE.idx+1].id'),'g17');
    assert.equal(read('D.grammar.some(g=>g.n===17)'),false);
    assert.match(read('wIntroHTML(STG.s0)'),/μηδέν/);
    assert.doesNotMatch(read('wIntroHTML(STG.s0)'),/ένας|έχω|>ή</);
    if(position==='g15'){
      assert.equal(read('ST.les.g'),'g17');
      assert.equal(read('ST.les.by.q1.ans[0][0]'),'μηδέν');
      assert.equal(read('ST.les.by.q1.bl[0][0].t'),'g17');
    }
    assert.ok(read("COURSE.set('g17')"));
    start(JSON.parse(read('JSON.stringify(ST)')),'g17',next=>{
      assert.equal(next('TREADY && CURG.n'),17);
      assert.equal(next('CURW.length'),0);
      assert.equal(next('REG.filter(w=>w.block>=25&&w.block<=28).length'),20);
      if(position==='g15'){
        assert.equal(next('LES().previous.by.q1.ans[0][0]'),'μηδέν');
        assert.equal(next('LES().stage'),'q1');
        assert.equal(next('lesStatic(lesS("q1"),0)[0].ru'),'Три собаки');
      }
    });
  },null);
}
console.log('Vocabulary 16, grammar 17 and legacy position OK');

const loaded=start({},'w2',read=>read('COURSE.steps.map(COURSE.loaded)'));
for(const step of JSON.parse(data).course.filter((s,i)=>s.k==='w' && loaded[i])){
  start({},step.id,read=>{
    const modern=Number(step.id.slice(1))>=14;
    assert.equal(read('FLOW.join()'),'s0,s1,s2,s3,all'+(modern?'':',allkr')+(step.id==='w2'?'':',mixrk,mixkr'));
    if(step.id!=='w2'){
      if(modern){
        assert.equal(read('STG.all.label'),'Вся тема');
        assert.equal(read('STAGES.filter(s=>s.dir==="kr").map(s=>s.id).join()'),'mixkr');
        start({sess:{theme:step.b.join(),cur:'allkr',by:{}}},step.id,next=>assert.equal(next('SS().stage'),'mixrk'));
      }
      read(modern?"goStage('all')":"goStage('allkr')");
      for(const id of ['mixrk','mixkr']){
        read("$('tnx').onclick()");
        assert.equal(read('SS().stage'),id);
        const current=read('CURS'),old=new Set(read('mixWords.flat()'));
        assert.equal(old.size,20*(Number(step.id.slice(1))/2-1));
        assert.ok(read('mixWords.flat().every(id=>typeof BY[id].block==="number")'));
        const fresh=new Set(),past=new Set();
        let previous=[];
        for(let i=0;i<2*old.size/5+2;i++){
          if(i)read("act(SS().bi===5?'ns':'nb')");
          const block=read('SS().q.map(x=>x.id)');
          assert.equal(block.length,10);
          assert.equal(new Set(block).size,10);
          assert.equal(block.filter(x=>current.has(x)).length,5);
          assert.ok(block.every(x=>!previous.includes(x)));
          for(const x of block){
            const pool=current.has(x)?current:old,used=pool===current?fresh:past;
            assert.ok(pool.has(x));
            if(used.size===pool.size)used.clear();
            assert.ok(!used.has(x),step.id+' '+id+' repeated '+x);
            used.add(x);
          }
          previous=block;
          if(i===5)start(JSON.parse(read('JSON.stringify(ST)')),step.id,next=>{
            assert.equal(next('SS().stage'),id);
            assert.equal(next('SS().q.map(x=>x.id).join()'),block.join());
            next('nextBlock(SS())');
            assert.ok(next('SS().q.map(x=>x.id)').every(x=>!previous.includes(x)));
          });
          read("for(let j=0;j<10;j++)adv(SS(),'ok');updT()");
          assert.equal(read('SS().ph'),'sum');
          assert.equal(read("$('tnx').disabled"),false);
        }
      }
    }
    assert.equal(read('CURS.size'),20);
    assert.ok(read('STAGES.filter(s=>s.kind==="sec").every(s=>wIntroHTML(s).split("lw wli").length===6)'));
    for(const id of modern?['all']:['all','allkr']){
      read("goStage('"+id+"')");
      let last=[];
      for(let i=0;i<8;i++){
        if(i)read("act(SS().bi===1?'ns':'nb')");
        const ids=read('SS().q.map(x=>x.id)');
        assert.equal(ids.length,10);
        assert.equal(new Set(ids).size,10);
        assert.ok(ids.every(x=>read('CURS').has(x)&&!last.includes(x)));
        last=ids;
        read("adv(SS(),'bad');for(let j=1;j<10;j++)adv(SS(),'ok');updT()");
        assert.match(read("$('tmeta').textContent"),/Повтор ошибок/);
        read("adv(SS(),'bad');updT()");
        assert.equal(read('SS().ph'),'sum');
        assert.equal(read("$('tnx').disabled"),false);
        if(i===1)start(JSON.parse(read('JSON.stringify(ST)')),step.id,next=>{
          next("act('ns')");
          assert.ok(next('SS().q.map(x=>x.id)').every(x=>!ids.includes(x)));
        });
      }
    }
    if(step.id==='w16'){
      assert.ok(read('buildSeries("rev").flat().every(id=>!CURS.has(id))'));
      assert.ok(read('REG.some(w=>w.ko==="έχω")'));
    }
  });
}
start({},'w14',read=>{
  read("goStage('mixrk');adv(SS(),'ok')");
  const saved=JSON.parse(read('JSON.stringify(ST)')),a=saved.sess.by.mixrk;
  delete a.mix;
  a.blocks=a.blocks.map(b=>b.slice(0,5));
  a.q=a.q.slice(0,5);
  start(saved,'w14',next=>{
    assert.equal(next('SS().pos'),1);
    assert.equal(next('SS().q.length'),10);
    assert.equal(next('SS().q[0].id'),a.q[0].id);
    assert.ok(next('SS().blocks.every(b=>new Set(b).size===10&&b.filter(x=>CURS.has(x)).length===5)'));
  });
});
start({},'w14',read=>{
  read("goStage('mixrk');adv(SS(),'bad')");
  const first=read("SS().q.map(x=>x.id).join()");
  read("$('tdir').onclick()");
  assert.equal(read("SS().stage"),'mixkr');
  assert.equal(read("SS().mix.current.used.length"),5);
  read("$('tdir').onclick()");
  assert.equal(read("SS().q.map(x=>x.id).join()"),first);
  assert.equal(read('SS().pos'),1);
  read("for(let i=1;i<10;i++)adv(SS(),'ok')");
  assert.equal(read('SS().q.length'),11);
  assert.ok(read('SS().q[10].rep'));
  read("adv(SS(),'bad')");
  assert.equal(read('SS().ph'),'sum');
});
const prior={stage:'all',dir:'rk',bn:1,bi:0,pos:1,ph:'q',res:{'a1-145':'ok'},cur:{st:'shown',v:'έχω'},
  blocks:[['a1-145','a1-096','a1-146']],q:['a1-145','a1-096','a1-146'].map(id=>({id}))};
start({sess:{theme:'25,26,27,28',cur:'all',by:{all:prior}}},'w15',read=>{
  assert.equal(read('SS().q.length'),10);
  assert.equal(read('SS().q[SS().pos].id'),'a1-146');
  assert.equal(read('SS().cur.st'),'ask');
  assert.equal(read("SS().res['a1-145']"),'ok');
},null);
console.log('Vocabulary mixed stages, current-only cards and saved queues OK');

const one={kind:'les',stage:'q2',bi:0,bl:{0:[{t:'g16',u:'u2',ru:'Один друг',ko:'ένας φίλος'}]},ans:{0:['ένας φίλος']},res:{}};
start({les:{g:'g16',stage:'q2',view:'ex',started:true,by:{q2:one},qa:{}}},'g16',read=>{
  assert.equal(read('LES().previous.by.q2.ans[0][0]'),'ένας φίλος');
  assert.equal(read('LES().stage'),'q1');
  assert.equal(read('LES().started'),false);
  assert.equal(read('COURSE.cur'),'g17');
},null);
for(const [i,step] of JSON.parse(data).course.entries()){
  assert.equal(+step.id.slice(1),i+1);
  assert.equal(step.k,i%2?'w':'g');
  if(!loaded[i])continue;
  start({},step.id,read=>{
    assert.equal(read("S.ttab"),step.k);
    assert.ok(read("$('tsp').textContent").startsWith('Тема '+(i+1)+' · '));
    if(step.k==='g'){
      assert.equal(read('!!LBY.allkr'),i+1<14&&![1,3].includes(i+1));
      assert.equal(read("!!LBY.mixrk"),i+1>=3);
      assert.equal(read("!!LBY.mixkr"),i+1>=7);
      if(i+1>=14){
        assert.equal(read('LSTG.map(s=>s.id).join()'),read('PARTS.map(p=>p.id).join()')+',all,mixrk,mixkr,end');
        assert.equal(read('LBY.all.label'),'Вся тема');
        assert.equal(read('LSTG.filter(s=>s.dir==="kr").map(s=>s.id).join()'),'mixkr');
        read("LES().started=true;LES().stage='allkr';LES().view='ex'");
        start(JSON.parse(read('JSON.stringify(ST)')),step.id,next=>assert.equal(next('LES().stage'),'mixrk'));
      }
      read("LES().started=true;lesGo('all');genBlock(LS(),0);exUpd()");
      assert.equal(read('LS().bl[0].length'),10);
      assert.ok(read('LS().bl[0].every(x=>x.t===CURG.id)'));
      if(i+1>=7){
        assert.equal(read("LSTG.slice(-3).map(s=>s.id).join()"),'mixrk,mixkr,end');
        for(const id of ['mixrk','mixkr']){
          read("LES().started=true;lesGo('"+id+"');genBlock(LS(),0);exUpd()");
          assert.match(read("$('gcard').innerHTML"),id==='mixkr'?/Показать перевод/:/textarea/);
          start(JSON.parse(read('JSON.stringify(ST)')),step.id,next=>assert.equal(next('LES().stage'),id));
          for(let k=0;k<6;k++){
            read("LS().bi="+k+";genBlock(LS(),LS().bi)");
            if(id==='mixkr')read("for(let j=0;j<10;j++){translateCard(LS(),'show');translateCard(LS(),'ok')}");
            else read("for(const x of LS().bl[LS().bi])advanceCard(LS(),offChk(x,x.ko,'rk'))");
            assert.match(read("$('gcard').innerHTML"),/Ещё блок/);
            assert.match(read("$('gcard').innerHTML"),id==='mixkr'?/Дальше: Итог/:/Дальше: Смешанные ГРЕ→РУС/);
          }
        }
      }
    }
  });
}
start({les:{g:'g14',stage:'end',by:{},started:true}},'g14',read=>{
  assert.equal(read('LES().stage'),'q1');
  assert.equal(read('COURSE.cur'),'g15');
  assert.ok(read('D.tables.find(t=>t.n===4).parts.some(p=>p.title.startsWith("4г")&&p.rows.length===3)'));
  read("LES().started=true;lesGo('mixkr');genBlock(LS(),0);exUpd()");
  assert.match(read("$('gcard').innerHTML"),/Показать перевод/);
  assert.doesNotMatch(read("$('gcard').innerHTML"),/textarea|Неверно/);
  read("translateCard(LS(),'show')");
  assert.match(read("$('gcard').innerHTML"),/Неверно/);
  read("translateCard(LS(),'bad');translateCard(LS(),'ok')");
  assert.equal(read("LS().card.marks.length"),1);
  const oldBlock=JSON.parse(read('JSON.stringify(ST)'));
  delete oldBlock.les.by.mixkr.mix;
  oldBlock.les.by.mixkr.bl[0].length=5;
  start(oldBlock,'g15',next=>{
    assert.equal(next('LS().bl[0].filter(x=>x.t===CURG.id).length'),5);
    assert.equal(next('new Set(LS().bl[0].map(x=>x.bid)).size'),10);
    assert.match(next("$('gcard').innerHTML"),/2 \/ 10/);
    next("for(let i=1;i<10;i++){translateCard(LS(),'show');translateCard(LS(),'ok')}");
    assert.match(next("$('gcard').innerHTML"),/Повтор ошибок · 1 \/ 1/);
    next("translateCard(LS(),'show');translateCard(LS(),'bad')");
    assert.match(next("$('gcard').innerHTML"),/9 из 10/);
    assert.match(next("$('gcard').innerHTML"),/Дальше/);
    assert.match(next("$('gcard').innerHTML"),/Ещё блок/);
    next("lesGo('q1','ex')");
    assert.match(next("$('gcard').innerHTML"),/textarea/);
  });
},null);
start({},'g17',read=>{
  read("S.app='rev';S.rtab='g';ST.grd='kr';newSeries();genBlock(GS(),0);exUpd()");
  assert.match(read("$('gcard').innerHTML"),/Показать перевод/);
  assert.ok(read('GS().bl[0].every(x=>!GBY[x.t].nokr)'));
  read("for(let i=0;i<10;i++){translateCard(GS(),'show');translateCard(GS(),'ok')}");
  assert.match(read("$('gcard').innerHTML"),/10 из 10/);
});
console.log('Numbered headings, lesson migration, cards, reload and review OK');

start({},'w14',read=>{
  assert.equal(read('D.tables.some(t=>t.n===11)'),false);
  assert.equal(read('D.tables.find(t=>t.n===4).parts.some(p=>p.title.startsWith("4г"))'),false);
  assert.equal(read('CURW.map(b=>b.length).join()'),'5,5,5,5');
  assert.equal(read('CURW[0].map(w=>w.ko).join()'),'το διαβατήριο,το πορτοφόλι,η βαλίτσα,το κλειδί,ο φορτιστής');
  assert.equal(read('CURW[1].map(w=>w.ko).join()'),'ο σκύλος,η γάτα,ο λαγός,ο παπαγάλος,η χελώνα');
  assert.equal(read('BY["a1-145"]'),undefined);
  assert.ok(read("COURSE.set('g15')"));
  assert.equal(read('ST.course.layout'),2);
});

start({},'g17',read=>{
  read('XS();ST.au.done=AUT().map(t=>t.id)');
  assert.ok(read('AUT().length>1'));
  assert.ok(read("AUT().every(t=>{const state={};const blocks=Array.from({length:3},()=>auSeries(t,{kind:'all'},state)).flat();return blocks.every((b,i)=>b.length===10&&new Set(b).size===10&&(!i||b.every(id=>!blocks[i-1].includes(id))))})"));
  assert.ok(read("AUT().every(t=>auSeries(t,{kind:'mix'}).every(b=>b.length===10&&new Set(b).size===10&&b.filter(id=>t.ws.includes(id)).length===5))"));
});
console.log('Default lesson launch and ten-item mixed blocks OK');

start({},'g15',read=>{
  read("LES().started=true;lesGo('all');genBlock(LS(),0)");
  const saved=JSON.parse(read('JSON.stringify(ST)')),a=saved.les.by.all;
  delete a.whole;
  a.bl[0].length=8;
  a.used=a.bl[0].map(x=>x.bid);
  a.ans[0]=['δοκιμή'];
  start(saved,'g15',next=>{
    assert.equal(next('LS().ans[0][0]'),'δοκιμή');
    assert.equal(next('new Set(LS().bl[0].map(x=>x.ko)).size'),10);
    next('genBlock(LS(),1)');
    assert.equal(next('new Set(LS().bl[0].concat(LS().bl[1]).map(x=>x.ko)).size'),20);
  });
  read("lesGo('mixrk');genBlock(LS(),0)");
  const legacy=JSON.parse(read('JSON.stringify(ST)')),b=legacy.les.by.mixrk.bl[0];
  b[b.findIndex(x=>x.t!=='g15')]=read("BANK.item(BANK.all('g5')[0],'g5')");
  start(legacy,'g15',next=>{
    assert.ok(next("LS().bl[0].every(x=>!['g1','g3','g5'].includes(x.t))"));
    assert.equal(next("LS().bl[0].filter(x=>x.t==='g15').length"),5);
  });
});

// Exercise the actual card buttons and saved settings in the packaged app.
const clickCard=a=>`$('list').listeners.click.forEach(fn=>fn({target:{closest:q=>q==='#gcard [data-a]'?{dataset:{a:'${a}'}}:null}}))`;
const toggle=(key,on)=>`$('card').listeners.change.forEach(fn=>fn({target:{dataset:{repeat:'${key}'},checked:${on}}}))`;
const savedState=read=>JSON.parse(read("LSX.getItem(LSK)"));
start({},'g17',read=>{
  read('openSet()');
  assert.equal(read(`$('card').innerHTML.match(/data-repeat="[a-zA-Z]+" checked/g)?.length`),2);
  read(toggle('repeatWords',false));
  read("LES().started=true;lesGo('q1','ex')");
  assert.equal(read("$('gcard').innerHTML.match(/<textarea/g).length"),1);
  read("LS().ans[0][0]='[]';chkBlock()");
  assert.match(read("$('gcard').innerHTML"),/Опечатка/);
  read(clickCard('gmark'));
  read(clickCard('gadvance'));
  for(let i=1;i<5;i++){
    if(i===1||i===4)read(clickCard('gskip'));
    else read(`LS().ans[0][${i}]=LS().bl[0][${i}].ko;chkBlock()`);
    read(clickCard('gadvance'));
  }
  assert.equal(read('LS().card.retry.join()'),'1,4');
  assert.equal(read('LS().res[0]'),undefined);
  read("setCardAnswer(LS(),LS().card,1,LS().bl[0][1].ko);chkBlock()");
  start(savedState(read),'g17',next=>{
    assert.equal(next('ST.repeatWords'),false);
    assert.match(next("$('gcard').innerHTML"),/Повтор ошибок · 1 \/ 2/);
    next(clickCard('gadvance'));
    next(clickCard('gskip'));
    next(clickCard('gadvance'));
    assert.equal(next('LS().res[0].map(r=>r.v).join()'),'ok,bad,ok,ok,bad');
    assert.equal(next('LS().ans[0][1]'),'-');
    assert.match(next("$('gcard').innerHTML"),/Дальше/);
    next(toggle('repeatGrammar',false));
    next(toggle('repeatWords',true));
    for(let i=1;i<=5;i++){
      next(clickCard('gnext'));
      for(let j=0;j<5;j++){next(clickCard('gskip'));next(clickCard('gadvance'));}
      assert.match(next("$('gcard').innerHTML"),/Дальше/);
    }
    next(clickCard('gnext'));
    start(savedState(next),'g17',again=>{
      assert.equal(again('ST.repeatGrammar'),false);
      assert.equal(again('ST.repeatWords'),true);
      assert.match(again("$('tst').innerHTML"),/✓ Часть 1/);
      assert.equal(again("$('tcnt').textContent"),'Блок 1 / 6');
      assert.equal(again('LS().bl[6][0].ru'),again('CURG.parts[0].ex[0][0].ru'));
    });
  });
});
for(const repeatWords of [true,false])start({repeatWords},'w14',read=>{
  read("goStage('all');act('dk');act('next');for(let i=1;i<10;i++)adv(SS(),'ok')");
  if(repeatWords)read("adv(SS(),'ok')");
  assert.equal(read('SS().ph'),'sum');
  assert.equal(read('SS().q.length'),repeatWords?11:10);
  assert.equal(read('ST.stats[SS().q[0].id].join()'),'0,0,1');
  assert.equal(read('ST.tw[THEME][SS().q[0].id].c'),0);
});
console.log('Single cards, retries, saved settings and completed sections OK');
start({},'g17',read=>{
  read("S.app='rev';S.rtab='g';ST.grd='au';newSeries();genBlock(GS(),0);exUpd()");
  assert.match(read("$('gcard').innerHTML"),/Слушать/);
  assert.equal(read("$('gcard').innerHTML.match(/<textarea/g).length"),1);
  read(clickCard('gskip'));
  read(clickCard('gadvance'));
  for(let i=1;i<10;i++){
    read(`GS().ans[0][${i}]=GS().bl[0][${i}].ko;chkBlock()`);
    read(clickCard('gadvance'));
  }
  assert.match(read("$('gcard').innerHTML"),/Повтор ошибок/);
  read(clickCard('gskip'));
  read(clickCard('gadvance'));
  assert.match(read("$('gcard').innerHTML"),/9 из 10/);
});
console.log('Dictation cards OK');

for(const id of ['g15','g17'])start({},id,read=>{
  const intro=read('lesHTML()');
  assert.doesNotMatch(intro,/Автономный режим|Claude|Смешанные|Вся тема|Этапы/);
  assert.equal((intro.match(/<li>/g)||[]).length,id==='g15'?3:2);
  if(id==='g15'){
    const theory=read('lesTheory(LBY.q2)');
    assert.match(theory,/η μαμά → οι μαμάδες/);
    assert.match(theory,/η γιαγιά → οι γιαγιάδες/);
  }
  assert.doesNotMatch(read('revHTML()'),/Автономный режим|Claude/);
});

// Simulate a keyboard animation and a browser that fires events on every scroll.
start({},'g17',read=>{
  read(`
    const events={},moves=[],timers=new Map();
    const handlers={
      addEventListener:(k,fn)=>events[k]=fn,
      removeEventListener:(k,fn)=>{if(events[k]===fn)delete events[k]}
    };
    const view={...handlers,height:800,scale:1,offsetTop:0};
    Object.assign(window,handlers,{visualViewport:view,scrollBy:(x,y)=>{
      moves.push(y);events.scroll?.();events.resize?.();
    }});
    let id=0,edge=470;
    setTimeout=fn=>{timers.set(++id,fn);return id};
    clearTimeout=i=>timers.delete(i);
    function settle(){for(const [i,fn] of [...timers]){timers.delete(i);fn()}}
    const input=document.activeElement={matches:()=>true,nextElementSibling:{
      classList:{contains:()=>true},getBoundingClientRect:()=>({bottom:edge})
    }};
    watchGrammarKeyboard();
    const focus=()=>$('list').listeners.focusin.at(-1)({target:input});
    focus();
    for(let i=0;i<30;i++){view.height-=10;events.resize()}
    settle();
  `);
  assert.equal(read('moves.length'),0);
  assert.equal(read('edge=550;view.offsetTop=100;focus();settle();moves.length'),0);
  assert.equal(read('view.offsetTop=0;focus();settle();moves.join()'),'62');
  assert.equal(read('for(let i=0;i<50;i++){events.scroll?.();events.resize?.();settle()} moves.length'),1);
  assert.equal(read('focus();events.touchmove();settle();moves.length'),1);
  assert.equal(read('focus();document.activeElement=null;settle();moves.length'),1);
  assert.equal(read('timers.size'),0);
  read(`
    LES().started=true;lesGo('q1','ex');
    const frames=[];
    requestAnimationFrame=fn=>frames.push(fn);
    Object.assign(input,{style:{height:'56px'},dataset:{k:'0'},value:'τρεις',
      closest:q=>q==='#gcard .gin'?input:null});
    document.activeElement=input;
    function type(height,bottom){
      input.scrollHeight=height-2;edge=bottom;
      for(const fn of $('list').listeners.input)fn({target:input});
      for(const fn of frames.splice(0))fn();
      settle();
      return moves.join();
    }
    moves.length=0;view.offsetTop=20;
  `);
  assert.equal(read('type(56,488)'), '');
  assert.equal(read('type(90,514)'), ''); // extra line still fits
  assert.equal(read('type(124,548)'), '40'); // 28 px covered + 12 px gap
  assert.equal(read('type(124,548)'), '40'); // no new line, no second scroll
  assert.equal(read('type(90,530)'), '40'); // deleting text never pulls the page back
  assert.equal(read('type(158,576)'), '40,68'); // multiline paste
  assert.equal(read('document.activeElement=null;type(192,600)'), '40,68');
  assert.equal(read('LS().ans[0][0]'),'τρεις');

  // iPhone screenshot at 3x: keyboard begins at 594, floating toolbar at 536.
  // Limit scroll to the actual document height, as on a short page in Safari.
  read(`
    window.navigator={userAgent:'iPhone'};
    document.documentElement.clientHeight=912;
    document.activeElement=input;
    view.height=594;view.offsetTop=20;
    moves.length=0;
    window.scrollBy=(x,y)=>{
      const room=Math.max(0,edge+40+(parseFloat($('gcard').style.marginBottom)||0)-912);
      const actual=Math.min(y,room);
      moves.push(actual);edge-=actual;
      events.scroll?.();events.resize?.();
    };
  `);
  assert.equal(read('type(56,530);type(90,546)'), '');
  assert.equal(read('type(124,598)'), '56');
  assert.equal(read('edge-view.offsetTop'),522);
  assert.equal(read('type(158,edge+34)'), '56,34');
  assert.equal(read('type(158,edge)'), '56,34');
  assert.equal(read('edge-view.offsetTop'),522);
  assert.equal(read("exUpd();$('gcard').style.marginBottom"),'');
  assert.equal(read('view.height=912;view.offsetTop=0;type(192,888)'), '56,34');
});
console.log('Topic introductions, plural examples and keyboard and line wrapping OK');

start({},'g17',read=>{
  assert.ok(read("COURSE.set('w18')"));
  start(JSON.parse(read('JSON.stringify(ST)')),'w18',home=>{
    assert.equal(home('CURW.map(a=>a.length).join()'),'5,5,5,5');
    assert.match(home('wIntroHTML(STG.s0)'),/σπίτι/);
    const genitive="D.tables.find(t=>t.n===4).parts.some(p=>p.title.startsWith('Родительный'))";
    assert.equal(home(genitive),false);
    assert.ok(home("COURSE.set('g19')"));
    start(JSON.parse(home('JSON.stringify(ST)')),'g19',lesson=>{
      assert.equal(lesson('TREADY && CURG.n'),19);
      assert.equal(lesson(genitive),true);
      assert.equal(lesson('CURW.length'),0);
      assert.equal(lesson('lesStatic(lesS("q1"),0)[0].ru'),'Дом соседа');
    });
  });
});
console.log('Home vocabulary, genitive and table visibility OK');

start({},'g19',read=>{
  assert.ok(read("COURSE.set('w20')"));
  start(JSON.parse(read('JSON.stringify(ST)')),'w20',home=>{
    assert.equal(home('CURW.map(a=>a.length).join()'),'5,5,5,5');
    assert.match(home('wIntroHTML(STG.s0)'),/κρεβάτι/);
    const plural="D.tables.find(t=>t.n===4).parts.some(p=>p.after===21)";
    assert.equal(home(plural),false);
    assert.ok(home("COURSE.set('g21')"));
    start(JSON.parse(home('JSON.stringify(ST)')),'g21',lesson=>{
      assert.equal(lesson('TREADY && CURG.n'),21);
      assert.equal(lesson(plural),true);
      assert.equal(lesson('CURW.length'),0);
      assert.equal(lesson('lesStatic(lesS("q1"),0)[0].ru'),'Диваны в гостиной.');
    });
  });
});
console.log('Household items, special plurals and table visibility OK');
start({},'g21',read=>{
  assert.ok(read("COURSE.set('w22')"));
  start(JSON.parse(read('JSON.stringify(ST)')),'w22',home=>{
    assert.equal(home('CURW.map(a=>a.length).join()'),'5,5,5,5');
    assert.match(home('wIntroHTML(STG.s0)'),/φαγητό/);
    const plural="D.tables.find(t=>t.n===4).parts.some(p=>p.after===23)";
    assert.equal(home(plural),false);
    assert.ok(home("COURSE.set('g23')"));
    start(JSON.parse(home('JSON.stringify(ST)')),'g23',lesson=>{
      assert.equal(lesson('TREADY && CURG.n'),23);
      assert.equal(lesson(plural),true);
      assert.equal(lesson('CURW.length'),0);
      assert.equal(lesson('lesStatic(lesS("q1"),0)[0].ru'),'Я жду друзей (мужчин).');
    });
  });
});
console.log('Food, plural accusative and table visibility OK');

start({},'g23',read=>{
  assert.ok(read("COURSE.set('w24')"));
  start(JSON.parse(read('JSON.stringify(ST)')),'w24',home=>{
    assert.equal(home('CURW.map(a=>a.length).join()'),'5,5,5,5');
    assert.match(home('wIntroHTML(STG.s0)'),/καφές/);
    const plural="D.tables.find(t=>t.n===6).parts.some(p=>p.after===25)";
    assert.equal(home(plural),false);
    assert.ok(home("COURSE.set('g25')"));
    start(JSON.parse(home('JSON.stringify(ST)')),'g25',lesson=>{
      assert.equal(lesson('TREADY && CURG.n'),25);
      assert.equal(lesson(plural),true);
      assert.equal(lesson('CURW.length'),0);
      assert.equal(lesson('lesStatic(lesS("q1"),0)[0].ru'),'Ты меня видишь?');
    });
  });
});
console.log('Cafe, object pronouns and table visibility OK');
