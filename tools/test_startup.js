// Run the packaged app in script order with local progress and no cloud connection.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('index.html','utf8');
const data = html.match(/id="data">([\s\S]*?)<\/script>/)[1];
const app = html.match(/<script>\s*\n([\s\S]*?)<\/script>/)[1];
const noop = ()=>{};
function start(progress) {
  const values = new Map([
    ['el:app','train'], ['el:coursePos_trainer',JSON.stringify({cur:'w6',ts:Date.now()})],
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
  assert.equal(vm.runInContext('TREADY && COURSE.cur',context),'w6');
  return vm.runInContext('SS()',context);
}
const session = {stage:'s0',dir:'rk',seen:1,bn:1,pos:0,q:[{id:'a1-055'}],ph:'q',res:{},cur:{st:'shown',r:'bad',v:'ошибка'}};
const saved = {sess:{theme:'9,10,11,12',cur:'s0',by:{s0:session}}};
assert.equal(start(saved).cur.v,'ошибка');
assert.equal(start({rs:{rk:session}}).stage,'s0');
assert.equal(start({}).stage,'s0');
console.log('Topic 6 startup with saved answers and fresh progress OK');
