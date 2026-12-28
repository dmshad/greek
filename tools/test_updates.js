// Test the update banner and service worker from the built package.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const version=JSON.parse(fs.readFileSync('version.json')).v;
const script=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));
const flush=()=>new Promise(resolve=>setImmediate(resolve));

async function testBanner(){
 const events={},nodes={};
 function node(id){
  return nodes[id]??={style:{},addEventListener:(type,fn)=>events[id+type]=fn};
 }
 const window=Object.assign(node('window'),{APPV:'2026-12-27.2'});
 const document=Object.assign(node('document'),{getElementById:node,visibilityState:'visible'});
 let v=window.APPV,offline=false,replaced,tick,calls=0;
 const location={pathname:'/greek/',search:'',replace:url=>replaced=url};
 const fetch=async url=>{
  calls++;
  if(offline)throw Error();
  return {ok:true,json:async()=>({v}),text:async()=>html};
 };
 vm.runInNewContext(script,{window,document,location,fetch,AbortController,AbortSignal,setTimeout,clearTimeout,
  navigator:{serviceWorker:{register:async()=>{throw Error()},getRegistration:async()=>null}},
  setInterval:fn=>tick=fn});
 await flush();
 assert.equal(nodes.updbar.hidden,true);
 v=version;
 document.visibilityState='hidden';tick();await flush();
 assert.equal(calls,1);
 document.visibilityState='visible';tick();await flush();
 assert.equal(nodes.updbar.hidden,false);
 assert.ok(nodes.updlabel.textContent.includes(version));
 events.updxclick();events.windowfocus();await flush();
 assert.equal(nodes.updbar.hidden,true);
 const manual=async()=>{events.documentclick({target:{id:'checkUpdate'}});await flush();};
 offline=true;await manual();
 assert.match(nodes.updateStatus.textContent,/Не удалось/);
 offline=false;await manual();
 assert.equal(nodes.updbar.hidden,false);
 offline=true;await events.updbtnclick();
 assert.equal(replaced,undefined);
 assert.equal(nodes.updbtn.disabled,false);
 offline=false;await events.updbtnclick();
 assert.match(replaced,/^\/greek\/\?u=/);
 window.APPV=version;await manual();
 assert.match(nodes.updateStatus.textContent,/последняя/);
 window.APPV='2026-12-27.9';v='2026-12-27.10';events.windowonline();await flush();
 assert.ok(nodes.updlabel.textContent.includes(v));
}
async function testCache(){
 const events={},cache=new Map();
 cache.addAll=async()=>{};
 cache.put=async(k,r)=>cache.set(k,await r.text());
 let body='old';
 const self={addEventListener:(type,fn)=>events[type]=fn};
 vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{self,URL,Request,location:{origin:'https://dmshad.github.io'},
  caches:{open:async()=>cache},fetch:async()=>new Response(body)});
 // Resolve the package's relative asset URLs as a browser would.
 function Request(path){this.path=path;}
 const install=()=>new Promise(resolve=>events.install({waitUntil:resolve}));
 await assert.rejects(install(),/Version mismatch/);
 assert.equal(cache.size,0);
 body=html;await install();
 assert.equal(cache.get('./'),html);
 assert.equal(cache.get('./index.html'),html);
 for(const path of ['version.json?t=123','?u=123']){
  events.fetch({request:{method:'GET',url:'https://dmshad.github.io/greek/'+path},respondWith:()=>assert.fail('stale cache')});
 }
}
Promise.all([testBanner(),testCache()]).then(()=>console.log('Update checks, retry and versioned cache OK'));
