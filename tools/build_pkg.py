# Сборка офлайн-пакета (PWA) из артефакта. Запуск: python3 build_pkg.py <index.html> <версия> [язык=ko]
import sys,os,shutil,json,zipfile
from PIL import Image,ImageDraw,ImageFont
src,ver=sys.argv[1],sys.argv[2]
LANG=sys.argv[3] if len(sys.argv)>3 else 'ko'
# Настройки приложений по языкам (адрес — dmshad.github.io/<repo>; кэш и хранилище — с префиксом языка)
PKG={'ko':{'name':'Корейский','glyph':'한','font':('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',1),'color':'#3a4fa0','title':'Корейский — справочник','zip':'korean_app'},
     'el':{'name':'Греческий','glyph':'Ελ','font':('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',0),'color':'#1f5f9e','title':'Греческий — справочник','zip':'greek_app'}}
C=PKG[LANG]; CP=LANG+'-'
out='/home/claude/pkg/app';shutil.rmtree(out,ignore_errors=True);os.makedirs(out)
# --- иконки
def icon(n,path,pad=0):
    im=Image.new('RGB',(n,n),C['color']);d=ImageDraw.Draw(im)
    f=ImageFont.truetype(C['font'][0],int(n*0.58),index=C['font'][1])
    t=C['glyph'];b=d.textbbox((0,0),t,font=f);w,h=b[2]-b[0],b[3]-b[1]
    d.text(((n-w)/2-b[0],(n-h)/2-b[1]),t,font=f,fill='white');im.save(path)
icon(180,out+'/apple-touch-icon.png');icon(192,out+'/icon-192.png');icon(512,out+'/icon-512.png')
# --- манифест
json.dump({"name":C["name"],"short_name":C["name"],"lang":"ru","start_url":"./","scope":"./","display":"standalone",
 "background_color":"#121417","theme_color":C["color"],
 "icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"},
          {"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},
 open(out+'/manifest.webmanifest','w',encoding='utf-8'),ensure_ascii=False,indent=1)
# --- service worker: всё приложение в кэше, обновление только по кнопке
open(out+'/sw.js','w',encoding='utf-8').write("""const VERSION='%s';
const CACHE='%s'+VERSION;
const FILES=['./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil((async()=>{
 const page=await fetch('./index.html?v='+VERSION,{cache:'no-store'});
 if(!page.ok||!(await page.clone().text()).includes('window.APPV='+JSON.stringify(VERSION)))throw Error('Version mismatch');
 const cache=await caches.open(CACHE);
 await cache.addAll(FILES.map(u=>new Request(u,{cache:'reload'})));
 await cache.put('./',page.clone());
 await cache.put('./index.html',page);
})());});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('%s')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('message',e=>{if(e.data==='skip')e.waitUntil(self.skipWaiting());});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin||new URL(r.url).pathname.endsWith('version.json'))return;
 if(new URL(r.url).searchParams.has('u'))return;
 e.respondWith(caches.open(CACHE).then(c=>c.match(r,{ignoreSearch:true}).then(h=>h||fetch(r).catch(()=>r.mode==='navigate'?c.match('./index.html'):undefined))));});
"""%(ver,CP,CP))
json.dump({'v':ver},open(out+'/version.json','w'))
# --- index.html: мета, регистрация SW, баннер обновления, версия
s=open(src,encoding='utf-8').read()
head='''<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="%s">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="theme-color" content="%s">
<script>window.APPV=%s;</script>
'''%(C['name'],C['color'],json.dumps(ver))
a='<title>%s</title>'%C['title'];assert s.count(a)==1
s=s.replace(a,'<title>%s</title>\n'%C['name']+head)
tail='''<div id="updbar" hidden style="position:fixed;left:0;right:0;bottom:0;z-index:2147483000;background:'''+C['color']+''';color:#fff;font-size:18px;padding:12px 16px calc(12px + env(safe-area-inset-bottom,0px));display:flex;gap:10px;align-items:center;justify-content:space-between;pointer-events:auto">
<span id="updlabel" style="flex:1">Доступна новая версия</span><button id="updbtn" style="border:0;border-radius:10px;padding:10px 16px;font:inherit;font-size:18px;font-weight:600;background:#fff;color:'''+C['color']+'''">Обновить</button><button id="updx" aria-label="Закрыть" style="border:0;background:none;color:#fff;font-size:26px;line-height:1;padding:4px 6px">×</button></div>
<script>
(function(){const bar=document.getElementById('updbar'),SW=navigator.serviceWorker;
 const hide=()=>{bar.hidden=true;bar.style.display='none';};const show=()=>{bar.hidden=false;bar.style.display='flex';};hide();
 let pending,available,dismissed;
 const status=text=>{const el=document.getElementById('updateStatus');if(el)el.textContent=text;};
 async function latest(){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
  try{
   const r=await fetch('version.json?t='+Date.now(),{cache:'no-store',signal:controller.signal});
   if(!r.ok)throw Error();
   const {v}=await r.json();
   if(typeof v!=='string'||!v)throw Error();
   return v;
  }finally{clearTimeout(timer);}
 }
 async function check(manual=false){
  if(manual)status('Проверяю…');
  try{
   const v=await (pending||=latest().finally(()=>{pending=null;}));
   if(v.localeCompare(window.APPV,'en',{numeric:true})>0){
    available=v;
    const label='Доступна версия '+v;
    document.getElementById('updlabel').textContent=label;
    status(label);
    if(manual||v!==dismissed)show();
   }else if(manual)status('Установлена последняя версия.');
  }catch(e){if(manual)status('Не удалось проверить обновления. Проверь подключение к интернету и попробуй ещё раз.');}
 }
 document.addEventListener('click',e=>{if(e.target.id==='checkUpdate')check(true);});
 // Не удаляем рабочую копию до загрузки обновления.
 const go=async()=>{
  const btn=document.getElementById('updbtn');
  btn.disabled=true;btn.textContent='Загрузка…';
  try{
   const url=location.pathname+'?u='+Date.now();
   const page=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout?.(15000)});
   if(!page.ok||!(await page.text()).includes('window.APPV='+JSON.stringify(available)))throw Error();
   if(SW){
    const reg=await SW.getRegistration().catch(()=>null);
    if(reg){
     await reg.update().catch(()=>{});
     const worker=reg.waiting||reg.installing;
     if(worker){
      const activate=()=>{if(worker.state==='installed')worker.postMessage('skip');};
      worker.addEventListener('statechange',activate);
      activate();
     }
    }
   }
   location.replace(url);
  }catch(e){
   document.getElementById('updlabel').textContent='Не удалось загрузить обновление';
   btn.disabled=false;btn.textContent='Повторить';
  }
 };
 document.getElementById('updbtn').addEventListener('click',go);
 document.getElementById('updx').addEventListener('click',()=>{dismissed=available;hide();});
 // Проверка версии не зависит от успешной регистрации сервис-воркера.
 if(SW)SW.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
 const refresh=()=>{if(document.visibilityState==='visible')check();};
 document.addEventListener('visibilitychange',refresh);
 window.addEventListener('pageshow',refresh);
 window.addEventListener('online',refresh);
 window.addEventListener('focus',refresh);
 setInterval(refresh,60000);
 check();
 if(location.search.includes('u='))history.replaceState(null,'',location.pathname);})();
</script>
'''
a='</body>';assert s.count(a)==1
s=s.replace(a,tail+'</body>')
open(out+'/index.html','w',encoding='utf-8').write(s)
z='/mnt/user-data/outputs/%s_%s.zip'%(C['zip'],ver)
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as zf:
    for f in sorted(os.listdir(out)):zf.write(os.path.join(out,f),f)
print(z,os.path.getsize(z),sorted(os.listdir(out)))
