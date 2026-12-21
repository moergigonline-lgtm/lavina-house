const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const en=document.documentElement.lang==='en',T=(a,e)=>en?e:a,base=en?'/lavina-house/en':'/lavina-house';
const money=n=>T(`${n} د.ل`,`${n} LYD`);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const uuid=()=>crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));
const store={get(k,s=localStorage){try{return JSON.parse(s.getItem(k));}catch{return null;}},set(k,v,s=localStorage){try{s.setItem(k,JSON.stringify(v));}catch{}}};
async function api(path,body){
 let r,j;
 try{r=await fetch('/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lang:T('ar','en'),...body})}:{});j=await r.json();}
 catch{throw new Error(T('ما فيش اتصال. راجعوا النت وجرّبوا مرة ثانية.','No connection. Check your internet and try again.'));}
 if(!r.ok)throw Object.assign(new Error(j.error?.[T('ar','en')]||T('صار خطأ، جرّبوا مرة ثانية.','Something went wrong. Please try again.')),{code:j.error?.code});
 return j;
}

/* Sunset at the corniche, worked out from the date (NOAA formula). Libya is UTC+2 all year. */
export function sun(date){
 const R=Math.PI/180,lat=32.89,lon=13.12,[y,m,d]=date.split('-').map(Number);
 const J=Math.floor(Date.UTC(y,m-1,d)/864e5)-10957-0.5+0.5,M=(357.5291+.98560028*(J-lon/360))%360;
 const C=1.9148*Math.sin(M*R)+.02*Math.sin(2*M*R)+.0003*Math.sin(3*M*R),L=(M+C+282.9372)%360;
 const noon=J-lon/360+.0053*Math.sin(M*R)-.0069*Math.sin(2*L*R),dec=Math.asin(Math.sin(L*R)*Math.sin(23.44*R));
 const w=Math.acos((Math.sin(-.833*R)-Math.sin(lat*R)*Math.sin(dec))/(Math.cos(lat*R)*Math.cos(dec)))/R/360;
 const mins=x=>Math.round(((x-J)*24+12+2)*60);
 return {rise:mins(noon-w),set:mins(noon+w)};
}
const hhmm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const libya=()=>new Date(Date.now()+72e5),today=()=>libya().toISOString().slice(0,10),nowMins=()=>libya().getUTCHours()*60+libya().getUTCMinutes();

// A visitor who picked a language gets it again next time, on the same page.
const tongue=$('.tongue'),otherTongue=$(`link[hreflang="${T('en','ar')}"]`);
if(tongue){
 tongue.onclick=()=>store.set('lv-lang',T('en','ar'));
 if(otherTongue&&store.get('lv-lang')===T('en','ar')&&!document.referrer.startsWith(location.origin))location.replace(tongue.pathname+location.search+location.hash);
}
const review=document.body.dataset.review,visited=v=>store.set('lv-visit',{at:Date.now(),...v});

const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const burger=$('.burger');
if(burger){
 const top=$('.top'),set=o=>{top.classList.toggle('open',o);burger.setAttribute('aria-expanded',o);};
 burger.onclick=()=>set(!top.classList.contains('open'));
 addEventListener('click',e=>{if(!e.target.closest('.top')||e.target.closest('.top nav a'))set(false);});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&top.classList.contains('open')){set(false);burger.focus();}});
}

/* The film is only fetched when the visitor allows motion and is not saving data. The still underneath is the fallback. */
const film=$('[data-film]');
if(film&&!calm&&!navigator.connection?.saveData){
 film.src=`/lavina-house/assets/hero${innerWidth<innerHeight?'-tall':''}.mp4`;film.onplaying=()=>film.classList.add('on');film.play().catch(()=>{});
 new IntersectionObserver(([e])=>e.isIntersecting?film.play().catch(()=>{}):film.pause()).observe(film);
}

/* Headlines arrive word by word, as they come into view. */
if(!calm){
 const seen=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');seen.unobserve(e.target);}}),{rootMargin:'0px 0px -8%'});
 $$('[data-words]').forEach(h=>{
  let n=0;[...h.childNodes].forEach(c=>{
   if(c.nodeType===3)c.replaceWith(...c.textContent.split(/(\s+)/).map(w=>{if(!w.trim())return w;const s=document.createElement('span');s.textContent=w;s.style.setProperty('--i',n++);return s;}));
   else if(c.nodeType===1)c.style.setProperty('--i',n++);});
  h.classList.add('words');seen.observe(h);});
}

const track=$('.slides');
if(track){
 const step=d=>track.scrollBy({left:d*Math.abs(track.children[1].offsetLeft-track.children[0].offsetLeft)*(en?1:-1),behavior:calm?'auto':'smooth'});
 const [prev,next]=$$('.arrows button');prev.onclick=()=>step(-1);next.onclick=()=>step(1);
 const line=$('.arrows i'),mark=()=>{const room=track.scrollWidth-track.clientWidth,p=room>4?Math.abs(track.scrollLeft)/room:0;line.style.setProperty('--p',p);prev.disabled=p<.02;next.disabled=room<=4||p>.98;};
 track.addEventListener('scroll',mark,{passive:true});addEventListener('resize',mark);mark();
}

// The thin line under the house dishes shows how far along you are.
const run=$('.run');
if(run){const ul=run.previousElementSibling,mark=()=>{const room=ul.scrollWidth-ul.clientWidth;run.style.setProperty('--p',room>4?Math.abs(ul.scrollLeft)/room:0);};ul.addEventListener('scroll',mark,{passive:true});mark();}

// Guest reviews: one photo at a time. Swipe it, or press a bar.
const wall=$('.wall'),pips=$$('.pips button');
if(pips.length){
 const at=()=>Math.round(Math.abs(wall.scrollLeft)/wall.clientWidth),show=()=>pips.forEach((p,i)=>i===at()?p.setAttribute('aria-current','true'):p.removeAttribute('aria-current'));
 pips.forEach((p,i)=>p.onclick=()=>wall.scrollTo({left:i*wall.clientWidth*(en?1:-1),behavior:calm?'auto':'smooth'}));
 wall.addEventListener('scroll',show,{passive:true});addEventListener('resize',show);show();
}

/* Menu and basket */
const rows=$$('.item');
if(rows.length){
 const cat=new Map();
 rows.forEach(r=>{const o=r.dataset.options?JSON.parse(r.dataset.options):null,name=$('b',r).textContent;
  if(o)o.forEach(x=>cat.set(`${r.id}~${x.id}`,{n:`${name}، ${x.n}`.replace('، ',T('، ',', ')),short:x.n,p:x.p,r}));
  else if(r.dataset.price)cat.set(r.id,{n:name,p:+r.dataset.price,r});});
 const saved=store.get('lv-basket');let cart=saved&&Date.now()-saved.at<6*36e5?saved.c:{},key=uuid(),open=true;
 const table=new URLSearchParams(location.search).get('t');if(/^\d{1,3}$/.test(table||''))store.set('lv-table',+table,sessionStorage);
 const lines=()=>Object.entries(cart).filter(([id])=>cat.has(id)&&!cat.get(id).out),total=()=>lines().reduce((s,[id,q])=>s+cat.get(id).p*q,0),count=()=>lines().reduce((s,[,q])=>s+q,0);
 const bar=$('.bar'),sheet=$('#basket'),dish=$('#dish');
 function draw(){
  store.set('lv-basket',{at:Date.now(),c:cart});
  const n=count();bar.classList.toggle('up',n>0);
  bar.innerHTML=`<span class="pp">${lines().slice(-3).map(([id])=>`<img src="/lavina-house/assets/m/${cat.get(id).r.id}.webp" width="44" height="44" alt="">`).join('')}</span><span class="bt"><b>${T('طلبكم','Your order')}</b><small>${plates(n)}</small></span><strong>${money(total())}</strong><i aria-hidden="true">${T('←','→')}</i>`;
  const by=new Map();lines().forEach(([id,q])=>{const r=cat.get(id).r;by.set(r,(by.get(r)||0)+q);});
  rows.forEach(r=>{const b=$('.add',r),q=by.get(r);if(!b)return;b.classList.toggle('on',!!q);b.textContent=q||'+';});
  if(sheet.open)drawSheet();
 }
 const plates=n=>T(n===1?'طبق واحد':n===2?'طبقين':n<11?`${n} أطباق`:`${n} طبق`,n===1?'1 dish':`${n} dishes`);
 // A picked plate flies down into the order bar.
 const fly=img=>{
  if(calm||!img||!img.complete)return;
  const a=img.getBoundingClientRect(),t=bar.getBoundingClientRect(),z=Math.min(a.width,a.height),e=img.cloneNode();e.className='fly';
  Object.assign(e.style,{left:a.left+'px',top:a.top+'px',width:z+'px',height:z+'px'});document.body.append(e);
  const x=(en?t.left+16:t.right-60)-a.left,y=innerHeight-70-a.top,end=()=>e.remove();
  e.animate([{transform:'none',opacity:1},{transform:`translate(${x}px,${y}px) scale(${44/z})`,opacity:.5}],{duration:480,easing:'cubic-bezier(.5,0,.2,1)'}).finished.then(end,end);};
 const change=(id,d)=>{cart[id]=Math.min(30,(cart[id]||0)+d);if(cart[id]<=0)delete cart[id];key=uuid();draw();};
 const qty=(id,q)=>`<div class="qty"><button type="button" data-d="-1" data-id="${id}" aria-label="${T('نقّصوا','Less')}">−</button><span>${q}</span><button type="button" data-d="1" data-id="${id}" aria-label="${T('زيدوا','More')}">+</button></div>`;
 function drawSheet(){
  $('.lines',sheet).innerHTML=lines().map(([id,q],i)=>`<div class="line" style="--i:${i}"><img src="/lavina-house/assets/m/${cat.get(id).r.id}.webp" width="64" height="64" alt=""><span>${esc(cat.get(id).n)}<em>${money(cat.get(id).p*q)}</em></span>${qty(id,q)}</div>`).join('');
  const sum=$('[data-total]',sheet),was=sum.textContent;sum.textContent=money(total());
  if(was&&was!==sum.textContent&&!calm)sum.animate([{transform:'scale(1.14)'},{transform:'none'}],{duration:220,easing:'ease-out'});
  if(!count())sheet.close();
 }
 let favs=store.get('lv-fav')||[];const heart=$('.heart',dish);
 heart.onclick=()=>{const id=cur.id,on=!favs.includes(id);favs=on?[id,...favs]:favs.filter(x=>x!==id);store.set('lv-fav',favs);heart.setAttribute('aria-pressed',on);mine();};
 // One dish fills the screen. Swipe sideways for the next one in the same section; back, the cross or a pull down closes it.
 let cur,n=1,list=[],pos=0;const sl=$('.sl',dish),dir=en?1:-1,slideW=()=>sl.firstElementChild?.offsetWidth||1;
 const opts=r=>r.dataset.options?JSON.parse(r.dataset.options):[];
 const chosen=()=>cur.dataset.options?$(`[name="o-${cur.id}"]:checked`,dish)?.value:cur.id,paint=()=>{
  const id=chosen(),c=cat.get(id),go=$('.buy .btn',dish);$('.qty span',dish).textContent=n;$('.buy',dish).classList.toggle('off',!cat.has(id)||!open||cur.classList.contains('out'));
  if(c)go.innerHTML=`<span>${T('ضيفوا للطلب','Add to order')}</span><span>${money(c.p*n)}</span>`;
  $('.ct',dish).textContent=list.length>1?`${pos+1} ${T('من','of')} ${list.length}`:'';$('#dish-t').textContent=$('b',cur).textContent;heart.setAttribute('aria-pressed',favs.includes(cur.id));
  $('.pv',dish).disabled=!pos;$('.nx',dish).disabled=pos===list.length-1;};
 const slide=r=>{
  const id=r.id,o=opts(r).filter(x=>!cat.get(`${id}~${x.id}`).out),d=$('p',r),own='real' in r.dataset,txt=d&&d.textContent!==opts(r).map(x=>x.n).join(T('، ',', '))?d.textContent:'';
  return `<div class="s"><div class="shot"><img src="/lavina-house/assets/m/${id}${own?'-l':''}.webp" width="1000" height="1000" loading="lazy" alt="">${own?'':`<small>${T('صورة توضيحية','Illustrative photo')}</small>`}</div><div class="tx"><h3>${esc($('b',r).textContent)}</h3><p class="alt" lang="${T('en','ar')}" dir="${T('ltr','rtl')}">${esc(r.dataset.alt)}</p>${txt?`<p class="desc">${esc(txt)}</p>`:''}${o.length?`<div class="opts">${o.map((x,i)=>`<label><input type="radio" name="o-${id}" value="${id}~${x.id}" ${i?'':'checked'}><span>${esc(x.n)}</span><span>${money(cat.get(`${id}~${x.id}`).p)}</span></label>`).join('')}</div>`:`<p class="cost">${esc($('.pr',r).textContent)}</p>`}</div></div>`;};
 const mark=()=>[...sl.children].forEach((e,i)=>{e.classList.toggle('on',i===pos);e.inert=i!==pos;if(Math.abs(i-pos)<3)$('img',e).loading='eager';});
 function show(r){
  list=$$('.item',r.closest('.group')).filter(x=>!x.hidden);if(!list.includes(r))list=[r];pos=list.indexOf(r);cur=r;n=1;sl.innerHTML=list.map(slide).join('');
  if(!dish.open){dish.showModal();if(!history.state?.dish)history.pushState({dish:1},'');}
  sl.scrollTo({left:dir*pos*slideW(),behavior:'instant'});mark();paint();
 }
 sl.addEventListener('scroll',()=>{const k=Math.round(Math.abs(sl.scrollLeft)/slideW());if(k!==pos&&list[k]){pos=k;cur=list[k];n=1;mark();paint();}},{passive:true});
 const step=d=>sl.scrollTo({left:dir*Math.max(0,Math.min(list.length-1,pos+d))*slideW(),behavior:calm?'instant':'smooth'});
 $('.nx',dish).onclick=()=>step(1);$('.pv',dish).onclick=()=>step(-1);
 dish.addEventListener('keydown',e=>{if(e.target.type==='radio'||!/^Arrow(Left|Right)$/.test(e.key))return;e.preventDefault();step(e.key==='ArrowRight'?dir:-dir);});
 dish.addEventListener('change',paint);
 // The phone's back button closes the dish, not the menu.
 dish.addEventListener('close',()=>{if(history.state?.dish)history.back();});addEventListener('popstate',()=>leave(dish));
 let from=null;
 dish.addEventListener('touchstart',e=>{from=e.target.closest('.buy,.opts')||$('.s.on',dish)?.scrollTop>0?null:[e.touches[0].clientX,e.touches[0].clientY];},{passive:true});
 dish.addEventListener('touchmove',e=>{if(!from)return;const x=Math.abs(e.touches[0].clientX-from[0]),y=e.touches[0].clientY-from[1];if(x>12&&x>Math.abs(y)){from=null;dish.style.translate='';}else if(y>0)dish.style.translate=`0 ${y*.6}px`;},{passive:true});
 dish.addEventListener('touchend',e=>{if(!from)return;const y=e.changedTouches[0].clientY-from[1];from=null;dish.style.translate='';if(y>110)dish.close();});
 $$('[data-n]',dish).forEach(b=>b.onclick=()=>{n=Math.max(1,Math.min(30,n+ +b.dataset.n));paint();});
 $('.buy .btn',dish).onclick=()=>{fly($('.s.on img',dish));change(chosen(),n);navigator.vibrate?.(8);dish.close();};
 rows.forEach(r=>{const b=$('.add',r);if(b)b.onclick=()=>{if(r.dataset.options)return show(r);fly($('.pic img',r));change(r.id,1);navigator.vibrate?.(8);};r.onclick=e=>{if(!e.target.closest('.add'))show(r);};});
 $$('[data-open]').forEach(a=>a.onclick=e=>{e.preventDefault();show(document.getElementById(a.dataset.open));});
 sheet.addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(b)change(b.dataset.id,+b.dataset.d);});
 // The basket is one sheet with two steps: your dishes, then where and who. The phone's back button goes back one step.
 const steps=$('.slide2',sheet),panes=$$('.pane',steps);let at2=false;
 const goStep=(two,quiet)=>{at2=two;sheet.classList.toggle('two',two);panes[0].inert=two;panes[1].inert=!two;$('.prev',sheet).disabled=!two;$('.err',sheet).textContent='';sheet.setAttribute('aria-labelledby',two?'':'bas-t');if(two)sheet.setAttribute('aria-label',$('h2',panes[1]).textContent);if(!quiet){panes[+two].scrollTop=0;$('h2',panes[+two]).focus({preventScroll:true});}};
 const openSheet=()=>{drawSheet();goStep(false,true);panes[0].scrollTop=0;sheet.classList.add('fresh');setTimeout(()=>sheet.classList.remove('fresh'),900);sheet.showModal();$('h2',panes[0]).focus({preventScroll:true});history.pushState({sheet:1},'');};
 // Sheets leave the way they came.
 const leave=d=>{if(!d.open||d.dataset.out)return;if(calm)return d.close();d.dataset.out=1;const end=()=>{delete d.dataset.out;d.close();a.cancel();},a=d.animate([{transform:'none'},{transform:'translateY(100%)'}],{duration:210,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'});a.finished.then(end,()=>{});};
 if(history.state?.sheet||history.state?.dish)history.replaceState(null,'');
 bar.onclick=openSheet;
 $$('dialog').forEach(d=>{$('.x',d).onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close();};});
 [sheet,dish].forEach(d=>{$('.x',d).onclick=()=>leave(d);d.onclick=e=>{if(e.target===d)leave(d);};});
 sheet.addEventListener('close',()=>{const n=history.state?.sheet;if(n)history.go(-n);});
 addEventListener('popstate',e=>{if(!sheet.open)return;if(e.state?.sheet===1)goStep(false);else if(!e.state?.sheet)leave(sheet);});
 $('.prev',sheet).onclick=()=>history.back();
 let y1=null;const head=$('.btop',sheet);
 head.addEventListener('touchstart',e=>{y1=e.touches[0].clientY;},{passive:true});head.addEventListener('touchmove',e=>{sheet.style.translate=`0 ${Math.max(0,e.touches[0].clientY-y1)}px`;},{passive:true});
 head.addEventListener('touchend',e=>{const y=e.changedTouches[0].clientY-y1;if(y>110)leave(sheet);sheet.style.translate='';});
 const f=$('#order',sheet),me=store.get('lv-me')||{};
 f.name.value=me.name||'';f.phone.value=me.phone||'';f.table_no.value=store.get('lv-table',sessionStorage)||'';
 if(!f.table_no.value&&store.get('lv-kind')==='pickup')f.kind.value='pickup';
 // A scanned table code already says where they sit.
 let seated=!!f.table_no.value;const atTable=$('[data-at]',f),showTable=()=>{const dine=f.kind.value==='dine_in';atTable.hidden=!dine||!seated;$('[data-table]',f).hidden=!dine||seated;$('span',atTable).textContent=T('الطاولة ','Table ')+f.table_no.value;};
 $('button',atTable).onclick=()=>{seated=false;showTable();f.table_no.focus();};
 const kind=()=>{const dine=f.kind.value==='dine_in';showTable();f.table_no.required=dine;f.phone.required=!dine;$('[data-hint]',f).textContent=dine?T('اختياري. يربط الطلب ببطاقتكم.','Optional. Links the order to your card.'):T('نكلّموكم عليه لما يجهز الطلب.','We call this number when the order is ready.');};
 $$('[name=kind]',f).forEach(x=>x.onchange=kind);kind();
 club(f);
 const send=$('[type=submit]',sheet),word=t=>$('.go3',send).textContent=t;
 // On the first step the same button only moves on.
 send.addEventListener('click',e=>{if(at2)return;e.preventDefault();history.pushState({sheet:2},'');goStep(true);});
 f.onsubmit=async e=>{
  e.preventDefault();if(!at2||send.disabled)return;const b=send,err=$('.err',sheet);err.textContent='';b.disabled=true;b.classList.add('busy');word(T('لحظة، نبعتوا فيه','Sending your order'));
  try{
   store.set('lv-me',{name:f.name.value,phone:f.phone.value});
   const o=await api('order',{items:lines().map(([id,qty])=>({id,qty})),kind:f.kind.value,table_no:+f.table_no.value,name:f.name.value,phone:f.phone.value,note:f.note.value,website:f.website.value,request_key:key});
   store.set('lv-last',cart);store.set('lv-kind',f.kind.value);visited({token:o.token});
   cart={};store.set('lv-basket',{at:0,c:{}});b.classList.replace('busy','done');word(T('وصل طلبكم','Order received'));navigator.vibrate?.(12);if(!calm)await new Promise(r=>setTimeout(r,650));location.href=`/lavina-house/o/${o.token}${en?'?en':''}`;
  }catch(x){err.textContent=x.message;b.disabled=false;b.classList.remove('busy');if(x.code==='item')live();}
 };
 // Prices and sold-out dishes come live from the staff screen, so the printed page never goes stale.
 async function live(){
  try{
   const j=await api('menu');open=j.ordering!==false;$('[data-closed]').hidden=open;bar.hidden=!open;
   for(const [id,x] of Object.entries(j.items)){const c=cat.get(id);if(!c)continue;c.out=!x.available;if(x.price)c.p=x.price;
    const mine=[...cat.values()].filter(v=>v.r===c.r),inn=mine.filter(v=>!v.out),lo=Math.min(...inn.map(v=>v.p));
    c.r.classList.toggle('out',!inn.length);
    $('.pr',c.r).textContent=!inn.length?T('خلص اليوم','Sold out'):inn.some(v=>v.p!==lo)?T('من ','from ')+money(lo):money(lo);}
   draw();mine();
  }catch{}
 }
 // What this phone remembers: the last order and the saved dishes. Kept on the phone only.
 const box=$('#mine'),has=id=>cat.has(id)&&!cat.get(id).out;
 function mine(){
  const last=Object.entries(store.get('lv-last')||{}).filter(([id])=>has(id)),love=favs.map(id=>document.getElementById(id)).filter(Boolean),who=(store.get('lv-me')||{}).name;
  box.hidden=!last.length&&!love.length;if(box.hidden)return;
  box.innerHTML=`<div class="ghead"><h2>${last.length?T('مرحبتين بيكم من جديد','Welcome back')+(who?T('، ',', ')+`<bdi>${esc(who)}</bdi>`:''):T('الأطباق اللي حفظتوها','Your saved dishes')}</h2><button class="link" data-forget>${T('انسوا اختياراتي','Forget my choices')}</button></div>
  ${last.length?`<div class="again"><div class="pics">${last.slice(0,4).map(([id])=>`<img src="/lavina-house/assets/m/${cat.get(id).r.id}.webp" width="96" height="96" alt="">`).join('')}</div><p><b>${T('طلبكم الأخير','Your last order')}</b>${last.map(([id,q])=>`${q} × ${esc(cat.get(id).n)}`).join(T(' · ',' · '))}</p><button class="btn" data-again>${T('نفس الطلب','Order it again')} · ${money(last.reduce((t,[id,q])=>t+cat.get(id).p*q,0))}</button></div>`:''}
  ${love.length?`${last.length?`<h3>${T('الأطباق اللي حفظتوها','Your saved dishes')}</h3>`:''}<ul class="love">${love.map(r=>`<li><button data-love="${r.id}"><img src="/lavina-house/assets/m/${r.id}.webp" width="160" height="160" alt=""><b>${esc($('b',r).textContent)}</b><span>${esc($('.pr',r).textContent)}</span></button></li>`).join('')}</ul>`:''}`;
 }
 box.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.love)show(document.getElementById(b.dataset.love));
  else if('again' in b.dataset){cart=Object.fromEntries(Object.entries(store.get('lv-last')).filter(([id])=>has(id)));key=uuid();draw();openSheet();}
  else{['lv-last','lv-fav','lv-me','lv-kind','lv-seat','lv-pick','lv-lang','lv-visit'].forEach(k=>{try{localStorage.removeItem(k);}catch{}});favs=[];f.name.value=f.phone.value='';mine();}
 };
 mine();

 /* The host is a conversation. Guests tap or type at any moment; tables of dishes arrive as replies and stay in the thread.
    The AI answers through /api/host. When it is off or busy, the phone makes the tables by itself. */
 const pd=JSON.parse($('#pick-data').textContent),pk=$('#picker'),log=$('.log',pk),tray=$('.tray',pk),quick=Object.assign(document.createElement('div'),{className:'quick'}),anew=$('.who [data-new]',pk),line=$('.say input',pk);
 const hour=nowMins()/60,early=hour>=5&&hour<12.5;
 let turns=[],shown=[],served=null,next=null,w={},avoid=[],people=null,budget=null,health=false,busy=false,ai=true,round=0;
 const moodOf=id=>pd.moods.find(m=>m.id===id),name=m=>T(m.ar,m.en),FISH=/shrimp|fish|sea|bream|tuna|paella|bianca/;
 const fits=(id,no=w.no||[])=>has(id)&&!((no.includes('fish')||no.includes('veg'))&&FISH.test(id))&&!(no.includes('veg')&&!pd.veg.includes(id)&&!/^(cold|hot|desserts)-/.test(id))&&!(no.includes('spicy')&&pd.spicy.includes(id))&&!(no.includes('red')&&pd.red.includes(id));
 const pool=role=>(role==='drink'?(['breakfast','cafe'].includes(w.mood)?pd.coffee:pd.drink):role==='sweet'?pd.sweet:moodOf(w.mood)[role]).filter(id=>fits(id));
 const shuffle=l=>l.map(x=>[Math.random(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),cost=p=>p.reduce((t,x)=>t+cat.get(x.id).p*x.q,0);
 // "شاي أحمر" and "Red Tea", the way people say it.
 const nice=id=>{const c=cat.get(id);if(!c.short)return c.n;const n=$('b',c.r).textContent;return c.short.toLowerCase().includes(T(n.split(' ')[0],n.split(' ').at(-1)).toLowerCase())?c.short:T(`${n} ${c.short}`,`${c.short} ${n}`);};
 const pic=id=>`/lavina-house/assets/m/${cat.get(id).r.id}.webp`,size=id=>/^(cold|hot)-/.test(id)?'s':/^(starters|salads|soups|desserts)-/.test(id)?'m':'l';
 const starters=()=>early?[[T('فطور لزوز','Breakfast for two'),'breakfast-shakshouka'],[T('فطور عيلة ومعانا صغار','Family breakfast with kids'),'breakfast-lavina-family-breakfast'],[T('قهوة وشي حلو، زوز','Coffee and something sweet for two'),'desserts-san-sebastian'],[T('فطور خفيف، بروحي','A light breakfast, just me'),'breakfast-oatmeal-bowl']]
  :[[T('أول مرة نجوكم، زوز','First visit, two of us'),'seafood-paella'],[T('عيلة ومعانا صغار','Family with kids'),'grill-lavina-family-grill-mix'],[T('تعبانين، اختاروا لنا','We are tired, you choose'),'soups-lentil-soup'],[T('ضيوف ونبوا نبهروهم','Guests to impress'),'seafood-lavina-seafood-mix']];
 // A platter feeds several, so swapping four breakfasts for one sets one, not four.
 const feeds=new Map(pd.moods.flatMap(m=>m.big)),swapQ=(x,to)=>Math.max(1,Math.ceil(x.q*(feeds.get(x.id)||1)/(feeds.get(to)||1)));
 const buzz=()=>navigator.vibrate?.(8);

 // Keeps the newest reply in view with the guest's own message just above it.
 const down=el=>requestAnimationFrame(()=>log.scrollTo({top:Math.max(0,el.offsetTop-(el.previousElementSibling?.className==='me'?el.previousElementSibling.offsetHeight+24:14)),behavior:calm?'auto':'smooth'}));
 const bubble=(text,me)=>{const p=document.createElement('p');p.className=me?'me':'bot';p.textContent=text;log.append(p);down(p);return p;};
 // Two things they might say next, right after the reply. They go when anything is said.
 const chips=l=>{quick.remove();if(!l?.length)return;log.append(quick);quick.innerHTML=l.slice(0,2).map(t=>`<button type="button">${esc(t)}</button>`).join('');};
 // A kind of food is half an answer: how many comes next, on the phone, so the host is only asked once.
 let half='';
 const HOWMANY=T('باهي. كم واحد أنتم؟','Lovely. How many of you?'),counts=()=>[1,2,3,4,5,6,8,10].map(n=>({n,t:n===1?T('أنا بروحي','Just me'):n===2?T('زوز','Two of us'):T(`احني ${n}`,`We are ${n}`)}));
 function hello(){
  half='';round++;turns=[];shown=[];served=next=null;avoid=[];people=budget=null;health=busy=false;ai=true;tray.hidden=true;anew.hidden=true;pk.classList.remove('going');
  w={mood:null,people:null,kids:0,cap:0,total:null,no:[],side:true,drink:true,sweet:false};
  const last=Object.keys(store.get('lv-last')||{}).find(has);
  log.innerHTML='';chips();bubble(T('في شني خاطركم اليوم؟ اختاروا من هنا، ولا اكتبوا لنا شن تبوا.','What are you in the mood for today? Pick one, or just tell me in your own words.'));
  // Mornings open on breakfasts, the rest of the day on kinds of food. The last plate is their own last order, or ours to choose.
  const l=early?starters():[...['grill','sea','italian','light','cafe'].map(m=>[name(moodOf(m)),FACES[m]]),[ANY,'seafood-paella']];if(last)l[l.length-1]=[T('زي آخر مرة','Like last time'),last];
  choices(l.filter(([,id])=>has(id)||cat.has(id)).map(([t,id])=>({t,id})));log.scrollTop=0;
 }
 // Answers to tap, inside the thread: a plate for a kind of food, a number for how many. They go once anything is said.
 const choices=l=>{const d=document.createElement('div');d.className='pickers'+(l[0].n?' count':'');
  d.innerHTML=l.map((x,i)=>`<button type="button" class="${x.n?'num':'tile'}" style="--i:${i}" data-say="${esc(x.t)}"${x.n?` aria-label="${esc(x.t)}"`:''}>${x.id?`<img src="${pic(x.id)}" width="300" height="300" alt="">`:''}<span>${x.n||esc(x.t)}</span></button>`).join('');log.append(d);};
 const ANY=T('اختاروا لنا','You choose for us'),FACES={breakfast:'breakfast-shakshouka~turkish',grill:'grill-lavina-family-grill-mix',sea:'seafood-grilled-sea-bass',italian:'pizza-regina-pizza',light:'sandwiches-grilled-chicken-baguette',cafe:'desserts-san-sebastian'};
 // What the guest said, and the host thinking: one small plate with dishes passing over it.
 function said(text){
  if(!pk.open)pick();$('.pickers',log)?.remove();chips();tray.hidden=true;anew.hidden=false;pk.classList.add('going');bubble(text,1);
 }
 function waiting(){
  const m=moodOf(w.mood)||pd.moods.find(m=>[...turns].some(t=>t.text.includes(name(m)))),l=(m?[FACES[m.id],...shuffle(m.main)]:shuffle(Object.values(FACES))).filter(has).slice(0,4),d=document.createElement('div');
  d.className='wait';d.innerHTML=`<span class="pass">${l.map((id,n)=>`<img src="${pic(id)}" width="120" height="120" alt="" style="--i:${n}">`).join('')}</span>${T('نشوفوا لكم…','One moment…')}`;log.append(d);down(d);return d;
 }
 const order={l:0,m:1,s:2},tidy=p=>p.sort((a,b)=>order[size(a.id)]-order[size(b.id)]);
 // Draws one table inside the thread. The same one is redrawn when a plate changes.
 function put(o){
  tidy(o.plan);
  o.el.innerHTML=`<header><h3>${esc(o.title)}</h3><button type="button" class="x" data-share aria-label="${T('ابعتوه لصاحبكم','Send to a friend')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8 12 3.5 16.5 8M5 13v6.5h14V13"/></svg></button></header>
  ${[...(health?[T('عندكم حساسية أو نظام أكل خاص؟ خبّروا فريق الصالة قبل الطلب. الاقتراح ما يضمنش خلو أي طبق من مكوّن معيّن.','Allergy or special diet? Please tell our team before you order. This suggestion does not guarantee any dish is free of an ingredient.')]:[]),...o.notes].map(n=>`<p class="note">${n}</p>`).join('')}
  <div class="plates">${o.plan.map((x,n)=>`<button type="button" class="pl ${x.fresh?'new':''}" style="--i:${n}" data-i="${n}"><span class="ph"><img src="${pic(x.id)}" width="200" height="200" alt="">${x.q>1?`<i>${x.q}</i>`:''}</span><b>${esc(nice(x.id))}</b></button>`).join('')}</div>
  <div class="act">${open?`<button class="btn hot take" type="button"${o.plan.length?'':' disabled'}><span>${T('نبوا هذا','We’ll take it')}</span><span data-sum>${money(cost(o.plan))}</span></button>`:`<p data-sum>${money(cost(o.plan))}</p>`}<button class="btn flip" type="button">${T('خيار ثاني','Another option')}</button></div>`;
  o.plan.forEach(x=>delete x.fresh);
 }
 // The host replies with a table.
 function serve(o){
  $('.card.last',log)?.classList.remove('last');const b=o.say&&bubble(o.say);o.el=document.createElement('article');o.el.className='card last';o.el.o=o;log.append(o.el);put(o);shown.push(o);served=o;chips(o.replies);down(b||o.el);ahead();
 }

 const wire=p=>p.map(x=>({id:x.id,q:x.q}));
 const ask=(text,x={})=>api('host',{turns:[...turns,{me:true,text}].slice(-10),people,avoid,budget,table:wire(served?.plan||[]),liked:[...new Set([...Object.keys(store.get('lv-last')||{}),...[...cat.keys()].filter(id=>favs.includes(id.split('~')[0]))])].slice(0,12),...x});
 const KIND={other:T('شي مختلف','Something different'),save:T('خيار أخف','A lighter one'),treat:T('خيار أميز','A special one')};
 const option=(r,kind)=>({title:r.title&&!shown.some(o=>o.title===r.title)?r.title:KIND[kind]||T('اخترنا لكم','Our pick'),say:r.say,plan:r.table.filter(x=>has(x.id)),replies:r.replies,notes:r.over?[T('هذا أقرب مجموع لميزانيتكم، بس فوقها شوية.','This is the closest we got. It is a little over your budget.')]:[]});
 // Another option is made quietly while the guest looks at this one, and only joins the thread when they ask for it.
 const MORE=T('خيار ثاني','Another option'),kindNow=()=>['other','save','treat'][(shown.length-1)%3];
 const make=kind=>ask(MORE,{more:kind,had:[...new Set(shown.flatMap(x=>x.plan.map(y=>y.id)))]}).then(r=>r.by==='ai'?option(r,kind):null).catch(()=>null);
 function ahead(){next=ai&&shown.length<6?{of:served,p:make(kindNow())}:null;}
 async function flip(){
  if(busy)return;said(MORE);busy=true;const mine=++round,kind=kindNow(),d=waiting();let o;
  if(ai)o=await(next?.of===served?next.p:make(kind));else await new Promise(f=>setTimeout(f,calm?0:500));
  if(mine!==round)return;busy=false;next=null;d.remove();
  if(!o?.plan.length)o=another(kind);
  if(!o?.plan.length)return tell(T('ما لقيتش خيار ثاني توا. قولولي شن نبدّل في هذا.','I could not find another one just now. Tell me what to change in this one.'),[T('خلوها أرخص','Make it cheaper'),T('زيدوا حلو','Add dessert')]);
  turns.push({me:true,text:MORE},{me:false,text:o.say});serve(o);
 }
 const tell=(text,l)=>{bubble(text);chips(l);};

 /* Without the AI */
 function deal(a,thrifty){
  const p=[],add=(role,n,kinds)=>{let l=pool(role);if(thrifty)l=l.sort((x,y)=>cat.get(x).p-cat.get(y).p).slice(0,Math.max(3,l.length/3));l=shuffle(l).slice(0,kinds);for(let i=0;l.length&&i<n;i++){const id=l[i%l.length],x=p.find(y=>y.id===id);if(x)x.q++;else p.push({id,q:1,role});}};
  let left=a.people;
  if(a.kids&&!['breakfast','cafe'].includes(a.mood)&&fits(pd.kids)){p.push({id:pd.kids,q:a.kids,role:'kids'});left-=a.kids;}
  const big=moodOf(a.mood).big.filter(([id,n])=>n<=left&&fits(id));
  if(big.length&&Math.random()<.6){const [id,n]=shuffle(big)[0];p.push({id,q:1,role:'big'});left-=n;}
  // Few kinds, more of each: a table people can take in at a glance.
  add('main',left,p.length?1:a.people>4?3:2);if(a.side)add('side',Math.ceil(a.people/3),2);if(a.drink)add('drink',a.people,2);if(a.sweet&&a.mood!=='cafe')add('sweet',Math.ceil(a.people/2),1);
  return p;
 }
 // Deals a few hundred tables: the first that uses most of the budget wins, otherwise the closest one under it.
 // If the extras do not fit the budget, they come off one by one, and the guest is told.
 function arrange(){
  const notes=[],left=[];
  if(!moodOf(w.mood).main.some(id=>fits(id))){const m=moodOf('italian');notes.push(T(`ما فيش ${name(moodOf(w.mood))} تناسب اختياركم، رتّبناها ${name(m)}.`,`No ${name(moodOf(w.mood)).toLowerCase()} fits that, so we went with ${name(m).toLowerCase()}.`));w.mood='italian';}
  const a={...w},cap=a.cap*a.people;let best,low;
  for(;;){
   best=low=null;
   for(let i=0;i<300;i++){const p=deal(a,i>=150),c=cost(p);if(!low||c<cost(low))low=p;if(!cap){best=p;break;}if(c<=cap&&(!best||c>cost(best)))best=p;if(best&&cost(best)>=cap*.8)break;}
   const drop=!best&&['sweet','side','drink'].find(k=>a[k]);if(!drop)break;
   a[drop]=false;left.push(drop);
  }
  if(!best)notes.push(T('هذا أقل مجموع لقيناه لاختياراتكم، وفوق ميزانيتكم.','This is the lowest total we found for those choices. It is over your budget.'));
  else if(left.length)notes.push(T('باش نبقوا في ميزانيتكم، خلّيناها من غير ','To stay in your budget we left out ')+left.map(k=>({sweet:T('حلو','dessert'),side:T('مقبلات','starters'),drink:T('مشروبات','drinks')})[k]).join(T(' و',' and '))+'.');
  return {title:name(moodOf(w.mood)),say:T('فيها شي للكل. اضغطوا على أي طبق تبدّلوه.','Something for everyone. Tap any plate to change it.'),plan:best||low,notes,replies:[T('خلوها أرخص','Cheaper'),w.sweet?T('بدون حلو','No dessert'):T('زيدوا حلو','Add dessert')]};
 }
 function another(kind){
  if(!w.mood||!w.people)return null;const keep={...w},each=cost(shown[0].plan)/w.people;
  if(kind==='save')w.cap=Math.max(10,Math.floor(each*.75));
  else{const l=(['breakfast','cafe'].includes(w.mood)?[w.mood]:['grill','sea','italian']).filter(m=>moodOf(m).main.some(id=>fits(id)));w.mood=shuffle(l.filter(m=>m!==w.mood))[0]||w.mood;if(kind==='treat'){w.sweet=true;}}
  const o=arrange();w=keep;return o;
 }
 // Returns an option, or a question with its answers.
 function alone(r,plan){
  // Not a word about food or people: say so, and leave the table as it is.
  if(!['mood','people','kids','side','drink','sweet','each','total','change','allergy'].some(k=>r[k]!==null&&r[k]!==undefined&&r[k]!==false&&r[k]!=='')&&!r.no?.length&&!w.any)return {ask:T('هذي ما فهمتهاش مليح. قولولي كم واحد أنتم وشن خاطركم، زي: احني أربعة ونبوا مشاوي.','I did not quite catch that. Tell me how many you are and what you feel like, for example: four of us, grill.'),replies:plan?[T('خلوها أرخص','Make it cheaper'),T('زيدوا حلو','Add dessert')]:[T('زوز، مشاوي','Two of us, grill'),T('احني 4، بحريات','We are 4, seafood')]};
  for(const k of ['mood','people','side','drink','sweet'])if(r[k]!==null)w[k]=r[k];
  w.people??=people;if(r.kids!==null)w.kids=Math.min(r.kids,w.people??20);else if(w.people&&w.kids>=w.people)w.kids=0;
  w.no=[...new Set([...w.no,...r.no])];
  if(r.each){w.cap=r.each;w.total=null;}else if(r.total)w.total=r.total;
  if(w.total&&w.people){w.cap=Math.floor(w.total/w.people);w.total=null;}
  if(plan?.length&&w.people&&['cheaper','richer'].includes(r.change)){const each=cost(plan)/w.people;w.cap=r.change==='cheaper'?Math.max(10,Math.floor(each*.75)):Math.ceil(each*1.4);}
  people=w.people;
  if(!w.people)return {ask:HOWMANY,pick:counts()};
  if(!w.mood&&w.any)w.mood=shuffle(['grill','sea','italian'].filter(m=>moodOf(m).main.some(id=>fits(id))))[0]||null;
  if(!w.mood)return {ask:T('وفي شني خاطركم؟','And what are you in the mood for?'),pick:pd.moods.filter(m=>(m.id!=='breakfast'||early)&&m.main.some(id=>fits(id))).map(m=>({t:name(m),id:fits(FACES[m.id])?FACES[m.id]:m.main.find(id=>fits(id))}))};
  return arrange();
 }

 async function hear(text){
  text=text.trim();if(!text||busy)return;said(text);
  if(half){text=half+T('، ',', ')+text;half='';}
  const mine=++round,plan=served?.plan;busy=true;next=null;
  const sent=ask(text);turns.push({me:true,text});const d=waiting();
  let r,bad;try{r=await sent;}catch(e){bad=e.message;}
  if(mine!==round)return;busy=false;d.remove();
  if(bad){turns.pop();return tell(bad,[text]);}
  let o;ai=r.by==='ai';
  // Asked about something else, the AI often sends the same table back: the words are the whole answer then.
  const key=p=>p.map(x=>x.id+x.q).sort().join();
  if(ai){health||=r.health;avoid=r.avoid;people=r.people||people;budget=r.budget||budget;o=option(r);if(!o.plan.length||plan&&key(plan)===key(o.plan))o={ask:r.say,replies:r.replies};}
  else{health||=r.words.allergy;o=alone(r.words,plan);}
  turns.push({me:false,text:o.ask||o.say});
  // A question, or an answer about something else. The last table stays where it is in the thread.
  if(o.ask){tell(o.ask,o.replies);if(o.pick)choices(o.pick);return;}
  if(plan)o.plan.forEach(x=>x.fresh=!plan.some(y=>y.id===x.id));
  serve(o);
 }
 function pick(){if(!log.children.length)hello();if(!pk.open)pk.showModal();}

 /* Tap a plate: how many, take it off, or put something else there */
 let at=0;
 async function plate(i){
  at=i;const o=served,x=o.plan[i],c=cat.get(x.id),mine=round,key=x.id;
  tray.innerHTML=`<div class="hd"><div><h3>${esc(nice(x.id))}</h3><p>${money(c.p*x.q)}${x.why?T('، ',', ')+esc(x.why):''}</p></div><button type="button" class="x" data-shut aria-label="${T('إغلاق','Close')}">×</button></div>
  <div class="alts"><p>${T('بدّلوه بواحد من هذوما','Put one of these instead')}</p><div aria-live="polite">${'<span class="pl"><span class="ph blank"></span></span>'.repeat(3)}</div></div>
  <div class="more"><div class="qty"><button type="button" data-q="-1" aria-label="${T('نقّصوا','Less')}">−</button><span>${x.q}</span><button type="button" data-q="1" aria-label="${T('زيدوا','More')}">+</button></div><button type="button" class="send" data-off>${T('شيلوه','Take it off')}</button></div>`;
  tray.hidden=false;$('[data-shut]',tray).focus({preventScroll:true});
  o.swaps??={};let l=o.swaps[key];
  if(!l){
   if(ai)try{l=(await ask(T(`بدّلوا ${nice(key)}`,`Swap the ${nice(key)}`),{swap:key})).swaps;}catch{}
   if(!l?.length&&x.role&&w.mood)l=shuffle(pool(['big','kids'].includes(x.role)?'main':x.role).filter(id=>!o.plan.some(y=>y.id===id))).slice(0,3).map(id=>({id}));
   o.swaps[key]=l=(l||[]).filter(y=>has(y.id));
  }
  if(mine!==round||tray.hidden||served!==o||o.plan[at]!==x)return;
  const box=$('.alts',tray);box.hidden=!l.length;
  $('div',box).innerHTML=l.map((y,k)=>{const d=cat.get(y.id).p*swapQ(x,y.id)-c.p*x.q;return `<button type="button" class="pl" style="--i:${k}" data-to="${y.id}"><span class="ph"><img src="${pic(y.id)}" width="200" height="200" alt=""></span><b>${esc(nice(y.id))}</b><small>${d?T(`${money(Math.abs(d))} ${d>0?'زيادة':'أقل'}`,`${money(Math.abs(d))} ${d>0?'more':'less'}`):T('نفس السعر','Same price')}</small></button>`;}).join('');
 }
 tray.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset,o=served,x=o.plan[at];
  if('shut' in d)tray.hidden=true;
  else if('off' in d){o.plan.splice(at,1);tray.hidden=true;put(o);}
  else if(d.q){x.q=Math.max(1,Math.min(30,x.q+ +d.q));$('.qty span',tray).textContent=x.q;$('.hd p',tray).textContent=money(cat.get(x.id).p*x.q);put(o);}
  else if(d.to){const y=o.plan.find(z=>z.id===d.to),q=swapQ(x,d.to);if(y){y.q+=q;o.plan.splice(at,1);}else{x.q=q;x.id=d.to;x.fresh=true;delete x.why;}o.title=T('على ذوقكم','Made your way');buzz();tray.hidden=true;put(o);}
 };
 const shut=()=>{const on=!tray.hidden;tray.hidden=true;return on;};
 pk.addEventListener('cancel',e=>{if(shut())e.preventDefault();});
 // A tap outside the open sheet only closes the sheet.
 pk.addEventListener('click',e=>{if(!tray.hidden&&!e.target.closest('.tray')){e.stopPropagation();e.preventDefault();shut();}},true);
 // The phone keyboard covers the bottom of the page: keep the box just above it.
 const vv=window.visualViewport,fit=()=>{const up=pk.open&&innerHeight-vv.height>120;pk.style.cssText=up?`height:${vv.height}px;max-height:none;margin:0 auto;top:${vv.offsetTop}px;bottom:auto`:'';if(up)log.scrollTop=log.scrollHeight;};
 if(vv){vv.addEventListener('resize',fit);vv.addEventListener('scroll',fit);pk.addEventListener('close',fit);}

 const wide=matchMedia('(hover:hover)').matches;
 $$('.say').forEach(x=>x.onsubmit=e=>{e.preventDefault();const t=x.text.value;if(busy||!t.trim())return;x.reset();if(!wide)x.text.blur();hear(t);if(wide)line.focus();});
 const first=$('.ask-us .quick');first.innerHTML=starters().map(([t])=>`<button type="button">${t}</button>`).join('');
 first.onclick=e=>{const b=e.target.closest('button');if(b){hello();hear(b.textContent);}};
 anew.onclick=()=>{hello();if(wide)line.focus();};
 quick.onclick=e=>{const b=e.target.closest('button');if(b)hear(b.textContent);};
 log.onclick=e=>{
  const b=e.target.closest('button');if(!b||busy&&!b.dataset.i)return;const c=b.closest('.card');if(c)served=c.o;
  if(b.dataset.say){const t=b.dataset.say;if(t===ANY)w.any=true;if(!half&&!turns.length&&(t===ANY||pd.moods.some(m=>name(m)===t))){said(t);half=t;bubble(HOWMANY);choices(counts());}else hear(t);}
  else if(b.dataset.i)plate(+b.dataset.i);
  else if(b.matches('.flip'))flip();
  else if(b.matches('.take')){served.plan.forEach(x=>{if(has(x.id))cart[x.id]=Math.min(30,(cart[x.id]||0)+x.q);});key=uuid();buzz();draw();pk.close();openSheet();}
  else if('share' in b.dataset){
   const url=`${location.origin}${base}/menu/?set=${served.plan.map(x=>x.id+'.'+x.q).join(',')}`,text=T('شن رايكم في هذا من لافينا هاوس؟','How about this at Lavina House?');
   if(navigator.share)navigator.share({text,url}).catch(()=>{});else window.open('https://wa.me/?text='+encodeURIComponent(text+' '+url),'_blank','noopener');
  }
 };
 // An option someone sent: shown first, never dropped straight into the basket.
 const sent=(new URLSearchParams(location.search).get('set')||'').split(',').slice(0,30).map(x=>/^([\w~-]+)\.(\d{1,2})$/.exec(x)).filter(m=>m&&has(m[1])&&+m[2]>0).map(m=>({id:m[1],q:Math.min(30,+m[2])}));
 if(sent.length){hello();$('.pickers',log).remove();log.innerHTML='';anew.hidden=false;ai=false;const say=T('هذا وصلكم من صاحبكم. خلوه هكي، ولا قولولي شن نبدّل.','Your friend sent you this. Keep it as it is, or tell me what to change.');turns=[{me:false,text:say}];serve({title:T('وصلتكم من صاحبكم','From your friend'),say,plan:sent,notes:[],replies:[T('خلوها أرخص','Make it cheaper'),T('زيدوا حلو','Add dessert')]});ai=true;pk.showModal();}
 draw();live();
 setInterval(()=>document.hidden||live(),60000);
 const norm=s=>s.toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[ًٌٍَُِّْ]/g,'');
 const hay=new Map(rows.map(r=>[r,norm(r.textContent+' '+(r.dataset.options||'')+' '+r.dataset.alt+' '+r.closest('.sec').dataset.name)]));
 // Every section on one long page. The photo chips follow the scroll; search looks through everything.
 const nav=$('.tabs'),tabs=$$('.tabs .in a'),strip=$('.tabs .in'),groups=$$('.group'),find=$('.find'),look=$('.look'),seek=$('.tabs input');let on=groups[0];
 const top=()=>scrollTo({top:$('.cover').offsetHeight,behavior:'instant'});
 const seeking=yes=>{seek.hidden=!yes;strip.hidden=yes;look.setAttribute('aria-expanded',yes);look.setAttribute('aria-label',yes?T('إغلاق البحث','Close search'):T('البحث في المنيو','Search the menu'));};
 look.onclick=()=>{const yes=seek.hidden;seeking(yes);if(yes)return seek.focus();if(find.value){find.value='';search();top();}look.focus();};
 seek.oninput=()=>{find.value=seek.value;search();top();};
 const tab=()=>tabs.forEach(t=>{
  if(t.hash!=='#'+on.id)return t.removeAttribute('aria-current');if(t.hasAttribute('aria-current'))return;
  t.setAttribute('aria-current','true');const a=t.getBoundingClientRect(),b=strip.getBoundingClientRect();strip.scrollBy({left:a.left+a.width/2-b.left-b.width/2,behavior:calm?'instant':'smooth'});});
 const spy=()=>{if(find.value)return;const g=groups.filter(x=>x.getBoundingClientRect().top<180).at(-1)||groups[0];if(g!==on){on=g;tab();}};
 const search=()=>{
  const q=norm(find.value).split(/\s+/).filter(Boolean),any=!!q.length;$('.house').hidden=any;if(seek.value!==find.value)seek.value=find.value;if(any)seeking(true);
  rows.forEach(r=>r.hidden=!q.every(w=>hay.get(r).includes(w)));
  $$('.sec').forEach(s=>s.hidden=!$('.item:not([hidden])',s));groups.forEach(g=>g.hidden=!$('.sec:not([hidden])',g));
  $('.none').hidden=rows.some(r=>!r.hidden);document.body.classList.toggle('finding',any);
  if(any)tabs.forEach(t=>t.removeAttribute('aria-current'));else tab();
 };
 find.oninput=search;
 let was=scrollY;
 function go(hash,glide){
  if(hash==='#pick')return pick();
  const t=hash.length>1&&document.getElementById(hash.slice(1)),g=t&&t.closest('.group');if(!g)return;
  if(find.value){find.value='';search();}seeking(false);
  // A short hop down glides; a long one, or one going up, lands at once with the top bar out of the way.
  const far=t.getBoundingClientRect().top;t.scrollIntoView({behavior:glide&&!calm&&far>0&&far<innerHeight*2?'smooth':'instant',block:'start'});was=scrollY;if(was>400)document.body.classList.add('down');spy();if(t.classList.contains('item'))show(t);
 }
 tabs.forEach(a=>a.onclick=e=>{e.preventDefault();history.replaceState(null,'',a.hash);go(a.hash,true);});
 tab();go(location.hash);addEventListener('hashchange',()=>go(location.hash));
 // Scrolling down gives the dishes the whole screen; scrolling up brings the top bar back.
 addEventListener('scroll',()=>{spy();const y=scrollY;if(Math.abs(y-was)<5)return;document.body.classList.toggle('down',y>was&&y>400);was=y;},{passive:true});
 // Room for the floating bar only once the tabs reach the top.
 const stick=()=>nav.classList.toggle('stuck',$('.cover').getBoundingClientRect().bottom<66);addEventListener('scroll',stick,{passive:true});stick();
}

/* Table booking */
/* The Lavina card: the number earns cashback, and a guest without a card can get one without leaving the order. */
function digits(s){return s.replace(/[^\d٠-٩]/g,'').length;}
// The number step inside an order or booking. A number with a card earns by itself; without one, the button opens the card sign-up in a new tab.
function club(f){
 const box=$('.club',f),tel=f.phone,note=$('[data-club]',box),get=$('.cl-get',box),known=new Map();let timer;
 const full=()=>digits(tel.value)>=9;
 const say=c=>{const has=c===true;box.classList.toggle('yes',has);get.hidden=has;note.textContent=has?T('عندكم بطاقة. الكاش باك ينضاف بعد الدفع.','You have a card. Cashback is added after you pay.'):'';};
 const look=async()=>{const p=tel.value.trim();if(!known.has(p)){const c=await api('card',{phone:p}).then(r=>r.card,()=>null);if(c===null)return;known.set(p,c);}if(tel.value.trim()===p)say(known.get(p));};
 tel.addEventListener('input',()=>{clearTimeout(timer);say(null);if(full())timer=setTimeout(look,500);});
 tel.addEventListener('blur',()=>{if(tel.value.trim()&&!full())note.textContent=T('الرقم ناقص. اكتبوه كامل، مثلاً 0912345678.','That number is too short. Write it in full, like 0912345678.');});
 // Back from the sign-up: look again, the card may be there now.
 let went=false;get.addEventListener('click',()=>{went=true;});
 document.addEventListener('visibilitychange',()=>{if(document.hidden||!went||!full())return;went=false;known.delete(tel.value.trim());look();});
 if(full())look();
}

const bf=$('#book-form');
if(bf){
 const cfg=bf.dataset,q=new URLSearchParams(location.search),mins=t=>t.split(':').reduce((h,m)=>h*60+ +m),me=store.get('lv-me')||{};let key=uuid();
 bf.name.value=me.name||'';bf.phone.value=me.phone||'';
 const ahead=n=>new Date(libya().getTime()+n*864e5).toISOString().slice(0,10),seat=store.get('lv-seat')||{};
 if(seat.party)bf.party.value=seat.party;
 const area=q.get('area')||seat.area;if(['terrace','indoor','vip','any'].includes(area))bf.area.value=area;
 const free=day=>{const l=[];for(let m=mins(cfg.from);m<=mins(cfg.to);m+=30)if(day>today()||m>nowMins()+30)l.push(m);return l;};
 const say=(day,o)=>new Date(day+'T12:00:00Z').toLocaleDateString(T('ar-LY-u-nu-latn','en-GB'),{timeZone:'UTC',...o}),part=m=>m<720?0:m<1020?1:2;
 // Too late for today: start on tomorrow.
 const first=free(today()).length?0:1,days=Array.from({length:cfg.days-first},(_,i)=>ahead(i+first)),strip=$('.days',bf);
 const wish=days.includes(q.get('date'))?q.get('date'):days[0];
 strip.innerHTML=days.map(d=>`<label><input type="radio" name="date" value="${d}" ${d===wish?'checked':''} aria-label="${say(d,{weekday:'long',day:'numeric',month:'long'})}"><span><small>${d===today()?T('اليوم','Today'):d===ahead(1)?T('غدوة','Tomorrow'):say(d,{weekday:T('long','short')})}</small><b>${+d.slice(8)}</b><small>${say(d,{month:T('long','short')})}</small></span></label>`).join('');
 const page=b=>strip.scrollBy({left:b*(T(-1,1))*strip.clientWidth,behavior:calm?'auto':'smooth'});
 $$('[data-go]',bf).forEach(b=>b.onclick=()=>page(+b.dataset.go));
 const ends=()=>{const x=Math.abs(strip.scrollLeft);$('[data-go="-1"]',bf).disabled=x<4;$('[data-go="1"]',bf).disabled=x+strip.clientWidth>strip.scrollWidth-4;};strip.onscroll=ends;ends();
 let slot=null,shown=null;const on=$('[data-on]',bf);
 function times(open){
  const day=bf.date.value,list=free(day),set=sun(day).set,has=[0,1,2].map(p=>list.some(m=>part(m)===p));
  // The table worth asking for: seated 15 to 45 minutes before the sun goes down.
  const best=list.find(m=>set-m>=15&&set-m<45);if(!list.includes(slot))slot=null;
  shown=open??shown??part(slot??best??1140);if(!has[shown])shown=has.lastIndexOf(true);
  $$('[data-part]',bf).forEach((b,i)=>{b.disabled=!has[i];b.setAttribute('aria-pressed',i===shown);});
  $('.times',bf).innerHTML=list.filter(m=>part(m)===shown).map(m=>`<label class="${m===best?'sunset':''}"><input type="radio" name="time" value="${hhmm(m)}" ${m===slot?'checked':''}><span>${hhmm(m)}${m===best?`<small>${T('الغروب','Sunset')}</small>`:''}</span></label>`).join('');
  on.hidden=slot===null;
 }
 if(q.get('sunset'))slot=free(wish).find(m=>sun(wish).set-m>=15&&sun(wish).set-m<45)??null;
 times();strip.onchange=()=>times();
 $$('[data-part]',bf).forEach(b=>b.onclick=()=>times(+b.dataset.part));
 const guests=()=>Math.max(1,Math.min(+bf.party.max,Math.round(+bf.party.value)||1));
 $$('[data-g]',bf).forEach(b=>b.onclick=()=>{bf.party.value=guests()+ +b.dataset.g;bf.party.value=guests();});bf.party.onchange=()=>bf.party.value=guests();
 // Two short steps. The phone's own back button goes back one step, not off the page.
 function step(n,move=true){
  $$('[data-step]',bf).forEach(x=>x.hidden=+x.dataset.step!==n);$('.back',bf).hidden=n===1;
  $('[data-title]',bf).textContent=n===1?T('متى تجوا؟','When are you coming?'):T('باسم من؟','Who is it for?');$('[data-count]',bf).textContent=T(`خطوة ${n} من 2`,`Step ${n} of 2`);$$('.stepper i',bf).forEach((x,i)=>x.classList.toggle('on',i<n));
  if(n===2){const p=guests();$('[data-when] span',bf).textContent=`${say(bf.date.value,{weekday:'long',day:'numeric',month:'long'})}، ${hhmm(slot)}، ${T(p===1?'شخص واحد':p===2?'شخصين':p<11?p+' أشخاص':p+' شخص',p===1?'1 guest':p+' guests')}`.replaceAll('،',T('،',','));}
  else times();
  if(move){$('[data-title]',bf).focus({preventScroll:true});scrollTo({top:bf.getBoundingClientRect().top+scrollY-96,behavior:calm?'auto':'smooth'});}
 }
 const forward=()=>{if(slot===null)return;history.pushState({step:2},'');step(2);};
 $('.times',bf).addEventListener('change',e=>{slot=mins(e.target.value);on.hidden=false;});
 // A tap moves on by itself. Arrow keys only choose, then Continue.
 $('.times',bf).addEventListener('click',e=>{if(e.target.matches('input')&&e.detail){slot=mins(e.target.value);setTimeout(forward,calm?0:160);}});
 on.onclick=forward;$$('[data-back]',bf).forEach(b=>b.onclick=()=>history.state?.step===2?history.back():step(1));
 onpopstate=e=>step(e.state?.step===2&&slot!==null?2:1);if(history.state?.step)history.replaceState(null,'');
 bf.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('[data-step="1"] input')){e.preventDefault();e.target.blur();forward();}});
 club(bf);
 bf.onsubmit=async e=>{
  e.preventDefault();const b=$('[type=submit]',bf),err=$('.err',bf);err.textContent='';b.disabled=true;
  try{
   store.set('lv-me',{name:bf.name.value,phone:bf.phone.value});
   const d={...Object.fromEntries(new FormData(bf)),time:hhmm(slot)},r=await api('table',{...d,party:+d.party,request_key:key});
   store.set('lv-seat',{party:+d.party,area:d.area});visited({token:r.token,b:true,at:Date.parse(d.date+'T'+d.time+':00+02:00')});
   location.href=`/lavina-house/o/${r.token}?b${en?'&en':''}`;
  }catch(x){err.textContent=x.message;b.disabled=false;key=uuid();}
 };
}

/* Order or booking status page. One page serves both languages. */
const live=$('#live');
if(live){
 const q=new URLSearchParams(location.search),E=q.has('en'),t=(a,e)=>E?e:a,b=q.has('b'),token=q.get('k')||location.pathname.split('/').filter(Boolean).pop();
 if(E){document.documentElement.lang='en';document.documentElement.dir='ltr';const k=$('.book-now');k.textContent='Book now';k.href='/lavina-house/en/book/';}
 const m=n=>t(`${n} د.ل`,`${n} LYD`);
 // Shown to everyone once the bill is settled, happy or not.
 const rate=()=>`<section class="rate"><h2>${t('كيف كانت زيارتكم؟','How was your visit?')}</h2><p>${t('اكتبوا رأيكم على Google كما هو. يساعد ناس ثانية تختار، ويساعدنا نتحسّنوا.','Tell us on Google, just as it was. It helps other people choose and helps us get better.')}</p><a class="btn hot" data-rate href="${review}" rel="noopener">${t('قيّمونا على Google','Review us on Google')}</a></section>`;
 const tell=`<div class="tell" hidden><button class="btn" type="button">${b?t('خبّرونا لما يتأكد الحجز','Notify me when it is confirmed'):t('خبّرونا لما يجهز الطلب','Notify me when it is ready')}</button><small>${t('إشعار على هذا الجهاز، وبعد زيارتكم نسألوكم على رأيكم مرة وحدة.','A notification on this device, and one request for your opinion after your visit.')}</small></div>`;
 let pushKey=null;
 const b64=k=>btoa(String.fromCharCode(...new Uint8Array(k||[]))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 const wire=()=>{
  const r=$('[data-rate]',live);if(r)r.onclick=()=>visited({token,b,asked:true});
  const n=$('.tell',live);if(!n||!pushKey||Notification.permission==='denied')return;
  n.hidden=false;if(store.get('lv-told')===token&&Notification.permission==='granted'){n.innerHTML=`<p>${t('تمام، نبعتوا لكم إشعار.','Done. We will notify you.')}</p>`;return;}
  $('button',n).onclick=async e=>{
   e.currentTarget.disabled=true;
   try{
    if(await Notification.requestPermission()!=='granted'){n.hidden=true;return;}
    await navigator.serviceWorker.register('/sw.js');const reg=await navigator.serviceWorker.ready;
    let s=await reg.pushManager.getSubscription();if(s&&b64(s.options.applicationServerKey)!==pushKey){await s.unsubscribe();s=null;}
    s||=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pushKey});
    await api('push',{token,booking:b,sub:s.toJSON(),lang:t('ar','en')});store.set('lv-told',token);wire();
   }catch{n.innerHTML=`<p>${t('ما قدرناش نفعّلوا الإشعارات على هذا الجهاز. خلّوا الصفحة مفتوحة، تتحدّث بروحها.','Notifications could not be switched on here. Keep this page open, it updates by itself.')}</p>`;}
  };
 };
 if('serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window)api('push').then(j=>{pushKey=j.key;wire();}).catch(()=>{});
 // The moment it is all for: paid, and the cashback is already on the card.
 const paid=(o,sum)=>`<div class="paid"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24"/><path d="m15 24.500 6.500 6.500L33.500 18"/></svg><h1>${t(`وصل الدفع، شكراً ${esc(o.name)}`,`Paid. Thank you, ${esc(o.name)}`)}</h1>${o.cash?`<p>${o.cash==='done'?t(`انحسبت ${m(sum)} على بطاقتكم، والكاش باك صار فيها.`,`${m(sum)} counted on your card. Your cashback is there now.`):t(`${m(sum)} في الطريق لبطاقتكم.`,`${m(sum)} is on its way to your card.`)}</p><img src="/lavina-house/assets/card-new.webp" width="1000" height="580" alt="${t('بطاقة لافينا هاوس','The Lavina House card')}">`:''}</div>`;
 const order=o=>{
  const flow=[['new',t('وصل الطلب','Received')],['preparing',t('في المطبخ','In the kitchen')],['ready',o.kind==='pickup'?t('جاهز للاستلام','Ready to collect'):t('جاي لطاولتكم','On its way')],['served',t('بالهناء','Enjoy')]],at=flow.findIndex(x=>x[0]===o.status);
  const good=o.paid&&o.status!=='cancelled';
  return `${good?paid(o,o.total)+rate():''}<p>${o.kind==='pickup'?t('استلام من المطعم','Pickup from the restaurant'):t(`الطاولة ${o.table_no}`,`Table ${o.table_no}`)}</p>${good?`<h2>${t('رقم طلبكم','Your order number')}</h2>`:`<h1>${o.status==='cancelled'?t('انلغى الطلب','Order cancelled'):t(`شكراً ${esc(o.name)}، رقم طلبكم`,`Thank you ${esc(o.name)}, your order number`)}</h1>`}<span class="num">${o.number}</span>
  ${o.status==='cancelled'?`<p>${t('كلّموا فريق الصالة لو تحتاجوا مساعدة.','Please speak to our team if you need help.')}</p>`:`<ol class="steps">${flow.map((x,i)=>`<li class="${i<=at?'on':''}">${x[1]}</li>`).join('')}</ol>`}
  ${o.lines.map(l=>`<div class="line"><span>${l.qty} × ${esc(E?l.en:l.ar)}</span><span>${m(l.price*l.qty)}</span></div>`).join('')}<p class="sum" style="margin-top:16px"><span>${t('المجموع','Total')}</span><span>${m(o.total)}</span></p>
  ${good?'':`<p style="margin:18px 0 26px">${t('الدفع في المطعم.','Pay at the restaurant.')}</p>`}${!o.paid&&['new','preparing'].includes(o.status)?tell:''}<a class="btn" href="${E?'/lavina-house/en':'/lavina-house'}/menu/">${t('زيدوا طلب ثاني','Order something else')}</a>`;
 };
 const booking=o=>{
  const when=new Date(o.start_at).toLocaleString(E?'en-GB':'ar-LY-u-nu-latn',{timeZone:'Africa/Tripoli',weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',hour12:false});
  const s={requested:[t('وصلنا طلب الحجز','We have your request'),t('فريقنا يأكد لكم الطاولة. خلّوا هذه الصفحة عندكم، الحالة تتحدّث فيها.','Our team will confirm your table. Keep this page: it updates by itself.')],confirmed:[t('طاولتكم محجوزة','Your table is booked'),t('نستنوا فيكم.','See you then.')],arrived:[t('مرحبتين بيكم','Welcome'),''],done:[t('شكراً لزيارتكم','Thank you for coming'),''],cancelled:[t('انلغى الحجز','Booking cancelled'),''],no_show:[t('انتهى الحجز','Booking closed'),'']}[o.status];
  const area={terrace:t('التراس','Terrace'),indoor:t('الصالة الداخلية','Indoors'),vip:t('صالة VIP','VIP lounge'),any:t('أي مكان متاح','Any area')}[o.area];
  const good=o.status==='done'&&o.bill;
  return `${good?paid(o,o.bill)+rate():`<h1>${s[0]}</h1><p class="lead" style="margin:14px 0 26px">${s[1]}</p>`}<div class="line"><span>${t('الموعد','When')}</span><b>${when}</b></div><div class="line"><span>${t('الأشخاص','Guests')}</span><b>${o.party}</b></div><div class="line"><span>${t('المكان','Area')}</span><b>${area}</b></div>${o.status==='done'?good?'':rate():o.status==='requested'?tell:''}<div class="row" style="margin-top:28px"><a class="btn hot" href="${E?'/lavina-house/en':'/lavina-house'}/menu/">${t('تصفّحوا المنيو','See the menu')}</a>${['requested','confirmed'].includes(o.status)?`<button class="btn" data-cancel>${t('إلغاء الحجز','Cancel booking')}</button>`:''}</div><p class="err" role="alert"></p>`;
 };
 let last='';
 const load=async()=>{
  try{const o=await api((b?'table/':'order/')+token),h=b?booking(o):order(o);if(h!==last){live.innerHTML=last=h;wire();
   const c=$('[data-cancel]');if(c)c.onclick=async()=>{if(!confirm(t('تلغوا الحجز؟','Cancel this booking?')))return;try{await api('table/'+token,{});load();}catch(x){$('.err',live).textContent=x.message;}};}
   if(['served','cancelled','done','no_show'].includes(o.status)&&(b||o.paid||o.status==='cancelled')&&o.cash!=='wait')return;}
  catch(x){if(!last)live.innerHTML=`<h1>${esc(x.message)}</h1>`;if(x.code==='not_found')return;}
  setTimeout(load,b?20000:7000);
 };
 load();
}

/* Back on the site after a visit: ask once how it was. */
const visit=store.get('lv-visit');
if(visit&&!visit.asked&&!live&&Date.now()-visit.at>2*36e5&&Date.now()-visit.at<14*864e5)api((visit.b?'table/':'order/')+visit.token).then(o=>{
 if(!(visit.b?o.status==='done':o.paid&&o.status!=='cancelled')||$('.bar.up'))return;
 const a=document.createElement('aside');a.className='howwas';
 a.innerHTML=`<p>${T('كيف كانت زيارتكم الأخيرة؟','How was your last visit?')}</p><a class="btn hot" href="${review}" rel="noopener">${T('قيّمونا على Google','Review on Google')}</a><button class="x" aria-label="${T('إغلاق','Close')}">×</button>`;
 const end=()=>{store.set('lv-visit',{...visit,asked:true});a.remove();};$('a',a).addEventListener('click',end);$('.x',a).onclick=end;document.body.append(a);
}).catch(()=>{});
/* Homepage: the bottom buttons arrive once the big menu button has scrolled away, so the first screen has one clear way in. */
const cta=$('.cta'),dock=$('nav.dock');
if(cta&&dock)new IntersectionObserver(([e])=>dock.classList.toggle('up',!e.isIntersecting)).observe(cta);
