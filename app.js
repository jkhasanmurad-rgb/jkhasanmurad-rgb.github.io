const TEXT_URL='https://api.alquran.cloud/v1/quran/quran-uthmani';
const AUDIO=n=>`https://cdn.islamic.network/quran/audio/128/ar.alafasy/${n}.mp3`;
const BN='আল-ফাতিহা,আল-বাকারা,আলে ইমরান,আন-নিসা,আল-মায়িদা,আল-আনআম,আল-আরাফ,আল-আনফাল,আত-তাওবা,ইউনুস,হুদ,ইউসুফ,আর-রাদ,ইবরাহীম,আল-হিজর,আন-নাহল,বনী ইসরাঈল,আল-কাহফ,মারইয়াম,ত্বা-হা,আল-আম্বিয়া,আল-হাজ্জ,আল-মুমিনূন,আন-নূর,আল-ফুরকান,আশ-শুআরা,আন-নামল,আল-কাসাস,আল-আনকাবূত,আর-রূম,লুকমান,আস-সাজদা,আল-আহযাব,সাবা,ফাতির,ইয়াসীন,আস-সাফফাত,সোয়াদ,আয-যুমার,গাফির,ফুসসিলাত,আশ-শূরা,আয-যুখরুফ,আদ-দুখান,আল-জাসিয়া,আল-আহকাফ,মুহাম্মাদ,আল-ফাতহ,আল-হুজুরাত,ক্বাফ,আয-যারিয়াত,আত-তূর,আন-নাজম,আল-কামার,আর-রাহমান,আল-ওয়াকিয়া,আল-হাদীদ,আল-মুজাদালা,আল-হাশর,আল-মুমতাহিনা,আস-সাফ,আল-জুমুআ,আল-মুনাফিকূন,আত-তাগাবুন,আত-তালাক,আত-তাহরীম,আল-মুলক,আল-কলম,আল-হাক্কা,আল-মাআরিজ,নূহ,আল-জিন,আল-মুযযাম্মিল,আল-মুদ্দাসসির,আল-কিয়ামাহ,আল-ইনসান,আল-মুরসালাত,আন-নাবা,আন-নাযিআত,আবাসা,আত-তাকভীর,আল-ইনফিতার,আল-মুতাফফিফীন,আল-ইনশিকাক,আল-বুরূজ,আত-তারিক,আল-আলা,আল-গাশিয়া,আল-ফাজর,আল-বালাদ,আশ-শামস,আল-লাইল,আদ-দুহা,আল-ইনশিরাহ,আত-তীন,আল-আলাক,আল-কদর,আল-বাইয়্যিনাহ,আয-যিলযাল,আল-আদিয়াত,আল-কারিআ,আত-তাকাসুর,আল-আসর,আল-হুমাযা,আল-ফীল,কুরাইশ,আল-মাউন,আল-কাউসার,আল-কাফিরূন,আন-নাসর,আল-লাহাব,আল-ইখলাস,আল-ফালাক,আন-নাস'.split(',');
const $=id=>document.getElementById(id);
const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let surahs=null,marks=load('marks',[]),fs=load('fs',28),cur=null,observer=null;
const audio=new Audio();

function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function valid(j){const s=j?.data?.surahs;return s?.length===114&&s.reduce((n,x)=>n+x.ayahs.length,0)===6236}

async function getText(){
  let cache=null,res=null;
  try{cache=await caches.open('quran-text');res=await cache.match(TEXT_URL)}catch{}
  if(res){const j=await res.json();if(valid(j))return j.data.surahs}
  res=await fetch(TEXT_URL);
  if(!res.ok)throw new Error(res.status);
  const copy=res.clone(),j=await res.json();
  if(!valid(j))throw new Error('incomplete');
  try{await cache.put(TEXT_URL,copy);navigator.storage?.persist?.()}catch{}
  return j.data.surahs;
}

function row(href,num,name,sub,ar){
  const a=el('a','row');a.href=href;
  const mid=el('div','grow');mid.append(el('div',null,name),el('div','small',sub));
  a.append(el('div','num',bn(num)),mid);
  if(ar)a.append(el('span','ar',ar));
  return a;
}

function home(){
  const m=$('main');m.replaceChildren();
  $('title').textContent='কুরআন শরীফ';$('back').hidden=true;
  const last=load('last',null);
  if(last)m.append(row(`#${last.s}:${last.a}`,last.s,'যেখানে থেমেছিলেন',`${BN[last.s-1]}, আয়াত ${bn(last.a)}`));
  if(marks.length){const b=el('a','row','🔖 বুকমার্ক ('+bn(marks.length)+')');b.href='#marks';m.append(b)}
  const q=el('input');q.placeholder='সূরার নাম বা নম্বর লিখুন';q.setAttribute('aria-label','সূরা খুঁজুন');q.style.marginTop='8px';
  const list=el('div');m.append(q,list);
  const norm=s=>s.toLowerCase().replace(/[-\s']/g,'');
  const draw=()=>{
    const t=norm(q.value).replace(/[০-৯]/g,d=>'০১২৩৪৫৬৭৮৯'.indexOf(d));
    list.replaceChildren(...surahs.filter(s=>!t||String(s.number)===t||norm(BN[s.number-1]+' '+s.englishName).includes(t))
      .map(s=>row('#'+s.number,s.number,BN[s.number-1],`${s.revelationType==='Meccan'?'মাক্কী':'মাদানী'} • ${bn(s.ayahs.length)} আয়াত`,s.name)));
  };
  q.oninput=draw;draw();
  const f=el('footer');
  f.innerHTML='আরবি পাঠ: <a href="https://tanzil.net" target="_blank" rel="noopener">Tanzil Project</a> (CC BY 3.0)<br>Tanzil Quran Text, Copyright © Tanzil Project<br>সরবরাহ ও অডিও: <a href="https://alquran.cloud" target="_blank" rel="noopener">AlQuran.cloud</a> • ক্বারী: মিশারী আল-আফাসী<br><a href="privacy.html">গোপনীয়তা নীতি</a>';
  m.append(f);scrollTo(0,0);
}

function bookmarks(){
  const m=$('main');m.replaceChildren();$('title').textContent='বুকমার্ক';$('back').hidden=false;
  if(!marks.length)m.append(el('p','small','কোনো বুকমার্ক নেই।'));
  marks.forEach(k=>{const[s,a]=k.split(':').map(Number);m.append(row('#'+k,s,BN[s-1],'আয়াত '+bn(a)))});
  scrollTo(0,0);
}

function surah(n,at){
  const s=surahs[n-1],m=$('main');m.replaceChildren();
  $('title').textContent=BN[n-1];$('back').hidden=false;
  observer=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)save('last',{s:n,a:+e.target.dataset.a})}),{rootMargin:'-20% 0px -60% 0px'});
  s.ayahs.forEach(y=>{
    const a=y.numberInSurah,key=n+':'+a,box=el('section','ayah');box.id='a'+a;box.dataset.a=a;
    const p=el('p','ar',y.text);p.lang='ar';
    const tools=el('div','tools'),play=el('button',null,'▶ শুনুন'),mark=el('button');
    const paint=()=>{const on=marks.includes(key);mark.textContent=on?'🔖 সংরক্ষিত':'বুকমার্ক';mark.setAttribute('aria-pressed',on)};
    play.onclick=()=>start(n,a);
    mark.onclick=()=>{marks=marks.includes(key)?marks.filter(x=>x!==key):[...marks,key];save('marks',marks);paint()};
    paint();tools.append(el('span',null,'আয়াত '+bn(a)),play,mark);box.append(p,tools);m.append(box);observer.observe(box);
  });
  const nav=el('div','row');
  if(n>1){const b=el('a','grow','← আগের সূরা');b.href='#'+(n-1);nav.append(b)}
  if(n<114){const b=el('a','small','পরের সূরা →');b.href='#'+(n+1);nav.append(b)}
  m.append(nav);
  if(at)$('a'+at)?.scrollIntoView();else scrollTo(0,0);
  highlight();
}

function highlight(){
  document.querySelectorAll('.ayah.on').forEach(e=>e.classList.remove('on'));
  if(cur&&+location.hash.slice(1).split(':')[0]===cur.s)$('a'+cur.a)?.classList.add('on');
}
function start(s,a){
  cur={s,a};$('bar').hidden=false;
  $('now').textContent=`${BN[s-1]} ${bn(a)}`;
  audio.src=AUDIO(surahs[s-1].ayahs[a-1].number);
  audio.play().catch(()=>{$('now').textContent='অডিও শুনতে ইন্টারনেট সংযোগ দিন'});
  highlight();$('a'+a)?.scrollIntoView({block:'center',behavior:'smooth'});
}
function step(d){
  if(!cur)return;
  const a=cur.a+d;
  if(a>=1&&a<=surahs[cur.s-1].ayahs.length)start(cur.s,a);
}
function stop(){audio.pause();cur=null;$('bar').hidden=true}
audio.onended=()=>{if(cur.a<surahs[cur.s-1].ayahs.length)step(1);else{stop();highlight()}};
audio.onplay=()=>$('toggle').textContent='⏸';
audio.onpause=()=>$('toggle').textContent='▶';
audio.onerror=()=>$('now').textContent='অডিও লোড হয়নি, ইন্টারনেট দেখুন';
$('toggle').onclick=()=>audio.paused?audio.play().catch(()=>{}):audio.pause();
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);

function route(){
  observer?.disconnect();
  const h=location.hash.slice(1);
  if(h==='marks')return bookmarks();
  const[s,a]=h.split(':').map(Number);
  if(s>=1&&s<=114)surah(s,a);else home();
}
$('back').onclick=()=>{location.hash=''};
function size(d){fs=Math.min(48,Math.max(22,fs+d));save('fs',fs);document.documentElement.style.setProperty('--fs',fs+'px')}
$('minus').onclick=()=>size(-3);$('plus').onclick=()=>size(3);size(0);

async function init(){
  $('main').replaceChildren(el('p',null,'কুরআন লোড হচ্ছে… প্রথমবার ইন্টারনেট লাগবে।'));
  try{surahs=await getText()}
  catch{
    const b=el('button',null,'আবার চেষ্টা করুন');b.onclick=init;
    $('main').replaceChildren(el('p',null,'লোড করা যায়নি। ইন্টারনেট সংযোগ দিন।'),b);return;
  }
  addEventListener('hashchange',route);route();
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
init();
