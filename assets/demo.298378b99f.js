// Online preview only. Stands in for the server: everything stays in this browser and nothing reaches the restaurant.
import {phone as norm} from './phone.js';
import {readWords} from './wish.js';
const ROOT=document.documentElement.dataset.root,KEY='lv-demo',real=window.fetch.bind(window);
const now=()=>new Date().toISOString(),day=s=>new Date(Date.parse(s)+72e5).toISOString().slice(0,10);
const id=()=>crypto.randomUUID(),token=()=>[...crypto.getRandomValues(new Uint8Array(18))].map(b=>b.toString(16).padStart(2,'0')).join('');
const ERR={generic:['صار خطأ، جرّبوا مرة ثانية.','Something went wrong. Please try again.'],not_found:['ما لقيناش هذا الطلب.','We could not find that.'],name:['اكتبوا الاسم.','Enter your name.'],phone:['راجعوا رقم الموبايل.','Check the mobile number.'],table:['اكتبوا رقم الطاولة.','Enter your table number.'],item:['في صنف ما عادش متوفر. حدّثوا السلة.','One of the dishes is no longer available. Please update your basket.'],closed:['الطلب من الموقع متوقف حالياً. اطلبوا من فريق الصالة.','Online ordering is paused right now. Please ask our team.']};
const fail=c=>{throw Object.assign(new Error(c),{code:c});};
let dishes;const menu=async()=>dishes||=await (await real(ROOT+'/assets/demo-menu.json')).json();

async function state(){
 const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&day(s.at)===day(now()))return s;
 const m=await menu(),ids=Object.keys(m),ago=n=>new Date(Date.now()-n*6e4).toISOString(),soon=h=>new Date(Math.ceil((Date.now()+h*36e5)/18e5)*18e5).toISOString();
 const o=(number,name,phone,table_no,status,mins,pick,paid)=>{const lines=pick.map(([i,qty])=>({id:ids[i],...m[ids[i]],qty})).filter(l=>l.price),total=lines.reduce((a,l)=>a+l.price*l.qty,0);return {id:id(),token:token(),number,kind:table_no?'dine_in':'pickup',table_no,name,phone,note:null,lines,total,status,paid_at:paid?ago(mins-30):null,created_at:ago(mins),award:paid?{status:'done',amount:total}:null};};
 const b=(name,phone,party,area,status,h)=>({id:id(),token:token(),name,phone,party,area,status,start_at:soon(h),note:null,bill:null,award:null});
 // Sample guests, with numbers that belong to nobody.
 const fresh={at:now(),n:104,ordering:true,items:{},cards:['218921112233','218910000001','218910000002'],
  orders:[o(101,'سالم','218910000001',4,'served',55,[[2,2],[40,1],[90,2]],true),o(102,'هدى','218910000002',11,'served',34,[[60,2],[12,1]]),o(103,'أبوبكر','218910000003',7,'preparing',12,[[75,1],[30,2]]),o(104,'مريم','218910000002',null,'new',3,[[55,2]])],
  bookings:[b('خالد','218910000001',6,'terrace','requested',26),b('نادية','218910000002',4,'indoor','confirmed',28),b('عائلة المبروك','218910000004',18,'vip','requested',50)]};save(fresh);return fresh;
}
const save=s=>localStorage.setItem(KEY,JSON.stringify(s));
const cash=o=>({cash:o.award?.status==='done'?'done':null}),seen=o=>({...o,paid:!!o.paid_at,...cash(o)});
const award=(s,x,amount)=>x.award=!x.phone?null:{status:s.cards.includes(x.phone)?'done':'no_card',amount};

async function handle(path,b){
 const s=await state(),done=(v={ok:true})=>{save(s);return v;};let m;
 if(path==='menu')return {ordering:s.ordering,items:s.items};
 if(path==='card'){const p=norm(b.phone);return {card:p?s.cards.includes(p):false};}
 if(path==='join'){
  const p=norm(b.phone);if(!b.name?.trim())fail('name');if(!p)fail('phone');
  const had=s.cards.includes(p);if(!had)s.cards.push(p);return done({had,link:null});
 }
 if(path==='order'){
  if(!s.ordering)fail('closed');const all=await menu();
  const lines=b.items.map(x=>{const o=s.items[x.id]||{},d=all[x.id];if(!d||o.available===false)fail('item');return {id:x.id,ar:d.ar,en:d.en,price:o.price||d.price,qty:x.qty};});
  const pickup=b.kind==='pickup',p=b.phone?norm(b.phone):null;
  if(!b.name?.trim())fail('name');if((b.phone||pickup)&&!p)fail('phone');if(!pickup&&!(b.table_no>0))fail('table');
  const o={id:id(),token:token(),number:++s.n,kind:pickup?'pickup':'dine_in',table_no:pickup?null:b.table_no,name:b.name.trim(),phone:p,note:b.note||null,lines,total:lines.reduce((a,l)=>a+l.price*l.qty,0),status:'new',paid_at:null,created_at:now(),award:null};
  s.orders.push(o);return done(seen(o));
 }
 if(m=/^order\/(\w+)$/.exec(path))return seen(s.orders.find(o=>o.token===m[1])||fail('not_found'));
 if(path==='table'){
  const p=norm(b.phone);if(!b.name?.trim())fail('name');if(!p)fail('phone');
  const x={id:id(),token:token(),start_at:new Date(`${b.date}T${b.time}:00+02:00`).toISOString(),party:b.party,area:b.area,name:b.name.trim(),phone:p,note:b.note||null,status:'requested',bill:null,award:null};
  s.bookings.push(x);return done(x);
 }
 if(m=/^table\/(\w+)$/.exec(path)){const x=s.bookings.find(o=>o.token===m[1])||fail('not_found');if(b)x.status='cancelled';return done({...x,...cash(x)});}
 if(path==='host'){
  // The AI host lives on a small capped server for the demo. If it is off or out of answers, the chat reads the words itself.
  const H=document.documentElement.dataset.host;
  if(H)try{const r=await real(H+'/api/host',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b),signal:AbortSignal.timeout(20000)});if(r.ok)return await r.json();}catch{}
  return {by:'words',words:readWords(b.turns.at(-1).text)};
 }
 if(path==='push')return {key:null};
 if(path==='staff/board'){
  const t=s.orders.filter(o=>o.status!=='cancelled');
  return {orders:s.orders,bookings:[...s.bookings].sort((a,c)=>a.start_at<c.start_at?-1:1).map(x=>({...x,menu_paid:0})),awards:[],ordering:s.ordering,today:{orders:t.length,total:t.filter(o=>o.paid_at).reduce((a,o)=>a+o.total,0)}};
 }
 if(path==='staff/wishes')return {moods:{grill:9,sea:6,breakfast:4},said:[{said:'4 أشخاص، مشاوي ومن غير حار',hits:3},{said:'something light by the sea',hits:1}]};
 if(path==='staff/ordering'){s.ordering=b.open;return done();}
 if(path==='staff/item'){s.items[b.id]={available:true,...s.items[b.id],...('available' in b?{available:b.available}:{}),...(b.price?{price:b.price}:{})};return done();}
 if(path==='staff/order'){
  const o=s.orders.find(x=>x.id===b.id)||fail('not_found');
  if(b.action==='paid'){o.paid_at=now();award(s,o,o.total);}
  else if(b.action==='unpaid'||b.action==='cancel'){if(o.award?.status==='done')o.award.status='reversed';o.paid_at=null;if(b.action==='cancel')o.status='cancelled';}
  else o.status=b.action;
  return done();
 }
 if(path==='staff/booking'){
  const x=s.bookings.find(o=>o.id===b.id)||fail('not_found');
  if(b.action==='done'){x.status='done';x.bill=b.bill||null;if(x.bill)award(s,x,x.bill);}
  else if(b.action==='undo'){x.status='arrived';x.bill=null;if(x.award?.status==='done')x.award.status='reversed';}
  else x.status=b.action;
  return done();
 }
 if(path.startsWith('staff/'))return {ok:true};
 fail('not_found');
}
window.fetch=async(url,o)=>{
 const p=String(url);if(!p.startsWith('/api/'))return real(url,o);
 try{return Response.json(await handle(p.slice(5),o?.body?JSON.parse(o.body):null));}
 catch(e){const c=ERR[e.code]?e.code:'generic';if(c==='generic')console.error(e);return Response.json({error:{code:c,ar:ERR[c][0],en:ERR[c][1]}},{status:400});}
};

// A guest who finds this page must not think a table is waiting for them.
const live=document.querySelector('#live');
if(live){
 const E=new URLSearchParams(location.search).has('en'),p=document.createElement('p');
 p.className='preview';p.innerHTML=`${E?'This is a preview. Nothing was sent to the restaurant.':'هذه نسخة عرض. ما وصل شي للمطعم.'} <a href="${ROOT}/staff/">${E?'See it on the staff screen':'شوفوه في شاشة الفريق'}</a>`;live.before(p);
}
