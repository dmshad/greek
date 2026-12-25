// Run the packaged app in script order with local progress and no cloud connection.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('index.html','utf8');
const data = html.match(/id="data">([\s\S]*?)<\/script>/)[1];
const app = html.match(/<script>\s*\n([\s\S]*?)<\/script>/)[1];
const noop = ()=>{};
function start(progress, position='w6', inspect) {
  const values = new Map([
    ['el:app','train'], ['el:coursePos_trainer',JSON.stringify({cur:position,ts:Date.now()})],
    ['el:trainer',JSON.stringify(progress)]
  ]);
  const localStorage = {getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
  const nodes = new Map();
  function node(id) {
    if(!nodes.has(id)) nodes.set(id,{
      textContent:id==='data'?data:'', innerHTML:'', style:{setProperty:noop},
      classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,
      querySelector:node,querySelectorAll:()=>[],scrollIntoView:noop,removeAttribute:noop,focus:noop,blur:noop
    });
    return nodes.get(id);
  }
  const document = Object.assign(node('document'),{getElementById:id=>id==='tcard' && !node('list').innerHTML.includes('tcard') ? null : node(id),body:node('body'),documentElement:node('html')});
  const context = vm.createContext({document,addEventListener:noop,window:{},localStorage,scrollTo:noop,setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop});
  vm.runInContext(app,context);
  assert.doesNotMatch(node('list').innerHTML,/Загрузка/);
  if(inspect)return inspect(expr=>vm.runInContext(expr,context));
  assert.equal(vm.runInContext('TREADY && COURSE.cur',context),'w6');
  return vm.runInContext('SS()',context);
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
    assert.equal(read('TREADY && COURSE.cur'),'w15');
    assert.equal(read('CURG'),null);
    assert.equal(read('CURW.map(a=>a.length).join()'),'5,5,5,5');
    assert.equal(read('D.tables.some(t=>t.n===11)'),true);
    assert.equal(read('COURSE.steps[COURSE.idx+1].id'),'g16');
    assert.equal(read('D.grammar.some(g=>g.n===16)'),false);
    assert.match(read('wIntroHTML(STG.s0)'),/ένας.*ή.*έχω.*μηδέν/);
    if(position==='g15'){
      assert.equal(read('ST.les.g'),'g16');
      assert.equal(read('ST.les.by.q1.ans[0][0]'),'μηδέν');
      assert.equal(read('ST.les.by.q1.bl[0][0].t'),'g16');
    }
    assert.ok(read("COURSE.set('g16')"));
    start(JSON.parse(read('JSON.stringify(ST)')),'g16',next=>{
      assert.equal(next('TREADY && CURG.n'),16);
      assert.equal(next('CURW.length'),0);
      assert.equal(next('REG.filter(w=>w.block>=25).length'),20);
      if(position==='g15')assert.equal(next('LES().by.q1.ans[0][0]'),'μηδέν');
    });
  });
}
console.log('Vocabulary 15, grammar 16 and legacy position OK');
