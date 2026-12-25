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
 (" if(!LBY[ST.les.stage])", """ // В Т16 убран счёт, прежняя вторая часть стала первой.
 if(CURG.id==='g16'&&CURG.revision===2&&ST.les.revision!==2){
  const L=ST.les,old=L.by;
  L.revision=2;
  if(Object.keys(old).length){
   const {q2,...retired}=old;
   L.previous={by:retired,stage:L.stage,qa:L.qa};
   L.by={};L.qa={};L.stage='q1';L.view='th';
   if(q2){
    L.by.q1=q2;q2.stage='q1';
    for(const block of Object.values(q2.bl||{}))for(const x of block||[])x.u='u1';
    for(const block of Object.values(q2.res||{}))for(const r of block||[])if(r&&r.x)r.x.u='u1';
   }
  }
 }
 if(!LBY[ST.les.stage])""", 1),
 (' const mts=(D.meta', " // До разделения чисел позиция g15 обозначала объединённый урок.\n if(user&&user.cur==='g15')user.cur='w15';\n const mts=(D.meta", 1),
 (' let fix=false;for(const x of', " if(ST.course&&ST.course.cur==='g15')ST.course.cur='w15';\n if(ST.les&&ST.les.g==='g15'){\n  ST.les.g='g16';\n  for(const s of Object.values(ST.les.by||{})){\n   for(const block of Object.values(s.bl||{}))for(const x of block||[])if(x.t==='g15')x.t='g16';\n  }\n }\n let fix=false;for(const x of", 1),
 ('  if(b.some(x=>x&&x.bid))continue;', "  if(b.some(x=>x&&x.bid))continue;\n  if(ST.les&&ST.les.g==='g16'&&COURSE.cur==='w15'&&s.kind==='les')continue;", 1),
 ('\ninitST();\n', '\n', 1),
 ("setApp(['gram','train','rev','dlg','wk'].includes(A0)?A0:'dict');", "setApp(['gram','train','rev','dlg','wk'].includes(A0)?A0:'dict');\n// Без облака initST сразу проверяет сохранённые ответы через otherSys и kn.\ninitST();", 1),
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
 ("{id:'mixkr',kind:'mix',label:'Смешанные ГРЕ→РУС',size:10,dir:'kr',extra:2},",
  "...(CURG&&CURG.nokr?[]:[{id:'mixkr',kind:'mix',label:'Смешанные ГРЕ→РУС',size:10,dir:'kr',extra:2}]),",1),
 ("→ вся тема → смешанные РУС→ГРЕ → ГРЕ→РУС → итог.</p>",
  "→ вся тема → смешанные РУС→ГРЕ${CURG.nokr?'':' → ГРЕ→РУС'} → итог.</p>",1),
 ("function planSeries(sel){const T=GTOP.filter(g=>gMod(g).length&&",
  "function planSeries(sel){const T=GTOP.filter(g=>gMod(g).length&&!(g.nokr&&ST.grd==='kr')&&",1),
 ("if(!s)return `<div class=\"tmeta\">Грамматика тем 1–",
  "if(s&&!s.plan.length)return '<p class=\"gp\">Для этого направления пока нет пройденных тем. Переключи направление кнопкой выше.</p>';if(!s)return `<div class=\"tmeta\">Грамматика тем 1–",1),
 # «Диалог» — только когда в контенте есть готовые диалоги
 ("let A0='dict';try{A0=LSX.getItem('app')||'dict';}catch(e){}",
  "const HASD=!!(D.dlg&&D.dlg.length);{const b=$('mm').querySelector('[data-m=\"dlg\"]');if(b&&!HASD)b.hidden=true;}\nlet A0='dict';try{A0=LSX.getItem('app')||'dict';}catch(e){}if(A0==='dlg'&&!HASD)A0='dict';",1),
 # «Числа» и «Формы» — пока только у языков с движком X
 ("function tabHi(){if(S.app!=='rev'&&(S.ttab==='n'||S.ttab==='c'))S.ttab='w';",
  "function tabHi(){if((S.app!=='rev'||LANG.noX)&&(S.ttab==='n'||S.ttab==='c'))S.ttab='w';if(LANG.noX&&(S.rtab==='n'||S.rtab==='c'))S.rtab='w';",1),
 ("x.hidden=S.app!=='rev'&&(x.dataset.v==='n'||x.dataset.v==='c')","x.hidden=(S.app!=='rev'||LANG.noX)&&(x.dataset.v==='n'||x.dataset.v==='c')",1),
 # Словарный урок включает только текущие карточки в обоих направлениях.
 ("...(CURB.length?[{id:'all',label:'Вся тема',kind:'all',dir:'rk'},{id:'mixrk',label:'Смешанные РУС→ГРЕ',kind:'mix',dir:'rk'},{id:'mixkr',label:'Смешанные ГРЕ→РУС',kind:'mix',dir:'kr'}]:[])",
  "...(CURB.length?[{id:'all',label:'Вся тема РУС→ГРЕ',kind:'all',dir:'rk'},{id:'allkr',label:'Вся тема ГРЕ→РУС',kind:'all',dir:'kr'}]:[])",1),
 # «вся тема»: блоки поровну, не больше 8 (20 слов → 7+7+6, а не 8+8+4)
 ("if(kind==='all')return chunk(shuf([...CURS,...dobor(4)]),8);",
  "if(kind==='all'){const a=shuf([...CURS]);return chunk(a,Math.ceil(a.length/Math.ceil(a.length/8)));}",1),
 (" if(!STAGES.some(x=>x.id===ST.sess.cur))ST.sess.cur=STAGES[0].id;", """ // В старых сохранениях «Вся тема» включала четыре слова из предыдущих тем.
 for(const id of ['all','allkr']){
  const a=ST.sess.by[id];
  if(!a||!a.blocks||!a.blocks.some(b=>b.some(w=>!CURS.has(w))))continue;
  a.blocks=a.blocks.map(b=>b.filter(w=>CURS.has(w)));
  const current=a.q[a.pos];
  a.pos=a.q.slice(0,a.pos).filter(x=>CURS.has(x.id)).length;
  a.q=a.q.filter(x=>CURS.has(x.id));
  if(a.pos>=a.q.length)a.ph='sum';
  else if(current&&!CURS.has(current.id))a.cur={st:'ask',r:null,v:''};
  if(a.cov)a.cov=CURS.size;
 }
 if(ST.sess.cur==='mixrk'||ST.sess.cur==='mixkr')ST.sess.cur=ST.sess.cur==='mixkr'?'allkr':'all';
 if(!STAGES.some(x=>x.id===ST.sess.cur))ST.sess.cur=STAGES[0].id;""",1),
 ("Охват: ${s.cov} из ${W.length} слов.", "Охват: ${s.cov} из ${st.kind==='all'?CURS.size:W.length} слов.",1),
 (",rw=REG.filter(WK);",";",1),
 (r"""Плохо помню — остальной словарь (${rw.length}):
${rw.map(f).join('\n')||'—'}""","",1),
 # первая грамматическая тема (нет прошлых тем в банке): без «смешанных» — они повторяли бы «всю тему»
 ("const PARTS=CURG&&CURG.parts?CURG.parts:[];",
  "const PARTS=CURG&&CURG.parts?CURG.parts:[];const PREVG=CURG?GTOP.filter(g=>g.n<CURG.n&&(!OFF||BANK.has(g.id))).length:0;",1),
 ("{id:'mixrk',kind:'mix',label:'Смешанные РУС→ГРЕ',size:10,dir:'rk',extra:2},",
  "...(PREVG?[{id:'mixrk',kind:'mix',label:'Смешанные РУС→ГРЕ',size:10,dir:'rk',extra:2}]:[]),",1),
 ("...(CURG&&CURG.nokr?[]:[{id:'mixkr'","...(CURG&&(CURG.nokr||!PREVG)?[]:[{id:'mixkr'",1),
 ("→ вся тема → смешанные РУС→ГРЕ${CURG.nokr?'':' → ГРЕ→РУС'} → итог.</p>",
  "→ вся тема${PREVG?' → смешанные РУС→ГРЕ'+(CURG.nokr?'':' → ГРЕ→РУС'):''} → итог.</p>",1),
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
 # смешанные ГРЕ→РУС: без тем, у которых нет этого направления (nokr)
 ("else if(st.kind==='mix')r=BANK.mix(CURG.id,GTOP.filter(g=>g.n<CURG.n).map(g=>g.id),u);}",
  "else if(st.kind==='mix')r=BANK.mix(CURG.id,GTOP.filter(g=>g.n<CURG.n&&!(st.dir==='kr'&&g.nokr)).map(g=>g.id),u);}",1),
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
 # Подсказки РУС→ГРЕ и выбор тем для смешанных блоков
 ('function hintRK(w){return ', 'function hintRK(w){if(w.hintRK)return w.hintRK;return ', 1),
 ('const PREVG=CURG?GTOP.filter(g=>g.n<CURG.n&&(!OFF||BANK.has(g.id))).length:0;', '\n// С темы 6 задания на алфавит и чтение больше не входят в смешанные блоки.\nconst MIX_PREV=CURG?GTOP.filter(g=>g.n<CURG.n&&(CURG.n<6||g.n>3)&&(!OFF||BANK.has(g.id))):[];\nconst PREVG=MIX_PREV.length;', 1),
 ('const old=GTOP.filter(g=>g.n<CURG.n&&gMod(g).length)', "const old=MIX_PREV.filter(g=>!(st.dir==='kr'&&g.nokr)&&gMod(g).length)", 1),
 ('allowed:GTOP.filter(g=>g.n<CURG.n).map', "allowed:(st.kind==='mix'?MIX_PREV:GTOP.filter(g=>g.n<CURG.n)).map", 1),
 ("BANK.mix(CURG.id,GTOP.filter(g=>g.n<CURG.n&&!(st.dir==='kr'&&g.nokr))", "BANK.mix(CURG.id,MIX_PREV.filter(g=>!(st.dir==='kr'&&g.nokr))", 1),
 (' return L.by[id]||(L.by[id]=', """ // Пересобираем старые смешанные блоки, только если ученик ещё не начал отвечать.
 const saved=L.by[id];
 if(saved&&st.kind==='mix'&&CURG.n>=6){
  for(const [i,block] of Object.entries(saved.bl)){
   if(saved.res[i]||(saved.ans[i]||[]).some(Boolean))continue;
   if(block&&block.some(x=>x&&GBY[x.t]&&GBY[x.t].n<=3))delete saved.bl[i];
  }
 }
 return L.by[id]||(L.by[id]=""", 1),
]
SHELL=[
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
    # Убираем добор и смешанные серии из словарного урока. Повторение остаётся отдельным.
    app=app[:app.index('function dobor(n)')]+app[app.index('function chunk(a,k)'):]
    app=app[:app.index(' const cur=[...CURS],A=')]+"}\n"+app[app.index('function nextBlock(s)'):]
    app=patch(app,APP,'app.js'); sh=patch(sh,SHELL,'shell.html')
    open('src/core/app.js','w',encoding='utf-8').write(app)
    open('src/shell.html','w',encoding='utf-8').write(sh)
    print('ok: src/core/app.js, src/shell.html')
run()
