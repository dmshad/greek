/* ===== Проверка без Claude (движок) ===== */
/* Греческий: ударение строго; σ вместо конечного ς — не ошибка; регистр и пунктуация не важны;
   латинские буквы-двойники приводятся к греческим (LANG.fold). */
const CHK=(()=>{
 /* ---- шаблон: ( ) — необязательно, [a|b] — варианты ---- */
 function expand(t,lim=800,raw=false){
  let i=0;
  function seq(){let out=[''];while(i<t.length){const c=t[i];
    if(c===')'||c===']'||c==='|')break;
    if(c==='('){i++;const inner=seq();i++;out=cross(out,[...inner,'']);}
    else if(c==='['){i++;let alts=[];for(;;){alts=alts.concat(seq());if(t[i]==='|'){i++;continue;}i++;break;}out=cross(out,alts);}
    else{out=out.map(x=>x+c);i++;}}
   return out;}
  const cross=(a,b)=>{const r=[];for(const x of a)for(const y of b){r.push(x+y);if(r.length>lim)return r;}return r;};
  return [...new Set(seq().map(raw?(x=>x.replace(/\s+([,.!;?])/g,'$1').replace(/\s+/g,' ').trim()):norm))];
 }
 /* ---- нормализация: регистр, ς/σ, латиница, пунктуация ---- */
 // допустимые варианты написания → основной (после LANG.fold: конечная σ)
 const SPV={'εταιρία':'εταιρεία','συγνώμη':'συγγνώμη','μπύρα':'μπίρα','άνδρασ':'άντρασ','άνδρα':'άντρα','αδελφόσ':'αδερφόσ','αδελφή':'αδερφή','αδελφό':'αδερφό','αδέλφια':'αδέρφια','επτά':'εφτά','οκτώ':'οχτώ','εννέα':'εννιά','χτεσ':'χθεσ','βδομάδα':'εβδομάδα'};
 // κι — форма και (перед гласной и в речи): при сравнении это одно слово
 // ответы русскими буквами (задания «Прочитай»): е = э, я = йа = ья, ю = йу, ё = йо; знак ударения не важен
 function cyr(s){if(!/[а-яё]/.test(s))return s;return s.normalize('NFD').replace(/\u0301/g,'').normalize('NFC').replace(/е/g,'э').replace(/ё/g,'йо').replace(/я/g,'йа').replace(/ю/g,'йу').replace(/ь/g,'й').replace(/й+/g,'й');}
 // δε перед согласной (кроме κ π τ ξ ψ, μπ ντ γκ) — то же, что δεν
 const DE=/(^| )δε (?![αεηιουωάέήίόύώ]|[κπτξψ]|μπ|ντ|γκ)/g;
 function norm(s){return cyr(LANG.fold(s)).replace(DE,'$1δεν ').replace(/[.,!?;:·~…"'«»“”‘’()\[\]—–\-]/g,' ').replace(/\s+/g,' ').trim().replace(/(^| )κι(?= |$)/g,'$1και').replace(/ουνε(?= |$)/g,'ουν').split(' ').map(w=>SPV[w]||w).join(' ');}  // разг. -ουνε = -ουν (έχουνε)
 const nsp=s=>s.replace(/\s/g,'');
 function lev(a,b){const m=a.length,n=b.length;if(!m)return n;if(!n)return m;let p=Array.from({length:n+1},(_,j)=>j);
  for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c;}return p[n];}
 function diff(a,b){return {a,b};}
 // парадигмы глаголов для пояснения «не та форма» (пополняется с темами)
 const PARAD=[{'είμαι':'я','είσαι':'ты','είναι':'он, она, оно / они','είμαστε':'мы','είστε':'вы','είσαστε':'вы'},{'έχω':'я','έχεισ':'ты','έχει':'он, она, оно','έχουμε':'мы','έχετε':'вы','έχουν':'они','έχουνε':'они'}].map(P=>Object.fromEntries(Object.entries(P).map(([k,v])=>[k,v])));
 // глаголы на -ω, настоящее время: основа + лицо (слова после LANG.fold: конечная σ)
 const VEND=[['ουμε','мы'],['ετε','вы'],['ουν','они'],['εισ','ты'],['ει','он, она, оно'],['ω','я']];
 function vform(w){const b=LANG.bare(w);if(b.length<4)return null;for(const [e,p] of VEND)if(b.endsWith(e))return [b.slice(0,-e.length),p];return null;}
 const PRON={'εγώ':/(ω|μαι)$/,'εσύ':/(εισ|σαι|ασ|ωσ|εσ)$/,'εμείσ':/(ουμε|με|μαστε)$/,'εσείσ':/(ετε|τε)$/,
  'αυτόσ':/(ει|αι)$/,'αυτή':/(ει|αι)$/,'αυτό':/(ει|αι)$/,'αυτοί':/(ουν|αι)$/,'αυτέσ':/(ουν|αι)$/,'αυτά':/(ουν|αι)$/};
 // 3-е лицо — только если в русском задании есть то же местоимение (он, она, оно, они): иначе «Αυτός είναι αγόρι» за «Это мальчик» прошло бы
 const RU3={'αυτόσ':/(^|[^а-яё])он([^а-яё]|$)/i,'αυτή':/(^|[^а-яё])она([^а-яё]|$)/i,'αυτό':/(^|[^а-яё])оно([^а-яё]|$)/i,'αυτοί':/(^|[^а-яё])они([^а-яё]|$)/i,'αυτέσ':/(^|[^а-яё])они([^а-яё]|$)/i,'αυτά':/(^|[^а-яё])они([^а-яё]|$)/i};
 const SKIP=new Set(['δεν','πού','πώσ','τι','από','και','αλλά','ναι','όχι','λίγο','πολύ','εδώ','εκεί','μόνο','κι']);
 function dropPron(a,ru){const w=a.split(' ');for(let i=0;i<w.length;i++){const re=PRON[w[i]];if(!re)continue;if(RU3[w[i]]&&!RU3[w[i]].test(ru||''))continue;
   if(!(i===0||i===w.length-1||['και','αλλά','όχι','ναι'].includes(w[i-1])))continue;
   const rest=w.slice(0,i).concat(w.slice(i+1));
   // глагол: первое значимое слово после местоимения (или перед ним, если местоимение в конце)
   let v=null;if(i<w.length-1){for(let j=i+1;j<w.length;j++)if(!SKIP.has(w[j])){v=w[j];break;}}else{for(let j=i-1;j>=0;j--)if(!SKIP.has(w[j])){v=w[j];break;}}
   if(v&&re.test(LANG.bare(v)))return rest.join(' ');}
  return null;}
 function setLex(D){}
 const canon=s=>s;
 // item: {ko, alt[], traps[{a,why}]}; ответ пользователя
 // эталон для показа — в исходном виде (регистр, ς, пунктуация), если совпадает с найденным
 function check(item,ans){const r=check0(item,ans);if(r.best){const o=[item.ko,...(item.alt||[])].flatMap(x=>x?expand(x,800,true):[]).find(x=>norm(x)===r.best);r.best=o?(/^\(?\p{Lu}/u.test(item.ko)?o[0].toUpperCase()+o.slice(1):o):LANG.pretty(r.best);if(o&&(r.kind==='accent'||r.kind==='spelling'))r.note=LANG.wnote(ans,o)||r.note;
  // эталон для показа — с κι, если ученик написал κι (это не отличие)
  const raw=String(ans||'');if(/(^|\s)κι(?=\s|$)/i.test(raw)&&!/(^|\s)και(?=\s|$)/i.test(raw))r.best=r.best.replace(/(^|\s)(κ)αι(?=\s)/gi,'$1$2ι');}return r;}
 // В теме 25 местоимение-подлежащее можно добавить к каждой реплике отдельно.
 // Короткое дополнение и глагол должны остаться рядом.
 function pronounLesson(item,a){
  const subjects=item.ru.replace(/\([^)]*\)/g,'').split(/[.?]+/).filter(s=>s.trim()).map(s=>{
   const first=s.replace(/^[\s—]+/,'').split(/\s/)[0].toLowerCase();
   return ({я:'εγώ',ты:'εσύ',мы:'εμείσ',вы:'εσείσ'})[first];
  });
  const synonyms={'γνωρίζω':'ξέρω','γνωρίζεισ':'ξέρεισ','γνωρίζει':'ξέρει','γνωρίζετε':'ξέρετε','γνωρίζουν':'ξέρουν',
   'αναζητώ':'ψάχνω','αναζητείσ':'ψάχνεισ','αναζητούμε':'ψάχνουμε','αναζητούν':'ψάχνουν','αναζητά':'ψάχνει',
   'λειτουργούν':'δουλεύουν','προσθέτω':'βάζω','προσθέτουμε':'βάζουμε','προσθέτει':'βάζει','μάνα':'μαμά'};
  let eq=a.split(' ').map(w=>synonyms[w]||w).join(' ');
  // Кухонный шкаф и меню могут называться иначе. Замена меню меняет и местоимение.
  eq=eq.replace(/στο ντουλάπι/g,'στην ντουλάπα');
  if(eq.includes('μενού')){
   if(item.ko.includes('διαβάζω')){
    if(!eq.includes('το διαβάζω'))return false;
    eq=eq.replace('το μενού','τον κατάλογο').replace('το διαβάζω','τον διαβάζω');
   }else if(item.ko.includes('διαβάζουμε')){
    if(!eq.includes('τα διαβάζουμε'))return false;
    eq=eq.replace('τα μενού','τουσ καταλόγουσ').replace('τα διαβάζουμε','τουσ διαβάζουμε');
   }else eq=eq.replace('ένα μενού','έναν κατάλογο').replace('το μενού','τον κατάλογο');
  }
  for(const pattern of [item.ko,...(item.alt||[])]){
   const parts=pattern.split(/[.;]/).filter(s=>s.trim());
   if(parts.length!==subjects.length)continue;
   let tails=[eq];
   for(let i=0;i<parts.length;i++){
    const p=subjects[i],next=[];
    for(const text of expand(parts[i]))for(const tail of tails){
     for(const fragment of p?[text,p+' '+text,text+' '+p]:[text]){
      if(tail===fragment)next.push('');
      else if(tail.startsWith(fragment+' '))next.push(tail.slice(fragment.length+1));
     }
    }
    tails=next;
    if(!tails.length)break;
   }
   if(tails.includes(''))return true;
  }
  return false;
 }
 function check0(item,ans){
  const raw=String(ans||'').trim();
  if(!raw||raw==='-')return {v:'bad',kind:'empty',best:expand(item.ko)[0]||'',note:''};
  if(/[\[\]|]/.test(raw)){const b=expand(item.ko)[0]||'';return {v:'bad',kind:'brk',best:b,note:'Квадратные скобки и | в ответе не пишутся. Пиши один вариант целиком; необязательную часть можно взять в круглые скобки.'};}
  if(/[()]/.test(raw)){
   const ok=(()=>{let d=0;for(const c of raw){if(c==='(')d++;else if(c===')'){d--;if(d<0)return false;}}return d===0;})();
   const U=ok?expand(raw).filter((x,i,a)=>x&&a.indexOf(x)===i):[];
   if(!ok||!U.length||U.length>8){const b=expand(item.ko)[0]||'';return {v:'bad',kind:'brk',best:b,note:'Скобки расставлены неверно. Необязательную часть бери в круглые скобки.'};}
   const R=U.map(x=>({x,r:check0(item,x)}));
   const bad=R.find(o=>o.r.v==='bad');
   if(bad)return {v:'bad',kind:'opt',best:bad.r.best,note:'Скобки значат «верно и с этим, и без этого». Здесь это не так — вариант «'+bad.x+'» неверен'+(bad.r.note?': '+bad.r.note:'.')};
   const unk=R.find(o=>o.r.v==='unk');
   if(unk)return {v:'unk',kind:'unk',best:unk.r.best,note:''};
   return {v:'ok',kind:'opt',best:R[0].r.best,note:'Верно: часть в скобках здесь необязательна.'};}
  let a=norm(raw);
  const V=[];for(const t of [item.ko,...(item.alt||[])])for(const x of expand(t))if(!V.includes(x))V.push(x);
  if(item.t==='g25' && !V.includes(a) && pronounLesson(item,a))return {v:'ok',kind:'exact',best:a};
  if(item.t==='g23'){
   // Дополнительные переводы для известных ситуаций. Сверяем всю фразу, включая лицо и падеж.
   const synonyms={'επιστρέφουν':'γυρίζουν','γνωρίζω':'ξέρω','γνωρίζεισ':'ξέρεισ','γνωρίζει':'ξέρει','γνωρίζουν':'ξέρουν',
    'αναζητώ':'ψάχνω','αναζητούμε':'ψάχνουμε','αναζητούν':'ψάχνουν','αναζητά':'ψάχνει','φτιάχνει':'κάνει',
    'φτιάχνεισ':'κάνεισ','ετοιμάζει':'κάνει','ετοιμάζεισ':'κάνεισ','προσθέτεισ':'βάζεισ','προσθέτω':'βάζω',
    'ελαιόλαδο':'λάδι','μάνα':'μαμά'};
   const pron=/^я /i.test(item.ru)?'εγώ':/^мы /i.test(item.ru)?'εμείσ':/^ты /i.test(item.ru)?'εσύ':/^вы /i.test(item.ru)?'εσείσ':null;
   const words=a.split(' ').map(w=>synonyms[w]||w);
   const pos=words.indexOf(pron);
   if(pos>=0 && (pos===0||pos===words.length-1||words[pos-1]===V[0].split(' ')[0]||words[pos+1]===V[0].split(' ')[0]))words.splice(pos,1);
   let eq=words.join(' ').replace(/στα υπνοδωμάτια/g,'στισ κρεβατοκάμαρεσ');
   if(item.ko.includes('σκύλ'))eq=eq.replace(/τα σκυλιά/g,item.ko.includes('οι σκύλοι')?'οι σκύλοι':'τουσ σκύλουσ');
   if(item.ko.includes('τα φαγητά'))eq=eq.replace(/τα πιάτα/g,'τα φαγητά');
   if(item.ko.includes('αγοράζ'))eq=eq.replace(/παίρν(ω|εισ|ουμε|ετε)(?= |$)/g,'αγοράζ$1');
   if(item.ko.includes('το γιαούρτι'))eq=eq.replace(/το πόσιμο γιαούρτι/g,'το γιαούρτι');
   if(V.includes(eq))return {v:'ok',kind:'exact',best:a};
  }
  // В этих уроках подлежащее выражено существительным, а τρεις не глагол на -εις.
  const explicitSubject=item.t==='g15'||item.t==='g17'||item.t==='g21';
  if(explicitSubject){
   // Дополнительные переводы принимаем только в соответствующем контексте.
   const alternatives={'επιστρέφουν':'γυρίζουν','ζουν':'μένουν','μελετούν':'μαθαίνουν',
    'μητέρεσ':'μαμάδεσ','μάνεσ':'μαμάδεσ','μαμά':'μητέρα','μάνα':'μητέρα'};
   if(item.t==='g21'){
    // В теме 21 работают только приборы. Остальные синонимы не требуются для ответа.
    Object.assign(alternatives,{'λειτουργούν':'δουλεύουν','λειτουργεί':'δουλεύει','αναζητούν':'ψάχνουν','αναζητεί':'ψάχνει','αναζητά':'ψάχνει'});
   }else alternatives[item.ko.includes('φορτιστές')?'λειτουργούν':'εργάζονται']='δουλεύουν';
   let equivalent=a.split(' ').map(w=>alternatives[w]||w).join(' ');
   if(item.t==='g21'){
    equivalent=equivalent.replace(/στο υπνοδωμάτιο/g,'στην κρεβατοκάμαρα').replace(/του υπνοδωματίου/g,'τησ κρεβατοκάμαρασ')
      .replace(/φύλλα χαρτιού/g,'χαρτιά').replace(/φύλλο χαρτιού/g,'χαρτί');
    if(/на (столе|стуле|диване|кровати|стене|доске|листе)/i.test(item.ru))
     equivalent=equivalent.replace(/(^| )πάνω (?=στ)/g,'$1');
   }
   if(item.ko.includes('πίνακ'))equivalent=equivalent.replace(/(^| )σχολικοί (?=πίνακε[σς]|πίνακέ[σς])/g,'$1');
   if(V.includes(equivalent))return {v:'ok',kind:'exact',best:a};
  }
  if(V.includes(a))return {v:'ok',kind:'exact',best:a};
  // местоимение-подлежащее εγώ, εσύ, εμείς, εσείς можно добавить (в начале части фразы или в конце), если лицо глагола совпадает
  if(item.t==='g19'){
   // В этой теме все личные подлежащие восстанавливаются по русскому условию.
   const pron=/^я /i.test(item.ru)?'εγώ':/^мы /i.test(item.ru)?'εμείσ':/^он /i.test(item.ru)?'αυτόσ':null;
   const synonyms={'ζουν':'μένουν','ζει':'μένει','μάνα':'μαμά','εργάζεται':'δουλεύει','γνωρίζω':'ξέρω','γνωρίζει':'ξέρει','μελετούν':'μαθαίνουν','μελετά':'μαθαίνει','αναζητώ':'ψάχνω','αναζητούμε':'ψάχνουμε'};
   const words=a.split(' ').map(w=>synonyms[w]||w);
   const pos=pron?words.indexOf(pron):-1;
   const verb=V[0].split(' ')[0];
   const edge=pos===0||pos===words.length-1;
   const nearVerb=(pos===1&&words[0]===verb)||(pos===words.length-2&&words.at(-1)===verb);
   if(pos>=0&&(edge||nearVerb))words.splice(pos,1);
   const equivalent=words.join(' ');
   if(V.includes(equivalent))return {v:'ok',kind:'exact',best:a};
   if(edge)a=equivalent;
  }
  if(!explicitSubject&&item.t!=='g19'&&item.t!=='g23'&&item.t!=='g25'){const s2=dropPron(a,item.ru);if(s2!==null){if(V.includes(s2))return {v:'ok',kind:'exact',best:s2};a=s2;}}
  const an=nsp(a);
  for(const x of V)if(nsp(x)===an)return {v:'typo',kind:'space',best:x,note:'Только пробелы.'};
  // В эталоне форму артикля уже выбрала nu() по следующему слову.
  const words=a.split(' ');
  for(const x of V){
   const expected=x.split(' ');
   if(expected.length!==words.length)continue;
   const i=expected.findIndex((w,j)=>w!==words[j]);
   if(i<0||!/^σ?την?$/.test(expected[i])||!expected[i+1])continue;
   const needsNu=expected[i].endsWith('ν');
   if(words[i]!== (needsNu?expected[i].slice(0,-1):expected[i]+'ν'))continue;
   if(expected.some((w,j)=>j!==i&&w!==words[j]))continue;
   return {v:'bad',kind:'article',best:x,note:'Перед «'+LANG.pretty(expected[i+1])+'» пишем «'+expected[i]+'» '+(needsNu?'с':'без')+' конечного ν. Сохраняем ν перед гласными и κ, π, τ, ξ, ψ, μπ, ντ, γκ, τσ, τζ.'};
  }
  // ловушки: варианты шаблона, совпадающие с эталоном, не считаются
  const TRX=(item.traps||[]).map(tr=>({why:tr.why,xs:expand(tr.a).filter(x=>!V.includes(x))}));
  for(const tr of TRX)for(const x of tr.xs)if(nsp(x)===an){
   const best=V.slice().sort((p,q)=>lev(nsp(p),an)-lev(nsp(q),an))[0];
   return {v:'bad',kind:'trap',best,note:tr.why};}
  // ударение, односложные, «звучит так же — пишется иначе»
  for(const x of V){const n=LANG.wnote(a,x);if(n)return {v:'bad',kind:/дарени|односложн|Разные слова/.test(n)?'accent':'spelling',best:x,note:n};}
  // одно слово — другая форма того же глагола (είμαι/είσαι/…): ошибка с пояснением
  {const aw=a.split(' ');for(const x of V){const xw=x.split(' ');if(xw.length!==aw.length)continue;
    const d=xw.map((w,i)=>w===aw[i]?-1:i).filter(i=>i>=0);if(d.length!==1)continue;const i=d[0];
    {const A=vform(aw[i]),B=vform(xw[i]);if(A&&B&&A[0]===B[0]&&A[1]!==B[1])return {v:'bad',kind:'form',best:x,note:'Не та форма: '+B[1]+' — '+LANG.pretty(xw[i])+' (у тебя '+LANG.pretty(aw[i])+' — '+A[1]+').'};}
    for(const P of PARAD){if(P[aw[i]]&&P[xw[i]])return {v:'bad',kind:'form',best:x,note:'Не та форма: '+P[xw[i]]+' — '+LANG.pretty(xw[i])+' (у тебя '+LANG.pretty(aw[i])+' — '+P[aw[i]]+').'};}}}
  let best=V[0],bd=1e9;for(const x of V){const d=lev(nsp(x),an);if(d<bd){bd=d;best=x;}}
  // ловушка с опечаткой: ошибка по смыслу важнее
  for(const tr of TRX)for(const x of tr.xs)if(lev(nsp(x),an)<=1&&nsp(x).length>=4)return {v:'bad',kind:'trap',best,note:tr.why+' Плюс ошибка в написании — сравни с эталоном.'};
  return {v:'unk',kind:'unk',best,note:''};
 }
 return {check,expand,norm,lev,diff,setLex,canon};
})();
/* ===== Банк заданий (автономный режим) ===== */
// D.bank = { gN: { qN|_ : [ {ru, ko, alt[], traps[{a,why}], u} ] } }; ko/alt — шаблоны ( ) и [a|b]
const BANK=(()=>{
 // показ шаблона: ( ) — с содержимым, [a|b] — первый вариант
 function show(t){let i=0;t=String(t||'');
  function seq(stop){let o='';while(i<t.length){const c=t[i];
    if(stop&&(c===')'||c===']'||c==='|'))return o;
    if(c==='('){i++;o+=seq(1);i++;}
    else if(c==='['){i++;let first=seq(1),f=true;while(t[i]==='|'){i++;seq(1);}i++;o+=first;}
    else{o+=c;i++;}}return o;}
  return seq(0).replace(/\s+/g,' ').replace(/\s+([.,?!])/g,'$1').trim();}
 // ключ задания — первая реплика (до « — »): одинаковые вопросы в один блок не ставятся
 const key=x=>CHK.norm(show(x.ko).split(' — ')[0]);
 function pick(src,n,used,taken){const r=[];for(const x of src){if(r.length>=n)break;const k=key(x);if(taken.has(k)||(used&&used.has(x.id)))continue;taken.add(k);r.push(x);}return r;}
 const sh=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
 let POOL=null;
 // пул: банк + базовые блоки из тем (ex частей, allEx — по модели в свою часть)
 function build(D){POOL={};const B=D.bank||{},OPEN=new Set(D.grammar.filter(g=>g.open).map(g=>g.id)),HAS=new Set(D.grammar.map(g=>g.id));
  for(const g of D.grammar){if(!(g.n>0))continue;const P={},add=(p,x,src)=>{const a=P[p]||(P[p]=[]),k=show(x.ko);if(a.some(y=>show(y.ko)===k))return;a.push(Object.assign({},x,{id:g.id+'|'+p+'|'+src+a.length}));};
   const parts=g.parts||[],pOf=u=>{const p=parts.find(p=>(p.usage||[]).includes(u));return p?p.id:(parts[0]?parts[0].id:'_');};
   for(const p of parts)for(const b of p.ex||[])for(const x of b)add(p.id,x,'e');
   for(const b of g.allEx||[])for(const x of b)add(pOf(x.u),x,'a');
   for(const [p,a] of Object.entries(B[g.id]||{}))for(const x of a)if(!x.after||(HAS.has(x.after)&&!OPEN.has(x.after)))add(p,x,'b');
   if(Object.keys(P).length)POOL[g.id]=P;}
  return POOL;}
 const all=g=>Object.values(POOL[g]||{}).flat();
 const has=g=>all(g).length>0;
 // элемент блока в формате движка: ko — показ, шаблоны — в alt
 function item(x,g){const ko=show(x.ko);return {ru:x.ru,ko,alt:[x.ko,...(x.alt||[])],traps:x.traps||[],t:g,u:x.u||'',w:[],bid:x.id,strict:!!x.strict,say:x.say||''};}
 // часть: по кругу, i-й блок
 function part(g,p,i,n=5){const a=(POOL[g]||{})[p]||[];if(!a.length)return null;const L=a.length,st=(i*n)%L;
  const rot=Array.from({length:L},(_,k)=>a[(st+k)%L]);return pick(rot,Math.min(n,L),null,new Set()).map(x=>item(x,g));}
 // Одинаковая фраза может встречаться в нескольких частях темы.
 function whole(g,state,existing=[]){
  const unique=new Map();
  for(const x of all(g))if(!unique.has(key(x)))unique.set(key(x),x);
  const items=new Map([...unique.values()].map(x=>[x.id,x]));
  const first=existing.map(x=>unique.get(key(x))?.id||x.bid);
  return draw([[...items.keys()]],state,10-first.length,first).map(id=>item(items.get(id),g));
 }
 // Один случайный выбор темы и задания на каждое место. История хранится
 // в прогрессе урока и не зависит от того, сколько блоков составляет серия.
 function history(past,last,own,previous){
  const half=current=>{
   const match=id=>own.has(id)===current;
   const used=new Set(),pool=current?own:previous;
   for(const id of past.filter(match)){
    if(pool&&!pool.has(id))continue;
    if(pool&&used.size===pool.size)used.clear();
    used.add(id);
   }
   return {used:[...used],last:last.filter(match)};
  };
  return {current:half(true),old:half(false)};
 }
 function draw(groups,state,n,existing=[]){
  const used=new Set([...(state.used||[]),...existing]),last=new Set(state.last||[]),block=new Set(existing);
  const out=[],choose=a=>a[Math.floor(Math.random()*a.length)];
  let pools=groups.map(a=>a.filter(id=>!used.has(id)&&!last.has(id))).filter(a=>a.length);
  for(let i=0;i<n;i++){
   if(!pools.length){
    used.clear();
    // Граница цикла может попасть внутрь блока.
    pools=groups.map(a=>a.filter(id=>!block.has(id)&&!last.has(id))).filter(a=>a.length);
    if(pools.flat().length<n-i)pools=groups.map(a=>a.filter(id=>!block.has(id))).filter(a=>a.length);
   }
   const pool=choose(pools),id=choose(pool);
   used.add(id);block.add(id);out.push(id);
   pool.splice(pool.indexOf(id),1);
   if(!pool.length)pools.splice(pools.indexOf(pool),1);
  }
  state.used=[...used];state.last=[...block];
  return out;
 }
 function mixedIds(current,previous,state,own=[],old=[]){
  const a=draw([current],state.current||={},5-own.length,own);
  const b=draw(previous,state.old||={},5-old.length,old);
  // Перемешиваем позиции двух половин, сохраняя порядок внутри каждого цикла.
  return sh([...a.map(()=>true),...b.map(()=>false)]).map(isNew=>isNew?a.shift():b.shift());
 }
 function mix(g,prev,state,existing=[]){
  const byId=new Map(),seen=new Set();
  function ids(t){
   const result=[];
   for(const x of all(t)){
    const k=key(x);
    if(seen.has(k))continue;
    seen.add(k);byId.set(x.id,[x,t]);result.push(x.id);
   }
   return result;
  }
  const own=ids(g),old=prev.map(ids);
  return mixedIds(own,old,state,existing.filter(x=>x.t===g).map(x=>x.bid),
   existing.filter(x=>x.t!==g).map(x=>x.bid)).map(id=>item(...byId.get(id)));
 }
 // повторение: слоты {t,u} → фраза той модели, иначе любая фраза темы
 function rev(slots,used){const taken=new Set();return slots.map(sl=>{const a=all(sl.t);if(!a.length)return null;
   const ok=x=>!taken.has(key(x));
   let f=a.filter(x=>x.u===sl.u&&!used.has(x.id)&&ok(x));if(!f.length)f=a.filter(x=>!used.has(x.id)&&ok(x));if(!f.length)f=a.filter(ok);if(!f.length)f=a;
   const x=f[Math.random()*f.length|0];used.add(x.id);taken.add(key(x));return item(x,sl.t);}).filter(Boolean);}
 // сколько фраз и моделей покрыто
 function stat(){const r={};for(const g of Object.keys(POOL||{})){const a=all(g);r[g]={n:a.length,parts:Object.fromEntries(Object.entries(POOL[g]).map(([p,x])=>[p,x.length])),u:new Set(a.map(x=>x.u)).size};}return r;}
 const partSize=(g,p)=>POOL[g]?.[p]?.length||0;
 return {build,show,item,part,partSize,whole,draw,mix,history,mixedIds,rev,stat,has,all};
})();