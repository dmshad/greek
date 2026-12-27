# Греческая сборка ядра: общее ядро из dmshad/korean + языковые правки.
# Запуск (из корня dmshad/greek): python3 tools/patch_core.py <путь к клону dmshad/korean>
# Пишет src/core/app.js и src/shell.html. Каждая правка проверяется по числу вхождений:
# если ядро в korean изменилось и правка не легла — скрипт падает, правку нужно обновить.
import sys
K=sys.argv[1] if len(sys.argv)>1 else '../korean'
def patch(src,rules,name):
    for old,new,n in rules:
        c=src.count(old)
        if n is None: n=c if c>0 else -1   # «все вхождения», но хотя бы одно
        assert c==n,f'{name}: «{old[:60]}» — найдено {c}, ожидалось {n}'
        src=src.replace(old,new)
    return src
APP=[
 (" if(!LBY[ST.les.stage])", """ // При замене содержания сохраняем прежние ответы отдельно от нового урока.
 const L=ST.les;
 if(CURG.revision&&L.revision!==CURG.revision){
  if(Object.keys(L.by).length)L.previous={by:L.by,stage:L.stage,qa:L.qa,revision:L.revision};
  Object.assign(L,{revision:CURG.revision,by:{},qa:{},stage:PARTS[0].id,view:'th',started:false});
 }
 if(L.stage==='allkr'&&!LBY.allkr&&LBY.mixrk){L.stage='mixrk';L.view='ex';}
 if(!LBY[ST.les.stage])""", 1),
 # Новая тема 14. Старый g15 до разделения чисел открывал весь урок чисел.
 ("const COURSE=(()=>{", """const previousTopic=id=>({g14:'g15',w15:'w16',g15:'w16',g16:'g17'})[id]||id;
function updatePosition(pos){
 if(pos&&pos.cur&&!pos.layout){pos.cur=previousTopic(pos.cur);pos.layout=2;}
}
const COURSE=(()=>{""",1),
 (" const mts=(D.meta", " updatePosition(user);\n const mts=(D.meta",1),
 ("const v={cur:id,ts:Date.now()}", "const v={cur:id,ts:Date.now(),layout:2}",1),
 ("view=LSX.getItem(vKey())||null;", """view=LSX.getItem(vKey())||null;
   if(view)view=view.startsWith('2:')?view.slice(2):previousTopic(view);""",1),
 ("LSX.setItem(vKey(),id)","LSX.setItem(vKey(),'2:'+id)",1),
 (" let fix=false;for(const x of", """ updatePosition(ST.course);
 if(!ST.layout){
  const grammar=id=>id==='g15'?'g17':previousTopic(id);
  const move=x=>{if(x&&x.t)x.t=grammar(x.t);};
  function moveSession(s){
   if(!s)return;
   for(const p of s.plan||[])for(const x of p.sl||[])move(x);
   for(const block of Object.values(s.bl||{}))for(const x of block||[])move(x);
   for(const block of Object.values(s.res||{}))for(const r of block||[])if(r)move(r.x);
  }
  for(const l of [ST.les,...Object.values(ST.lesArc||{})])if(l){
   l.g=grammar(l.g);
   for(const s of Object.values(l.by||{}))moveSession(s);
  }
  if(ST.lesArc)ST.lesArc=Object.fromEntries(Object.values(ST.lesArc).map(l=>[l.g,l]));
  for(const s of [ST.gr,...Object.values(ST.grs||{})])moveSession(s);
  for(const x of ST.disp||[])move(x);
  if(ST.grau&&Array.isArray(ST.grau.sel))ST.grau.sel=ST.grau.sel.map(n=>+grammar('g'+n).slice(1));
  ST.layout=2;
 }
 let fix=false;for(const x of""",1),
 ("  if(b.some(x=>x&&x.bid))continue;", """  if(b.some(x=>x&&x.bid))continue;
  if(s.kind==='les'&&ST.les&&ST.les.g!==D.meta.currentGrammar)continue;""",1),
 ('\ninitST();\n', '\n', 1),
 ("setApp(['gram','train','rev','dlg','wk'].includes(A0)?A0:'dict');", "setApp('train');\n// Без облака initST сразу проверяет сохранённые ответы через otherSys и kn.\ninitST();", 1),
 # сравнение слов: через LANG.fold (ударение строго, ς=σ, регистр, латиница)
 ("const kn=s=>String(s||'').normalize('NFC').replace(/[\\s.,!?~'’()]/g,'');",
  "const kn=s=>(LANG.fold?LANG.fold(String(s||'')):String(s||'').normalize('NFC')).replace(/[\\s.,!?~'’();·]/g,'');\nconst KNP=s=>{const t=(LANG.fold?LANG.fold(String(s||'')):String(s||'')).replace(/[.,!?~'’();·]/g,'').replace(/\\s+/g,' ').trim();return LANG.pretty?LANG.pretty(t):t;};",1),
 # проверка слова: допустимые варианты (w.alt) и пояснение (ударение, написание)
 ("c.v=v;c.ok=kn(v)===kn(w.ko)?1:0;c.r=c.ok?'ok':'bad';",
  "c.v=v;c.ok=[w.ko,...(w.alt||[])].some(x=>kn(v)===kn(x))?1:0;c.r=c.ok?'ok':'bad';c.note=c.ok?'':(LANG.wnote?LANG.wnote(v,w.ko):'');",1),
 # разбор ошибки: у корейского — по слогам и чамо, у остальных — подсветка букв
 ("(!c.ok&&!c.dk?diffHTML(kn(c.v),kn(w.ko)):'')",
  "(!c.ok&&!c.dk?(LANG.code==='ko'?diffHTML(kn(c.v),kn(w.ko)):`<div class=\"gv bad\">${markDiff(KNP(w.ko),KNP(c.v),'gdx')}</div><div class=\"gfix\">${markDiff(KNP(c.v),KNP(w.ko))}</div>`)+(c.note?`<div class=\"gnote\">${esc(c.note)}</div>`:''):'')",1),
 # повторение слов, когда пройденных слов ещё нет
 (" if(S.app==='rev'){if(!ST.rs){"," if(S.app==='rev'){if(!REG.length)return false;if(!ST.rs){",1),
 ("(S.app==='wk'?'Список «плохо помню» пуст.':'Текущей словарной темы нет.",
  "(S.app==='wk'?'Список «плохо помню» пуст.':S.app==='rev'?'Повторять пока нечего: пройденных слов ещё нет.':'Текущей словарной темы нет.",1),
 # поиск в словаре: без ударений
 ("return norm(w.ko).includes(S.q)||norm(w.ru).includes(S.q)||norm(w.tr).includes(S.q);}",
  "const nb=s=>(LANG.bare?LANG.bare(norm(s)):norm(s)).replace(/э/g,'е'),q=nb(S.q);return nb(w.ko).includes(q)||nb(w.ru).includes(q)||nb(w.tr).includes(q);}",1),
 # алфавит: сортировка и указатель
 ("[...L].sort((a,b)=>a.ko.localeCompare(b.ko,'ko'))","[...L].sort((a,b)=>(LANG.skey?LANG.skey(a.ko):a.ko).localeCompare(LANG.skey?LANG.skey(b.ko):b.ko,LANG.code))",1),
 ("function ini(s){","function ini(s){if(LANG.ini)return LANG.ini(s);",1),
 # подписи
 ("['adj','형용사']","['adj','Прилагательные']",1),
 ("КОР","ГРЕ",20),
 ("'переведи на корейский':'переведи на русский'",
  "((GBY[it[0].t]||{}).task_rk||'переведи на греческий'):((GBY[it[0].t]||{}).task_kr||'переведи на русский')",1),
 ("на корейский","на греческий",None),
 ("с корейского","с греческого",None),
 ("запиши хангылем","запиши по-гречески",2),
 ("lang=\"ko\"","lang=\"${LANG.code}\"",2),
 ("lang=\"${rk?'ko':'ru'}\"","lang=\"${rk?LANG.code:'ru'}\"",1),
 ("lang=\"${ko?'ko':'en'}\"","lang=\"${ko?LANG.code:'en'}\"",1),
 ("'Поиск: 어머니, мать, омони'","'Поиск: μητέρα, мать, митэра'",1),
 ("'은/는, 이에요, связка…'","'είμαι, артикль, ударение…'",1),
 # прогресс: свой формат файла
 ("app:'ko-trainer'","app:LANG.code+'-trainer'",1),
 ("d.app!=='ko-trainer'","d.app!==LANG.code+'-trainer'",1),
 ("'korean_progress_'","'greek_progress_'",1),
 # тема без этапа ГРЕ→РУС (g.nokr: темы чтения) — ни в уроке, ни в повторении в этом направлении
 ("→ вся тема → смешанные РУС→ГРЕ → ГРЕ→РУС → итог.</p>",
  "→ ${LSTG.filter(s=>s.kind==='all'||s.kind==='mix').map(s=>s.label).join(' → ')} → итог.</p>",1),
 ("function planSeries(sel){const T=GTOP.filter(g=>gMod(g).length&&",
  "function planSeries(sel){const T=GTOP.filter(g=>gMod(g).length&&!(g.nokr&&ST.grd==='kr')&&",1),
 ("if(!s)return `<div class=\"tmeta\">Грамматика тем 1–",
  "if(s&&!s.plan.length)return '<p class=\"gp\">Для этого направления пока нет пройденных тем. Переключи направление кнопкой выше.</p>';if(!s)return `<div class=\"tmeta\">Грамматика тем 1–",1),
 # «Диалог» — только когда в контенте есть готовые диалоги
 ("let A0='dict';try{A0=LSX.getItem('app')||'dict';}catch(e){}",
  "const HASD=!!(D.dlg&&D.dlg.length);{const b=$('mm').querySelector('[data-m=\"dlg\"]');if(b&&!HASD)b.hidden=true;}",1),
 ("try{LSX.setItem('app',a);}catch(e){}","",1),
 # «Числа» и «Формы» — пока только у языков с движком X
 ("function tabHi(){if(S.app!=='rev'&&(S.ttab==='n'||S.ttab==='c'))S.ttab='w';",
  "function tabHi(){if((S.app!=='rev'||LANG.noX)&&(S.ttab==='n'||S.ttab==='c'))S.ttab='w';if(LANG.noX&&(S.rtab==='n'||S.rtab==='c'))S.rtab='w';",1),
 ("x.hidden=S.app!=='rev'&&(x.dataset.v==='n'||x.dataset.v==='c')","x.hidden=(S.app!=='rev'||LANG.noX)&&(x.dataset.v==='n'||x.dataset.v==='c')",1),
 # При повторном открытии темы исключаем слова из более поздних шагов.
 ("const STAGES=", """const lessonNumber=COURSE.idxOf(COURSE.view||COURSE.cur)+1;
const mixWords=COURSE.steps.slice(0,lessonNumber-1).filter(t=>t.k==='w')
 .map(t=>REG.filter(w=>t.b.includes(w.block)).map(w=>w.id)).filter(a=>a.length);
const STAGES=""",1),
 ("...(CURB.length?[{id:'all',label:'Вся тема',kind:'all',dir:'rk'},{id:'mixrk',label:'Смешанные РУС→ГРЕ',kind:'mix',dir:'rk'},{id:'mixkr',label:'Смешанные ГРЕ→РУС',kind:'mix',dir:'kr'}]:[])",
  "...(CURB.length?[{id:'all',label:lessonNumber>=14?'Вся тема':'Вся тема РУС→ГРЕ',kind:'all',dir:'rk'},...(lessonNumber>=14?[]:[{id:'allkr',label:'Вся тема ГРЕ→РУС',kind:'all',dir:'kr'}]),...(mixWords.length?[{id:'mixrk',label:'Смешанные РУС→ГРЕ',kind:'mix',dir:'rk'},{id:'mixkr',label:'Смешанные ГРЕ→РУС',kind:'mix',dir:'kr'}]:[])]:[])",1),
 # «Вся тема» выдаётся по одному блоку с сохранением истории между сериями.
 (" if(kind==='all')return chunk(shuf([...CURS,...dobor(4)]),8);","",1),
 (" if(!STAGES.some(x=>x.id===ST.sess.cur))ST.sess.cur=STAGES[0].id;", """ // В старых сохранениях «Вся тема» включала четыре слова из предыдущих тем.
 for(const id of ['all','allkr']){
  const a=ST.sess.by[id];
  if(!a?.blocks?.[a.bi]||a.whole)continue;
  a.blocks=a.blocks.map(b=>b.filter(w=>CURS.has(w)));
  const current=a.q[a.pos];
  a.pos=a.q.slice(0,a.pos).filter(x=>CURS.has(x.id)).length;
  a.q=a.q.filter(x=>CURS.has(x.id));
  if(a.pos>=a.q.length)a.ph='sum';
  else if(current&&!CURS.has(current.id))a.cur={st:'ask',r:null,v:''};
  const b=a.blocks[a.bi],past=a.blocks.slice(0,a.bi+1).flat();
  a.whole=BANK.history(past,b,CURS).current;
  a.blocks.length=a.bi+1;
  if(a.ph!=='sum'&&b.length<10){
   if(a.rep){a.q=a.q.filter(x=>!x.rep);a.pos=b.length;a.rep=0;a.cur={st:'ask',r:null,v:''};}
   const extra=BANK.draw([[...CURS]],a.whole,10-b.length,b);
   b.push(...extra);a.q.push(...extra.map(id=>({id})));
  }
  if(a.bi>=1){a.blocks=[a.blocks[a.bi-1],b];a.bi=1;}
  if(a.cov)a.cov=CURS.size;
 }
 // Старые серии были выданы авансом. Сохраняем показанные блоки и ответы.
 for(const id of ['mixrk','mixkr']){
  const a=ST.sess.by[id];if(!a||!STG[id]||a.mix||!a.blocks?.[a.bi])continue;
  const b=a.blocks[a.bi],past=a.blocks.slice(0,a.bi+1).flat();
  a.mix=BANK.history(past,b,CURS,new Set(mixWords.flat()));
  if(b.length===5&&a.ph!=='sum'){
   const extra=BANK.mixedIds([...CURS],mixWords,a.mix,b.filter(x=>CURS.has(x)),b.filter(x=>!CURS.has(x)));
   b.push(...extra);
   if(a.rep){a.q=a.q.filter(x=>!x.rep);a.pos=5;a.rep=0;a.cur={st:'ask',r:null,v:''};}
   a.q.push(...extra.map(id=>({id})));
  }
  a.blocks.length=a.bi+1;
 }
 if(ST.sess.cur==='allkr'&&!STG.allkr&&STG.mixrk)ST.sess.cur='mixrk';
 if(!STAGES.some(x=>x.id===ST.sess.cur))ST.sess.cur=STAGES[0].id;""",1),
 ("Охват: ${s.cov} из ${W.length} слов.", "Охват: ${s.cov} из ${st.kind==='all'?CURS.size:W.length} слов.",1),
 (",rw=REG.filter(WK);",";",1),
 (r"""Плохо помню — остальной словарь (${rw.length}):
${rw.map(f).join('\n')||'—'}""","",1),
 # В каждом смешанном блоке пять текущих и пять прошлых заданий.
 ("function renderT(){tabHi();","function renderT(){tabHi();$('tdir').disabled=false;",1),
 ("$('tdir').textContent=s.dir==='rk'?", "$('tdir').disabled=st.kind==='all'&&!STG.allkr;$('tdir').textContent=s.dir==='rk'?",1),
 ("const s=SS(),n=sessFor(s.stage,", "const s=SS();if(STG[s.stage].kind==='all')return STG.allkr?goStage(s.stage==='all'?'allkr':'all'):undefined;if(STG[s.stage].kind==='mix')return goStage(s.stage==='mixrk'?'mixkr':'mixrk');const n=sessFor(s.stage,",1),
 ("if(s.pos>=s.q.length&&!s.rep){s.rep=1;s.q.push(...s.q.filter(x=>!x.rep&&s.res[x.id]",
  "if(s.pos>=s.q.length&&!s.rep&&!['all','mix'].includes(STG[s.stage].kind)){s.rep=1;s.q.push(...s.q.filter(x=>!x.rep&&s.res[x.id]",1),
 ("if(s.pos>=s.q.length&&!s.rep){s.rep=1;s.q.push(...s.q.filter(x=>!x.rep&&s.res[x.i]",
  "if(s.pos>=s.q.length&&!s.rep&&!['all','mix'].includes(s.kind)){s.rep=1;s.q.push(...s.q.filter(x=>!x.rep&&s.res[x.i]",1),
 (" else{if(!s.blocks||s.bi>=s.blocks.length-1){s.blocks=buildSeries(st.kind);",
  """ else if(st.kind==='mix'||st.kind==='all'){
  if(!s.blocks||s.bi>=(st.kind==='all'?1:5)){s.blocks=[];s.bi=-1;s.cov=null;}
  ids=st.kind==='all'?BANK.draw([[...CURS]],s.whole||={},10):BANK.mixedIds([...CURS],mixWords,s.mix||={});
  s.blocks.push(ids);s.bi++;
 }
 else{if(!s.blocks||s.bi>=s.blocks.length-1){s.blocks=buildSeries(st.kind);""",1),
 ("st.kind!=='sec'&&s.bi===s.blocks.length-1","st.kind!=='sec'&&s.bi===(st.kind==='mix'?5:st.kind==='all'?1:s.blocks.length-1)",2),
 (" const A=ST.au,bad=id=>((A.st[BY[id].ko]||[0,0])[1]||0)>0,other=A.done.filter(d=>d!==t.id).map(auTh).filter(Boolean).flatMap(x=>x.ws).filter(id=>BY[id]);",
  " const prior=ST.au.done.filter(d=>d!==t.id).map(auTh).filter(Boolean).map(x=>x.ws);",1),
 (""" const own=[...t.ws.filter(bad),...shuf(t.ws.filter(id=>!bad(id)))],oth=[...shuf(other.filter(bad)),...shuf(other.filter(id=>!bad(id)))].slice(0,own.length);
 const ob=chunk(shuf(own),5),xb=chunk(oth,5);return ob.map((b,i)=>shuf([...b,...(xb[i]||[])]));}""",
  " return Array.from({length:Math.ceil(t.ws.length/5)},()=>BANK.mixedIds(t.ws,prior,state));}",1),
 ("if(st.kind==='all')return chunk(shuf(t.ws),10);","if(st.kind==='all')return Array.from({length:Math.ceil(t.ws.length/10)},()=>BANK.draw([t.ws],state,10));",1),
 ("function auSeries(t,st){","function auSeries(t,st,state={}){",1),
 ("s.blocks=auSeries(t,st);","s.blocks=auSeries(t,st,s.mix||={});",1),
 ("const PARTS=CURG&&CURG.parts?CURG.parts:[];", """const PARTS=CURG&&CURG.parts?CURG.parts:[];
const mixTopics=dir=>GTOP.filter(g=>CURG&&g.n<CURG.n&&(CURG.n<6||g.n>(CURG.n>=15?5:3))&&
 !(dir==='kr'&&g.nokr)&&BANK.has(g.id));""",1),
 (""" {id:'mixrk',kind:'mix',label:'Смешанные РУС→ГРЕ',size:10,dir:'rk',extra:2},
 {id:'mixkr',kind:'mix',label:'Смешанные ГРЕ→РУС',size:10,dir:'kr',extra:2},""", """ ...(CURG&&(CURG.nokr||CURG.n>=14)?[]:[{id:'allkr',kind:'all',label:'Вся тема ГРЕ→РУС',size:10,dir:'kr',extra:1}]),
 ...(mixTopics('rk').length?[{id:'mixrk',kind:'mix',label:'Смешанные РУС→ГРЕ',size:10,dir:'rk',extra:2}]:[]),
 ...(CURG&&!CURG.nokr&&mixTopics('kr').length?[{id:'mixkr',kind:'mix',label:'Смешанные ГРЕ→РУС',size:10,dir:'kr',extra:2}]:[]),""",1),
 (" return L.by[id]||(L.by[id]=", """ const saved=L.by[id];
 if(saved&&((st.kind==='all'&&!saved.whole)||(st.kind==='mix'&&!saved.mix))){
  const b=saved.bl[saved.bi]||[],past=new Set(saved.used||[]);
  for(const [i,block] of Object.entries(saved.bl)){
   if(+i<=saved.bi)continue;
   for(const x of block)past.delete(x.bid);
   delete saved.bl[i];delete saved.ans[i];
  }
  if(st.kind==='all'){
   saved.whole={used:[...past],last:b.map(x=>x.bid)};
   if(b.length&&!saved.res[saved.bi]&&b.length<10)b.push(...BANK.whole(CURG.id,saved.whole,b));
   return saved;
  }
  saved.mix=BANK.history([...past],b.map(x=>x.bid),new Set(BANK.all(CURG.id).map(x=>x.id)));
  if(b.length===5&&!saved.res[saved.bi])b.push(...BANK.mix(CURG.id,mixTopics(st.dir).map(g=>g.id),saved.mix,b));
 }
 if(saved&&st.kind==='mix'&&CURG.n>=15&&!saved.res[saved.bi]){
  const b=saved.bl[saved.bi],answered=saved.card?.marks.length||0;
  const skip=(x,i)=>i>=answered&&!saved.ans[saved.bi]?.[i]&&['g1','g3','g5'].includes(x.t);
  if(b&&b.some(skip)){
   const extra=BANK.mix(CURG.id,mixTopics(st.dir).map(g=>g.id),saved.mix,b.filter((x,i)=>!skip(x,i)));
   b.forEach((x,i)=>{if(skip(x,i))b[i]=extra.shift();});
  }
 }
 return L.by[id]||(L.by[id]=""",1),
 ("if(i+1<exMax(s)&&!s.bl[i+1]", "if(!['mix','all'].includes(LBY[s.stage]?.kind)&&i+1<exMax(s)&&!s.bl[i+1]",1),
 ("if(st.kind==='end')continue;const s=lesS(st.id);let ns=0;", "if(st.kind!=='part')continue;const s=lesS(st.id);let ns=0;",1),
 ("if(OFF){const key=s.id+'|'+i,r=bankBlock(s,i);","if(OFF||['mix','all'].includes(LBY[s.stage]?.kind)){const key=s.id+'|'+i,r=bankBlock(s,i);",1),
 ("GTOP.filter(g=>g.n<CURG.n&&gMod(g).length)", "mixTopics(st.dir).filter(g=>gMod(g).length)",1),
 ("sl=[...rot(own,i*5,5),...shuf(old).slice(0,5).map", "sl=[...rot(own,i*5,5),...rot(shuf(old),0,5).map",1),
 ("allowed:GTOP.filter(g=>g.n<CURG.n).map","allowed:(st.kind==='mix'?mixTopics(st.dir):GTOP.filter(g=>g.n<CURG.n)).map",1),
 ("Половина фраз — на модели текущей темы, половина — повторение старых тем (по плану).","Чередуй модели текущей и прошлых тем по плану.",1),
 ("r=BANK.whole(CURG.id,u,8)","return BANK.whole(CURG.id,s.whole||={})",1),
 # «Дальше» на последнем этапе словарной темы ведёт в «Итог темы»
 ("$('tnx').disabled=fi<0||fi>=FLOW.length-1;","$('tnx').disabled=fi<0;",1),
 ("$('tnx').onclick=()=>{if(!TREADY)return;const fi=FLOW.indexOf(SS().stage);if(fi>=0&&fi<FLOW.length-1)goStage(FLOW[fi+1]);};",
  "$('tnx').onclick=()=>{if(!TREADY)return;const fi=FLOW.indexOf(SS().stage);if(fi>=0&&fi<FLOW.length-1)goStage(FLOW[fi+1]);else if(fi===FLOW.length-1){wSum();scrollTo(0,0);}};",1),
 # озвучка эталона: у заданий «прочитай» эталон русскими буквами — озвучивается греческое слово (x.say)
 ("traps:Array.isArray(x.traps)?x.traps:[],strict:!!x.strict};}","traps:Array.isArray(x.traps)?x.traps:[],strict:!!x.strict,say:x.say||''};}",1),
 ("<div class=\"gref\"${rk?` data-say=\"${esc(ref)}\"`:''}>Эталон: ","<div class=\"gref\"${rk?` data-say=\"${esc(x.say||ref)}\"`:''}>Эталон: ",1),
 ("<div class=\"gfix\"${rk?` data-say=\"${esc(fx)}\"`:''}>","<div class=\"gfix\"${rk?` data-say=\"${esc(x.say||fx)}\"`:''}>",1),
 (" <div class=\"gref\"${rk?` data-say=\"${esc(ref)}\"`:''}>${rk?'Ближайший эталон: '"," <div class=\"gref\"${rk?` data-say=\"${esc(x.say||ref)}\"`:''}>${rk?'Ближайший эталон: '",1),
 # скрытие будущего: блоки слов есть и у грамматических шагов (слова, которые вводит тема)
 ("const hidB=new Set(after.filter(s=>s.k==='w').flatMap(s=>(s.b||[]).map(String)));","const hidB=new Set(after.flatMap(s=>(s.b||[]).map(String)));",1),
 ("else if(st.kind==='mix')r=BANK.mix(CURG.id,GTOP.filter(g=>g.n<CURG.n).map(g=>g.id),u);}",
  "else if(st.kind==='mix')return BANK.mix(CURG.id,mixTopics(st.dir).map(g=>g.id),s.mix||={});}",1),
 # заголовок блока из заданий разных тем — общий
 ("((GBY[it[0].t]||{}).task_rk||'переведи на греческий'):((GBY[it[0].t]||{}).task_kr||'переведи на русский')",
  "(new Set(it.map(x=>x.t)).size>1?'выполни задания':((GBY[it[0].t]||{}).task_rk||'переведи на греческий')):(new Set(it.map(x=>x.t)).size>1?'переведи на русский':((GBY[it[0].t]||{}).task_kr||'переведи на русский'))",1),
 # «Вопрос по теории» — только с Claude (в автономном режиме не показывается)
 ("h+=gsec('Вопрос по теории',","if(!OFF)h+=gsec('Вопрос по теории',",1),
 # «Слова на слух»: про спрягаемые формы — только у корейского
 ("Глаголы и 형용사 звучат в спрягаемой форме: разделы — настоящее, «Вся тема» — прошедшее, смешанные — любая форма. ",
  "${LANG.code==='ko'?'Глаголы и 형용사 звучат в спрягаемой форме: разделы — настоящее, «Вся тема» — прошедшее, смешанные — любая форма. ':''}",1),
 # памятка: раздел с after виден только когда открыта его тема
 ("for(const x of m.sections)h+=gsec(esc(x.title),txt(x.body)+exL(x.ex));showSheet(h);}",
  "for(const x of m.sections.filter(x=>!x.after||GBY[x.after]))h+=gsec(esc(x.title),txt(x.body)+exL(x.ex));showSheet(h);}",1),
 # подсветка различий: регистр и σ/ς не считаются разницей
 ("L[i][j]=A[i]===B[j]?L[i+1][j+1]+1:","L[i][j]=DEQ(A[i],B[j])?L[i+1][j+1]+1:",1),
 ("while(i<n&&j<m){if(A[i]===B[j]){keep[j]=true;","while(i<n&&j<m){if(DEQ(A[i],B[j])){keep[j]=true;",1),
 ("function markDiff(a,b,cl){","const DEQ=(x,y)=>x===y||x.toLowerCase().replace('ς','σ')===y.toLowerCase().replace('ς','σ');\nfunction markDiff(a,b,cl){",1),
 # ===== Таблицы A1 (D.tables): вкладка «Грамматика → Таблицы», ссылки «таблица N» в теории, печатная версия print.html =====
 # видимость: таблица / часть / строка с after:N — когда курс дошёл до темы N
 ("  if(D.morphs)D.morphs=D.morphs.filter(m=>!hidN.has(m.topic));",
  "  if(D.morphs)D.morphs=D.morphs.filter(m=>!hidN.has(m.topic));\n"
  "  if(D.tables){const vis=n=>{if(!n)return true;const i=S.findIndex(s=>s.id==='g'+n||s.id==='w'+n);return i>=0&&i<=idx;};\n"
  "   D.tables=D.tables.filter(t=>vis(t.after)).map(t=>Object.assign({},t,{parts:t.parts.filter(p=>vis(p.after)).map(p=>Object.assign({},p,{rows:p.rows.filter(r=>Array.isArray(r)||vis(r.after))}))}));}",1),
 ("const MEMO=()=>(D.memos||[]).filter(m=>!m.after||GBY[m.after]);",
  "const MEMO=()=>(D.memos||[]).filter(m=>!m.after||GBY[m.after]);\n"
  "const TBL=()=>D.tables||[];const TBN=n=>TBL().find(t=>t.n===+n);\n"
  "const tbMatch=t=>{const q=S.q.toLowerCase();return JSON.stringify([t.title,t.parts]).toLowerCase().includes(q);};\n"
  "function tbRow(t){return `<div class=\"row\" data-tb=\"${t.n}\"><div class=\"txt gtr\"><span class=\"gn\">${t.n}</span><span class=\"gt\">${esc(t.title)}</span></div></div>`;}\n"
  "function tbPart(p){const rows=p.rows.map(r=>Array.isArray(r)?r:r.c);let h=tbl({cols:p.cols,rows,note:p.note});\n"
  " if(p.cols.every(c=>!c))h=h.replace(/<thead>.*?<\\/thead>/,'');return gsec(esc(p.title||''),h);}\n"
  "const PRINTL='<p class=\"tnote\"><a href=\"print.html\" target=\"_blank\" rel=\"noopener\">Версия для печати — все таблицы A1</a></p>';\n"
  "function openTable(n){const t=TBN(n);if(!t)return;let h=head('Таблица '+t.n,t.title);for(const p of t.parts)h+=tbPart(p);showSheet(h+PRINTL);}",1),
 ("const fmt=s=>esc(s).replace(/\\*\\*(.+?)\\*\\*/g,'<strong>$1</strong>');",
  "const fmt=s=>esc(s).replace(/\\*\\*(.+?)\\*\\*/g,'<strong>$1</strong>').replace(/(таблиц[а-я]*\\s+)(\\d+)/gi,(m,a,n)=>TBN(n)?`${a}<span class=\"tref\" data-tb=\"${n}\">${n}</span>`:m);",1),
 ("  const mm=MEMO().filter(mmMatch);if(mm.length)h+='<h2>Памятки</h2>'+mm.map(memoRow).join('');",
  "  const mm=MEMO().filter(mmMatch);if(mm.length)h+='<h2>Памятки</h2>'+mm.map(memoRow).join('');\n"
  "  const tt=TBL().filter(tbMatch);if(tt.length)h+='<h2>Таблицы</h2>'+tt.map(tbRow).join('');",1),
 (" else if(S.gtab==='memo')h=",
  " else if(S.gtab==='tables')h=TBL().length?'<h2>Таблицы</h2>'+TBL().map(tbRow).join('')+PRINTL:'<div class=\"empty\">Пока пусто.</div>';\n"
  " else if(S.gtab==='memo')h=",1),
 ("$('card').addEventListener('click',e=>{const t=e.target.closest('[data-g],[data-m],[data-say]');if(!t)return;\n if(t.dataset.g)",
  "$('card').addEventListener('click',e=>{const t=e.target.closest('[data-g],[data-m],[data-say],[data-tb]');if(!t)return;\n if(t.dataset.tb)return openTable(t.dataset.tb);if(t.dataset.g)",1),
 ("$('list').addEventListener('click',e=>{const t=e.target.closest('[data-g],[data-m],[data-memo]');if(!t)return;\n if(t.dataset.memo)",
  "$('list').addEventListener('click',e=>{const t=e.target.closest('[data-g],[data-m],[data-memo],[data-tb]');if(!t)return;\n if(t.dataset.tb)return openTable(t.dataset.tb);if(t.dataset.memo)",1),
 # озвучка: голос выбирается явно по языку (iOS иначе берёт системный голос — русский)
 ("function say(t){if(!window.speechSynthesis)return;speechSynthesis.cancel();t=String(t||'').replace(/[()]/g,'');const u=new SpeechSynthesisUtterance(t);u.lang=LANG.tts;u.rate=rate();speechSynthesis.speak(u);}",
  "function ttsVoice(){const vs=speechSynthesis.getVoices()||[],L=LANG.tts.toLowerCase().replace('_','-'),p=L.split('-')[0];const m=vs.filter(v=>String(v.lang||'').toLowerCase().replace('_','-').split('-')[0]===p);return m.find(v=>v.lang.toLowerCase().replace('_','-')===L&&v.localService)||m.find(v=>v.lang.toLowerCase().replace('_','-')===L)||m[0]||null;}\ntry{if(window.speechSynthesis){speechSynthesis.getVoices();speechSynthesis.addEventListener('voiceschanged',()=>speechSynthesis.getVoices());}}catch(e){}\nfunction say(t){if(!window.speechSynthesis)return;speechSynthesis.cancel();t=String(t||'').replace(/[()]/g,'');const v=ttsVoice();if(!v&&(speechSynthesis.getVoices()||[]).length){if(!say.w){say.w=1;alert('На устройстве нет греческого голоса. Установи: Настройки → Универсальный доступ → Устный контент → Голоса → Греческий.');}return;}const u=new SpeechSynthesisUtterance(t);if(v)u.voice=v;u.lang=v?v.lang:LANG.tts;u.rate=rate();speechSynthesis.speak(u);}",1),
 # При переходе между темами сразу показываем её единственный доступный тип урока.
 ("if(g&&g.label)return g.label;","",1),
 ("S.ttab=lsg('ttab','w');","S.ttab=COURSE.steps[COURSE.idxOf(COURSE.view||COURSE.cur)].k;",1),
 ("$('rtabbar').hidden=!T||a==='wk';","$('rtabbar').hidden=a!=='rev';",1),
 ("st.kind==='all'?(CURG.allEx||[]):[]","[]",1),
 ("{id:'all',kind:'all',label:'Вся тема',size:8","{id:'all',kind:'all',label:CURG&&CURG.n>=14?'Вся тема':'Вся тема РУС→ГРЕ',size:10",1),
 ("'Т'+n+' · '+(g?g.title:s.t)","'Тема '+n+' · '+(s.type==='Ч'?'':'Грамматика · ')+(g?g.title:s.t)",1),
 # Подсказки и заголовки
 ('function hintRK(w){return ', 'function hintRK(w){if(w.hintRK)return w.hintRK;return ', 1),
 ("$('tsp').textContent=TLOCAL?'Прогресс сохраняется только на этом устройстве':(wk?", "$('tsp').textContent=!rv?courseHeading():TLOCAL?'Прогресс сохраняется только на этом устройстве':(wk?",1),
 ("rv?'Весь словарь, кроме текущей темы':'Текущая тема: блоки '+CURB.join(', ')", "'Весь словарь, кроме текущей темы'",1),
 ("'Грамматика: '+GL(CURG).toLowerCase()+' · '+CURG.title","courseHeading()",1),
 ("function updT(focus)", """function courseHeading(){
 const step=COURSE.steps[COURSE.idxOf(COURSE.view||COURSE.cur)];
 return COURSE.title(step);
}
function updT(focus)""",1),
 ("function blockHTML(s,title,foot)", """// До последней оценки блок остаётся незавершённым.
function translateCard(s,action){
 if(!s||s.dir!=='kr'||s.res[s.bi]||!s.bl[s.bi])return;
 const c=s.card||(s.card={marks:[],shown:false});
 if(action==='show')c.shown=true;
 else{
  if(!c.shown||!['ok','bad'].includes(action))return;
  c.marks.push({v:action,man:1,e:action==='bad'?'self':''});
  c.shown=false;
  if(c.marks.length===s.bl[s.bi].length){
   s.res[s.bi]=c.marks;delete s.card;bstAdd();
  }
 }
 saveST();exUpd();
}
function translateHTML(s,it,title){
 const c=s.card,k=c?c.marks.length:0,x=it[k];
 const prompt=/[?？]/.test(x.ru)&&!/[;;]$/.test(x.ko)?x.ko.replace(/[.]?$/,';'):x.ko;
 return `<div class="tmeta">${title} · ${k+1} / ${it.length}</div>
 <div class="tp k" lang="el" style="font-size:clamp(24px,6vw,34px);overflow-wrap:anywhere" data-say="${esc(prompt)}">${esc(prompt)}</div>`+
 (c&&c.shown?`<div class="gp">${ruH(x.ru)}</div>
 <div class="tbtns">${btn('gbad','Неверно')}${btn('gok','Верно',1)}</div>`:
 `<p class="hint">Переведи про себя</p><div class="tbtns">${btn('gshow','Показать перевод',1)}</div>`);
}
function blockHTML(s,title,foot)""",1),
 (" if(!rs){h=`<div class=\"tmeta\">${title} · ${rk"," if(!rs&&s.dir==='kr')return translateHTML(s,it,title);\n if(!rs){h=`<div class=\"tmeta\">${title} · ${rk",1),
 ('   `<div class="gi"><div class="gq${rk?', """   `<div class="gi">${s.stage==='mixrk'&&GBY[x.t]?.task_rk?`<div class="hint">${esc(GBY[x.t].task_rk)}</div>`:''}<div class="gq${rk?""",1),
 ("  if(a==='gchk')return chkBlock();","  if(['gshow','gok','gbad'].includes(a))return translateCard(s,a.slice(1));\n  if(a==='gchk')return chkBlock();",1),
 ("markDiff(fx,u,'gdx'):esc(u||'—')} <span class=\"gvt", "markDiff(fx,u,'gdx'):(rk?esc(u||'—'):'')} <span class=\"gvt",1),
]
SHELL=[
 ('<button data-m="dict">Словарь</button><button data-m="gram">Грамматика</button><button data-m="train">Тема</button>',
  '<button data-m="train">Тема</button><button data-m="dict">Словарь</button><button data-m="gram">Грамматика</button>',1),
 ("<title>Корейский — справочник</title>","<title>Греческий — справочник</title>",1),
 ("placeholder=\"Поиск: 어머니, мать, омони\"","placeholder=\"Поиск: μητέρα, мать, митэра\"",1),
 ("<button data-v=\"abc\">가나다</button>","<button data-v=\"abc\">ΑΒΓ</button>",1),
 ("<button data-v=\"noko\">Без кор</button>","<button data-v=\"noko\">Без греч</button>",1),
 ("РУС → КОР","РУС → ГРЕ",1),
 ("<button data-v=\"morphs\">Частицы и окончания</button><button data-v=\"conj\">Спряжение</button>","",1),
 ("<button data-v=\"memo\">Памятки</button>","<button data-v=\"memo\">Памятки</button><button data-v=\"tables\">Таблицы</button>",1),
 ("#gtab button{font-size:15px;flex:auto;padding:6px 8px}","#gtab button{font-size:15px;flex:auto;padding:6px 8px}\n.tref{color:var(--acc);text-decoration:underline;cursor:pointer;font-weight:600}\n.tnote a{color:var(--acc)}",1),
 ("\"Apple SD Gothic Neo\",","",1),
]
def run():
    app=open(K+'/src/core/app.js',encoding='utf-8').read()
    sh=open(K+'/src/shell.html',encoding='utf-8').read()
    # В каждой половине серии исчерпываем набор слов до повторов.
    app=app[:app.index('function dobor(n)')]+app[app.index('function chunk(a,k)'):]
    app=app[:app.index(' const cur=[...CURS],A=')]+"}\n"+app[app.index('function nextBlock(s)'):]
    app=patch(app,APP,'app.js'); sh=patch(sh,SHELL,'shell.html')
    open('src/core/app.js','w',encoding='utf-8').write(app)
    open('src/shell.html','w',encoding='utf-8').write(sh)
    print('ok: src/core/app.js, src/shell.html')
run()
