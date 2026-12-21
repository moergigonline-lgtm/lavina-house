const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const money=n=>`${n} د.ل`,MENU=JSON.parse($('#menu-data').textContent);
let board=null,overrides={},tab='orders',known=null,timer,ask=null;
async function api(path,body){
 let r,j;try{r=await fetch('/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});j=await r.json();}
 catch{throw new Error('ما فيش اتصال بالنت.');}
 if(r.status===401&&path!=='staff/login'){show(false);throw new Error(j.error.ar);}
 if(!r.ok)throw new Error(j.error?.ar||'صار خطأ.');return j;
}
const toast=m=>{const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,4500);};
const show=on=>{$('#login').hidden=on;$('#app').hidden=!on;if(!on)clearTimeout(timer);};
const clock=s=>new Date(s).toLocaleTimeString('en-GB',{timeZone:'Africa/Tripoli',hour:'2-digit',minute:'2-digit'});
const age=s=>{const m=Math.max(0,Math.round((Date.now()-new Date(s))/6e4));return m<1?'الآن':m<60?`منذ ${m} د`:clock(s);};
const tel=p=>p?.startsWith('218')?'0'+p.slice(3):p?'+'+p:'';
const call=p=>p?`<a class="tel" href="tel:+${p}"><bdi>${tel(p)}</bdi></a>`:'';

let audio;
function beep(){try{audio||=new AudioContext();[0,.22,.44].forEach((d,i)=>{const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=[660,880,1100][i];g.gain.setValueAtTime(.25,audio.currentTime+d);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d+.2);o.connect(g).connect(audio.destination);o.start(audio.currentTime+d);o.stop(audio.currentTime+d+.21);});}catch{}}

const AWARD={pending:['wait','الكاش باك في الطريق'],sending:['wait','الكاش باك في الطريق'],done:['ok',a=>`تسجّلت ${money(a.amount)} على البطاقة`],no_card:['mute','الرقم ما عنداش بطاقة'],off:['mute','الولاء غير مربوط بعد'],failed:['bad','ما تسجّلش على البطاقة'],check:['bad','راجعوا البطاقة'],reverse_pending:['wait','قاعد ينسحب من البطاقة'],reversing:['wait','قاعد ينسحب من البطاقة'],reversed:['mute','انسحب من البطاقة']};
const award=a=>{const x=a&&AWARD[a.status];return x?`<p class="aw ${x[0]}">${typeof x[1]==='function'?x[1](a):x[1]}</p>`:'';};
const ordinal={new:['preparing','ابدوا التحضير'],preparing:['ready','جاهز'],ready:['served','تسلّم']};

function orders(){
 const live=board.orders.filter(o=>o.status!=='cancelled'&&!(o.status==='served'&&o.paid_at)),closed=board.orders.filter(o=>!live.includes(o)).reverse();
 const cols=[['new','جديد'],['preparing','في المطبخ'],['ready','جاهز'],['served','ينتظر الدفع']];
 const card=o=>`<article class="slip ${o.status==='new'?'fresh':''}"><header><b>${o.kind==='pickup'?'استلام':'طاولة '+o.table_no}</b><span>${o.number}</span><time>${age(o.created_at)}</time></header>
  <p class="who">${esc(o.name)} ${call(o.phone)}</p><ul>${o.lines.map(l=>`<li><img src="/lavina-house/assets/m/${esc(String(l.id).split('~')[0])}.webp" width="44" height="44" alt=""><b>${l.qty}×</b><span>${esc(l.ar)}</span></li>`).join('')}</ul>${o.note?`<p class="note">${esc(o.note)}</p>`:''}
  <p class="tot"><span>${money(o.total)}</span>${o.paid_at?'<em>مدفوع</em>':''}</p>${award(o.award)}
  <div class="acts">${ordinal[o.status]?`<button data-o="${o.id}" data-a="${ordinal[o.status][0]}">${ordinal[o.status][1]}</button>`:''}${o.paid_at?`<button class="pale" data-o="${o.id}" data-a="unpaid" data-sure="ترجيع الدفع؟ المبلغ ينسحب من بطاقة الزبون.">ترجيع الدفع</button>`:`<button class="pay" data-o="${o.id}" data-a="paid">تم الدفع</button>`}<button class="pale" data-o="${o.id}" data-a="cancel" data-sure="إلغاء الطلب ${o.number}؟">إلغاء</button></div></article>`;
 put('#orders',`<div class="cols">${cols.map(([s,n])=>{const l=live.filter(o=>o.status===s);return `<section><h2>${n} <i>${l.length}</i></h2>${l.map(card).join('')||'<p class="none">فاضي</p>'}</section>`;}).join('')}</div>
 ${closed.length?`<h2 class="sub">طلبات مقفولة في آخر 12 ساعة</h2><div class="rows">${closed.map(o=>`<div><b>${o.number}</b><span>${esc(o.name)}، ${o.kind==='pickup'?'استلام':'طاولة '+o.table_no}</span><span>${money(o.total)}</span>${o.status==='cancelled'?'<p class="aw mute">ملغي</p>':''}${award(o.award)}${o.status!=='cancelled'?`<button class="pale" data-o="${o.id}" data-a="unpaid" data-sure="ترجيع الدفع؟ المبلغ ينسحب من بطاقة الزبون.">ترجيع الدفع</button>`:''}</div>`).join('')}</div>`:''}`);
}
const ROOM={terrace:'r-terrace',indoor:'r-hall',vip:'r-table-wide',any:'r-sea-room'};
const AREA={terrace:'التراس',indoor:'الداخل',vip:'VIP',any:'أي مكان'},BS={requested:'ينتظر التأكيد',confirmed:'مؤكد',arrived:'وصلوا',done:'انتهى',no_show:'ما حضروش',cancelled:'ملغي'};
function bookings(){
 const days=Map.groupBy?Map.groupBy(board.bookings,b=>day(b.start_at)):board.bookings.reduce((m,b)=>m.set(day(b.start_at),[...(m.get(day(b.start_at))||[]),b]),new Map());
 const btn=(b,a,t,c='',x='')=>`<button class="${c}" data-b="${b.id}" data-a="${a}" ${x}>${t}</button>`;
 put('#bookings',[...days].map(([d,l])=>`<h2 class="sub">${d} <i>${l.filter(b=>!['cancelled','no_show'].includes(b.status)).reduce((s,b)=>s+b.party,0)} شخص</i></h2><div class="seats">${l.map(b=>`<article class="seat s-${b.status}"><header><img src="/lavina-house/assets/${ROOM[b.area]||ROOM.any}.webp" alt=""><b>${clock(b.start_at)}</b><span>${AREA[b.area]}</span><em>${BS[b.status]}</em></header><p class="who">${esc(b.name)} <small>${b.party===1?'شخص واحد':b.party===2?'شخصين':b.party<11?b.party+' أشخاص':b.party+' شخص'}</small></p><p>${call(b.phone)}${b.bill?` ${money(b.bill)}`:''}</p>${b.note?`<p class="note">${esc(b.note)}</p>`:''}${award(b.award)}<div class="acts">
  ${b.status==='requested'?btn(b,'confirmed','تأكيد'):''}${b.status==='confirmed'?btn(b,'arrived','وصلوا')+btn(b,'no_show','ما حضروش','pale'):''}${b.status==='arrived'?btn(b,'done','تم الدفع','pay'):''}${['requested','confirmed'].includes(b.status)?btn(b,'cancelled','إلغاء','pale',`data-sure="إلغاء حجز ${esc(b.name)}؟"`):''}${b.status==='done'?btn(b,'undo','ترجيع','pale','data-sure="ترجيع؟ المبلغ ينسحب من بطاقة الزبون."'):''}</div></article>`).join('')}</div>`).join('')||'<p class="none">ما فيش حجوزات قادمة.</p>');
}
const day=s=>new Date(s).toLocaleDateString('ar-LY-u-nu-latn',{timeZone:'Africa/Tripoli',weekday:'long',day:'numeric',month:'long'});
const put=(q,h)=>{const e=$(q);if(e.last!==h)e.innerHTML=e.last=h;};
function menu(q=''){
 $('#menu-list').innerHTML=MENU.map(s=>{const l=s.items.filter(i=>!q||i.n.includes(q));return l.length?`<h2 class="sub">${s.n}</h2><div class="rows">${l.map(i=>{const o=overrides[i.id]||{},on=o.available!==false;return `<div class="${on?'':'out'}"><img src="/lavina-house/assets/m/${i.id.split('~')[0]}.webp" width="56" height="56" loading="lazy" alt=""><span>${esc(i.n)}</span><label class="price"><input type="number" inputmode="numeric" min="1" max="9999" value="${o.price??i.p??''}" data-price="${i.id}" aria-label="سعر ${esc(i.n)}"> د.ل</label><button class="${on?'pale':''}" data-item="${i.id}" data-on="${on?0:1}">${on?'خلص اليوم':'رجّعوه للمنيو'}</button></div>`;}).join('')}</div>`:'';}).join('');
}
const MOOD={breakfast:'فطور',grill:'مشاوي',sea:'بحريات',italian:'بيتزا وباستا',light:'شي خفيف',cafe:'قهوة وحلو'};
function wishes(w){
 const m=Object.entries(w.moods).sort((a,b)=>b[1]-a[1]);
 $('#wishes').innerHTML=w.said.length?`${m.length?`<h2 class="sub">أكثر شي مطلوب</h2><div class="rows">${m.map(([k,n])=>`<div><span>${MOOD[k]||esc(k)}</span><b>${n}</b></div>`).join('')}</div>`:''}<h2 class="sub">بكلامهم</h2><div class="rows">${w.said.map(x=>`<div><span dir="auto">${esc(x.said)}</span><b>${x.hits>1?x.hits+' مرات':''}</b></div>`).join('')}</div>`:'<p class="none">ما كتب حد شي بعد.</p>';
}
function draw(){
 const n=board.orders.filter(o=>o.status==='new').length,r=board.bookings.filter(b=>b.status==='requested').length;
 $('[data-tab=orders] i').textContent=n||'';$('[data-tab=bookings] i').textContent=r||'';
 $('#today').innerHTML=`<span><small>طلبات اليوم</small><b>${board.today.orders}</b></span><span><small>المدفوع</small><b>${money(board.today.total)}</b></span>`;
 const sw=$('#ordering');sw.textContent=board.ordering?'الطلب من الموقع شغّال':'الطلب من الموقع متوقف';sw.className=board.ordering?'on':'off';
 $('#stuck').innerHTML=board.awards.map(a=>`<div><p>${a.status==='check'?`ما وصلش تأكيد على ${money(a.amount)} للرقم`:`ما تسجّلتش ${money(a.amount)} للرقم`} <bdi>${tel(a.phone)}</bdi>. افتحوا بطاقة الزبون: هل المبلغ موجود عليها؟</p><button data-w="${a.id}" data-yes="1">نعم، موجود</button><button class="pale" data-w="${a.id}">لا، ${a.undo?'مش موجود':'سجّلوه'}</button></div>`).join('');
 orders();bookings();
}
async function load(){
 clearTimeout(timer);
 try{
  board=await api('staff/board');show(true);
  const ids=[...board.orders.filter(o=>o.status==='new'),...board.bookings.filter(b=>b.status==='requested')].map(x=>x.id);
  if(known&&ids.some(i=>!known.has(i)))beep();known=new Set([...(known||[]),...ids]);
  draw();$('#offline').hidden=true;
 }catch{$('#offline').hidden=$('#app').hidden;}
 if(!$('#app').hidden)timer=setTimeout(load,7000);
}
async function act(path,body,btn){if(btn)btn.disabled=true;try{await api('staff/'+path,body);}catch(e){toast(e.message);if(btn)btn.disabled=false;}await load();}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.tab){tab=d.tab;$$('[data-tab]').forEach(x=>x.setAttribute('aria-pressed',x===b));$$('.pane').forEach(p=>p.hidden=p.id!==tab+'-pane');if(tab==='wishes')wishes((await api('staff/wishes')));if(tab==='menu'){overrides=(await api('menu')).items;menu($('#find').value);}return;}
 if(d.sure&&!confirm(d.sure))return;
 if(d.o)return act('order',{id:d.o,action:d.a},b);
 if(d.b&&d.a==='done'){ask=board.bookings.find(x=>x.id===d.b);$('#bill-note').textContent=ask.menu_paid?`هذا الزبون دفع ${money(ask.menu_paid)} من طلبات المنيو اليوم وانحسبت. اكتبوا الباقي فقط.`:'اكتبوا مجموع الفاتورة المدفوعة. ينضاف على بطاقة الزبون بروحه.';$('#bill').showModal();return;}
 if(d.b)return act('booking',{id:d.b,action:d.a},b);
 if(d.w)return act('award',{id:d.w,on_card:!!d.yes},b);
 if(d.item){try{await api('staff/item',{id:d.item,available:d.on==='1'});overrides[d.item]={...overrides[d.item],available:d.on==='1'};menu($('#find').value);}catch(x){toast(x.message);}return;}
 if(b.id==='ordering')return act('ordering',{open:!board.ordering},b);
 if(b.id==='out'){await api('staff/logout',{});known=null;show(false);}
});
document.addEventListener('change',async e=>{const id=e.target.dataset?.price;if(!id)return;const price=Number(e.target.value);try{await api('staff/item',{id,price});overrides[id]={...overrides[id],price};toast('تغيّر السعر.');}catch(x){toast(x.message);}});
$('#find').oninput=e=>menu(e.target.value.trim());
$('#bill form').onsubmit=e=>{if(e.submitter?.value!=='ok')return;const bill=Number(e.target.amount.value||0);act('booking',{id:ask.id,action:'done',bill});e.target.reset();};
$('#login form').onsubmit=async e=>{e.preventDefault();const f=e.target;$('.err',f).textContent='';try{await api('staff/login',{password:f.password.value});f.reset();load();}catch(x){$('.err',f).textContent=x.message;}};
load();
