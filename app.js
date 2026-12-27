/* Secret ERP — واجهة النظام. البيانات والصلاحيات في Supabase (الحماية على الجداول نفسها). */
const SB_URL='https://ojkoziceccsbnidteecf.supabase.co';
const SB_KEY='sb_publishable_kYkSVXnb5eVhkMtQ4fVTcA_7VMi_NOp'; /* مفتاح عام، مصمم ليظهر في المتصفح */
const sb=supabase.createClient(SB_URL,SB_KEY);

const STATUS=['جديد','قيد المتابعة','عرض سعر مرسل','متعاقد','غير مهتم'];
const SCLS={'جديد':'','قيد المتابعة':'warn','عرض سعر مرسل':'warn','متعاقد':'ok','غير مهتم':'mut'};
const QCLS={'مسودة':'mut','مرسل للعميل':'warn','معتمد':'ok','مرفوض':'bad'};
const ORD=['جديد','في المصنع','جاهز للتركيب','تم التركيب'];
const UNITS=['م²','متر طولي','قطعة'];
let USERS=[],PRODUCTS=[],ALLPROD=[],CFG={company_name:'Secret',min_area:1,vat_rate:0.15,rep_discount_limit:10},ME=null;
let S={me:'',customers:[],followups:[],tasks:[],quotes:[],orders:[]},card=null,folFor=null,draft=null;

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iso=d=>{const x=new Date(d.getTime()-d.getTimezoneOffset()*6e4);return x.toISOString().slice(0,10)};
const day=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
const fmt=s=>s?s.slice(8)+'/'+s.slice(5,7):'—';
const r2=n=>Math.round(n*100)/100;
const money=n=>r2(n).toLocaleString('en',{minimumFractionDigits:2,maximumFractionDigits:2});
const uname=id=>(USERS.find(u=>u.id===id)||{}).name||'—';
const prod=n=>PRODUCTS.find(p=>p.n===n);

function lineTotal(it){const p=+it.price||0,q=+it.qty||0,w=+it.w||0,h=+it.h||0;
  if(it.unit==='م²')return w&&h?r2(q*Math.max(w*h/1e4,+CFG.min_area)*p):0;
  if(it.unit==='متر طولي')return r2(q*(w/100)*p);
  return r2(q*p)}
function qty(it){const w=+it.w||0,h=+it.h||0;return it.unit==='م²'?r2(Math.max(w*h/1e4,+CFG.min_area))+' م²':it.unit==='متر طولي'?r2(w/100)+' م':'—'}
function totals(q){const sub=r2(q.items.reduce((a,it)=>a+lineTotal(it),0)),disc=r2(sub*(+q.disc||0)/100),net=r2(sub-disc),vat=r2(net*CFG.vat_rate);return{sub,disc,net,vat,total:r2(net+vat)}}
const needsOk=q=>(+q.disc||0)>+CFG.rep_discount_limit&&!q.discOk;

/* ===== الاتصال بالقاعدة ===== */
const ok=r=>{if(r.error)throw new Error(r.error.message);return r.data};
const T=t=>sb.from(t);
async function loadAll(){
  const [pr,cu,fo,ta,pd,st,qu,or]=await Promise.all([
    T('profiles').select('*').order('created_at'),T('customers').select('*'),T('followups').select('*'),T('tasks').select('*'),
    T('products').select('*').order('id'),T('settings').select('*').eq('id',1).maybeSingle(),
    T('quotes').select('*, quote_items(*)'),T('orders').select('*')]);
  USERS=ok(pr).map(p=>({id:p.id,name:p.full_name,role:p.role,active:p.active}));
  ALLPROD=ok(pd).map(p=>({id:String(p.id),n:p.name,unit:p.unit,price:+p.price,active:p.active}));PRODUCTS=ALLPROD.filter(p=>p.active);
  if(ok(st))CFG=st.data;
  const d=s=>iso(new Date(s));
  S.customers=ok(cu).map(c=>({id:String(c.id),no:c.id,name:c.name,phone:c.phone,district:c.district,type:c.type,source:c.source,status:c.status,rep:c.rep_id,notes:c.notes,nextDate:c.next_date||'',nextAct:c.next_action}));
  S.followups=ok(fo).map(f=>({id:String(f.id),cid:String(f.customer_id),by:f.created_by,date:d(f.created_at),kind:f.kind,note:f.note}));
  S.tasks=ok(ta).map(t=>({id:String(t.id),title:t.title,cid:t.customer_id?String(t.customer_id):'',who:t.assignee,due:t.due||'',done:t.done,by:t.created_by}));
  S.quotes=ok(qu).map(q=>({id:String(q.id),no:q.id,cid:String(q.customer_id),by:q.created_by,date:d(q.created_at),valid:q.valid_days,disc:+q.discount,discOk:q.disc_approved,notes:q.notes,status:q.status,
    items:(q.quote_items||[]).sort((a,b)=>a.position-b.position).map(i=>({room:i.room,prod:i.product,unit:i.unit,price:+i.price,w:+i.width||'',h:+i.height||'',qty:+i.qty}))}));
  S.orders=ok(or).map(o=>({id:String(o.id),no:o.id,qid:String(o.quote_id),cid:String(o.customer_id),date:d(o.created_at),due:o.due,status:o.status,paid:+o.paid}));
  $('brandName').textContent=CFG.company_name;document.title=CFG.company_name+' ERP';
}
let toastT;
function toast(msg,bad){const t=$('toast');t.textContent=msg;t.className='toast on'+(bad?' bad':'');clearTimeout(toastT);toastT=setTimeout(()=>t.className='toast',bad?7000:2500)}
let busy=false;
/* ينفّذ عملية على القاعدة ثم يعيد تحميل البيانات. يرجع true عند النجاح */
async function run(fn,errEl){
  if(busy)return false;busy=true;document.body.classList.add('busy');
  try{await fn();await loadAll();render();return true}
  catch(e){const m=/duplicate key/.test(e.message)?'القيمة مسجلة مسبقاً.':/row-level security/.test(e.message)?'ما عندك صلاحية لهذه العملية.':e.message;if(errEl)errEl.textContent=m;else toast(m,true);return false}
  finally{busy=false;document.body.classList.remove('busy')}
}
const me=()=>ME;
const isMgr=()=>ME&&ME.role==='manager';
const cust=id=>S.customers.find(c=>c.id===id);
const myCust=()=>S.customers.filter(c=>isMgr()||c.rep===S.me);
const mine=cid=>isMgr()||(cust(cid)||{}).rep===S.me;
const myTasks=()=>S.tasks.filter(t=>isMgr()||t.who===S.me);
const myQuotes=()=>S.quotes.filter(q=>mine(q.cid));
const myOrders=()=>S.orders.filter(o=>mine(o.cid));
const oTotal=o=>totals(S.quotes.find(q=>q.id===o.qid)).total;
const oLate=o=>o.status!=='تم التركيب'&&o.due<day(0);
const dueCls=d=>!d?'mut':d<day(0)?'bad':d===day(0)?'warn':'';
const dueTxt=d=>!d?'بدون موعد':d<day(0)?'متأخرة · '+fmt(d):d===day(0)?'اليوم':fmt(d);

function tiles(){
  const cs=myCust(),t=day(0);
  const late=cs.filter(c=>c.nextDate&&c.nextDate<t).length,today=cs.filter(c=>c.nextDate===t).length,open=myTasks().filter(x=>!x.done).length;
  const wait=myQuotes().filter(q=>q.status==='مرسل للعميل').length,run=myOrders().filter(o=>o.status!=='تم التركيب'),lo=run.filter(oLate).length;
  $('tiles').innerHTML=`<div class="tile"><b>${cs.length}</b><span>${isMgr()?'عملاء الفرع':'عملائي'}</span></div>
  <div class="tile ${late?'bad':''}"><b>${late}</b><span>متابعات متأخرة</span></div>
  <div class="tile ${today?'warn':''}"><b>${today}</b><span>متابعات اليوم</span></div>
  <div class="tile"><b>${open}</b><span>مهام مفتوحة</span></div>
  <div class="tile ${wait?'warn':''}"><b>${wait}</b><span>عروض بانتظار رد العميل</span></div>
  <div class="tile ${lo?'bad':''}"><b>${run.length}</b><span>أوامر قيد التنفيذ${lo?' · '+lo+' متأخر':''}</span></div>`;
}
let q='',fs='',fq='';
function vCustomers(){
  const cs=myCust().filter(c=>(!fs||c.status===fs)&&(!q||(c.name+c.phone+c.district).includes(q))).sort((a,b)=>b.no-a.no);
  return `<div class="bar"><input id="q" type="search" placeholder="بحث بالاسم أو الجوال أو الحي" value="${esc(q)}" aria-label="بحث">
  <select id="fs" aria-label="الحالة"><option value="">كل الحالات</option>${STATUS.map(s=>`<option ${s===fs?'selected':''}>${s}</option>`).join('')}</select>
  <button class="btn pri" data-act="newCust">عميل جديد</button></div>
  <div class="list"><div class="row c h"><span>رقم</span><span>العميل</span><span>الجوال</span><span>الحي</span><span>الحالة</span><span>المتابعة القادمة</span></div>
  ${cs.map(c=>`<div class="row c" data-act="open" data-t="c" data-id="${c.id}" tabindex="0" role="button">
   <span class="no num muted">${c.no}</span><span class="n">${esc(c.name)}${isMgr()?`<br><small class="muted">${esc(uname(c.rep))}</small>`:''}</span>
   <span class="num">${esc(c.phone)}</span><span>${esc(c.district)}</span><span><span class="pill ${SCLS[c.status]}">${c.status}</span></span>
   <span><span class="pill ${dueCls(c.nextDate)}">${dueTxt(c.nextDate)}</span></span></div>`).join('')||'<div class="empty">لا يوجد عملاء بهذه الشروط.</div>'}</div>`;
}
function vFollow(){
  const cs=myCust().filter(c=>c.nextDate).sort((a,b)=>a.nextDate<b.nextDate?-1:1),t=day(0);
  const g=(title,arr)=>arr.length?`<div class="grp">${title} (${arr.length})</div><div class="list">${arr.map(c=>`<div class="row f">
   <span><span class="pill ${dueCls(c.nextDate)}">${dueTxt(c.nextDate)}</span></span>
   <span class="n">${esc(c.name)}<br><small class="muted num">${esc(c.phone)}</small>${isMgr()?` <small class="muted">· ${esc(uname(c.rep))}</small>`:''}</span>
   <span>${esc(c.nextAct||'متابعة')}</span>
   <span><button class="btn sm pri" data-act="fol" data-id="${c.id}">تسجيل المتابعة</button> <button class="btn sm" data-act="open" data-t="c" data-id="${c.id}">البطاقة</button></span></div>`).join('')}</div>`:'';
  return (g('متأخرة',cs.filter(c=>c.nextDate<t))+g('اليوم',cs.filter(c=>c.nextDate===t))+g('قادمة',cs.filter(c=>c.nextDate>t)))||'<div class="list" style="margin-top:14px"><div class="empty">لا توجد متابعات مجدولة.</div></div>';
}
function taskRow(t){const c=cust(t.cid);
  return `<div class="row t ${t.done?'done':''}"><input type="checkbox" data-act="tog" data-id="${t.id}" ${t.done?'checked':''} aria-label="إنجاز المهمة">
  <span class="n">${esc(t.title)}</span><span class="x">${c?esc(c.name):'<span class="muted">عامة</span>'}</span>
  <span class="x">${esc(uname(t.who))}</span><span class="x"><span class="pill ${t.done?'ok':dueCls(t.due)}">${t.done?'منجزة':dueTxt(t.due)}</span></span></div>`}
function vTasks(){
  const ts=myTasks().sort((a,b)=>a.done-b.done||(a.due<b.due?-1:1));
  return `<div class="bar"><span class="muted">${isMgr()?'كل مهام الفرع. تقدر تسند المهمة لأي مندوب.':'المهام المسندة لك.'}</span><button class="btn pri" data-act="newTask">مهمة جديدة</button></div>
  <div class="list"><div class="row t h"><span></span><span>المهمة</span><span>العميل</span><span>المسؤول</span><span>الاستحقاق</span></div>
  ${ts.map(taskRow).join('')||'<div class="empty">لا توجد مهام.</div>'}</div>`;
}
const qPill=x=>needsOk(x)&&x.status==='مسودة'?'<span class="pill bad">بانتظار موافقة المدير</span>':`<span class="pill ${QCLS[x.status]}">${x.status}</span>`;
function quoteRow(x){return `<div class="row q" data-act="open" data-t="q" data-id="${x.id}" tabindex="0" role="button"><span class="num muted">${x.no}</span>
  <span class="n">${esc(cust(x.cid).name)}${isMgr()?`<br><small class="muted">${esc(uname(x.by))}</small>`:''}</span><span class="x num">${fmt(x.date)}</span>
  <span class="x num">${money(totals(x).total)}</span><span>${qPill(x)}</span></div>`}
function vQuotes(){
  const qs=myQuotes().filter(x=>!fq||x.status===fq).sort((a,b)=>b.no-a.no);
  return `<div class="bar"><select id="fq" aria-label="حالة العرض"><option value="">كل العروض</option>${Object.keys(QCLS).map(s=>`<option ${s===fq?'selected':''}>${s}</option>`).join('')}</select>
  <button class="btn pri" data-act="newQuote">عرض سعر جديد</button></div>
  <div class="list"><div class="row q h"><span>رقم</span><span>العميل</span><span>التاريخ</span><span>الإجمالي شامل الضريبة</span><span>الحالة</span></div>
  ${qs.map(quoteRow).join('')||'<div class="empty">لا توجد عروض أسعار.</div>'}</div>`;
}
function orderRow(o){return `<div class="row q" data-act="open" data-t="o" data-id="${o.id}" tabindex="0" role="button"><span class="num muted">${o.no}</span>
  <span class="n">${esc(cust(o.cid).name)}</span><span class="x"><span class="pill ${o.status==='تم التركيب'?'ok':dueCls(o.due)}">${o.status==='تم التركيب'?fmt(o.due):dueTxt(o.due)}</span></span>
  <span class="x num">${money(oTotal(o)-o.paid)}</span><span><span class="pill ${o.status==='تم التركيب'?'ok':''}">${o.status}</span></span></div>`}
function vOrders(){
  const os=myOrders().sort((a,b)=>b.no-a.no);
  return `<div class="bar"><span class="muted">أمر التشغيل ينشأ من عرض سعر معتمد.</span></div>
  <div class="list"><div class="row q h"><span>رقم</span><span>العميل</span><span>موعد التسليم</span><span>المتبقي على العميل</span><span>الحالة</span></div>
  ${os.map(orderRow).join('')||'<div class="empty">لا توجد أوامر تشغيل.</div>'}</div>`;
}
function itemsTable(x){return `<div class="ox"><table class="it"><tr><th>المكان</th><th>المنتج</th><th>المقاس سم</th><th>الكمية</th><th>العدد</th><th>السعر</th><th>الإجمالي</th></tr>
  ${x.items.map(it=>`<tr><td>${esc(it.room)}</td><td>${esc(it.prod)}</td><td>${it.unit==='قطعة'?'—':it.unit==='م²'?it.w+' × '+it.h:it.w}</td><td>${qty(it)}</td><td>${it.qty}</td><td>${money(it.price)}</td><td>${money(lineTotal(it))}</td></tr>`).join('')}</table></div>`}
function totHtml(x){const t=totals(x);return `<dt>الإجمالي قبل الخصم</dt><dd>${money(t.sub)}</dd><dt>الخصم ${+x.disc||0}%</dt><dd>(${money(t.disc)})</dd><dt>الصافي</dt><dd>${money(t.net)}</dd><dt>ضريبة القيمة المضافة ${r2(CFG.vat_rate*100)}%</dt><dd>${money(t.vat)}</dd><dt class="g">الإجمالي ر.س</dt><dd class="g">${money(t.total)}</dd>`}
function drawCard(){
  const b=$('cardBody');
  if(card.t==='c'){const c=cust(card.id);if(!c)return;
    const fl=S.followups.filter(f=>f.cid===c.id).sort((a,b)=>a.date<b.date?1:-1),ts=S.tasks.filter(t=>t.cid===c.id),qs=S.quotes.filter(x=>x.cid===c.id),os=S.orders.filter(o=>o.cid===c.id);
    $('cardName').textContent=c.name;
    b.innerHTML=`<dl class="kv"><dt>رقم العميل</dt><dd class="num">${c.no}</dd><dt>الجوال</dt><dd class="num">${esc(c.phone)}</dd>
    <dt>الحي</dt><dd>${esc(c.district)||'—'}</dd><dt>النوع</dt><dd>${c.type}</dd><dt>المصدر</dt><dd>${c.source}</dd><dt>المندوب</dt><dd>${esc(uname(c.rep))}</dd>
    <dt>الحالة</dt><dd><span class="pill ${SCLS[c.status]}">${c.status}</span></dd>
    <dt>المتابعة القادمة</dt><dd><span class="pill ${dueCls(c.nextDate)}">${dueTxt(c.nextDate)}</span> ${esc(c.nextAct)}</dd>
    ${c.notes?`<dt>ملاحظات</dt><dd>${esc(c.notes)}</dd>`:''}</dl>
    <div class="acts"><button class="btn pri" data-act="fol" data-id="${c.id}">تسجيل متابعة</button>
    <button class="btn" data-act="newQuote" data-id="${c.id}">عرض سعر جديد</button><button class="btn" data-act="newTask" data-id="${c.id}">مهمة للعميل</button></div>
    <div class="sec">عروض الأسعار</div>${qs.length?`<div class="list">${qs.map(quoteRow).join('')}</div>`:'<p class="muted">لا توجد عروض.</p>'}
    ${os.length?`<div class="sec">أوامر التشغيل</div><div class="list">${os.map(orderRow).join('')}</div>`:''}
    <div class="sec">سجل المتابعات</div>${fl.length?`<ul class="tl">${fl.map(f=>`<li><b>${f.kind}</b> <small>${fmt(f.date)} · ${esc(uname(f.by))}</small>${esc(f.note)}</li>`).join('')}</ul>`:'<p class="muted">لا توجد متابعات مسجلة.</p>'}
    <div class="sec">مهام العميل</div>${ts.length?`<div class="list">${ts.map(taskRow).join('')}</div>`:'<p class="muted">لا توجد مهام.</p>'}`;
  }else if(card.t==='q'){const x=S.quotes.find(k=>k.id===card.id);if(!x)return;const c=cust(x.cid),o=S.orders.find(k=>k.qid===x.id),nk=needsOk(x);
    $('cardName').textContent='عرض سعر رقم '+x.no;
    let acts='';
    if(x.status==='مسودة')acts=`<button class="btn" data-act="editQuote" data-id="${x.id}">تعديل</button>${nk&&isMgr()?`<button class="btn pri" data-act="okDisc" data-id="${x.id}">الموافقة على الخصم</button>`:''}<button class="btn pri" data-act="qSet" data-s="مرسل للعميل" data-id="${x.id}" ${nk?'disabled':''}>إرسال للعميل</button>`;
    else if(x.status==='مرسل للعميل')acts=`<button class="btn pri" data-act="qSet" data-s="معتمد" data-id="${x.id}">العميل وافق</button><button class="btn" data-act="qSet" data-s="مرفوض" data-id="${x.id}">العميل رفض</button><button class="btn" data-act="qSet" data-s="مسودة" data-id="${x.id}">إرجاع للتعديل</button>`;
    else if(x.status==='معتمد')acts=o?`<button class="btn" data-act="open" data-t="o" data-id="${o.id}">فتح أمر التشغيل ${o.no}</button>`:`<button class="btn pri" data-act="toOrder" data-id="${x.id}">تحويل إلى أمر تشغيل</button>`;
    b.innerHTML=`<dl class="kv"><dt>العميل</dt><dd><button class="btn sm" data-act="open" data-t="c" data-id="${c.id}">${esc(c.name)}</button> <span class="num muted">${esc(c.phone)}</span></dd>
    <dt>التاريخ</dt><dd class="num">${fmt(x.date)}</dd><dt>الصلاحية</dt><dd>${x.valid} يوم</dd><dt>أعدّه</dt><dd>${esc(uname(x.by))}</dd><dt>الحالة</dt><dd>${qPill(x)}</dd>${x.notes?`<dt>ملاحظات</dt><dd>${esc(x.notes)}</dd>`:''}</dl>
    ${nk?`<div class="note">الخصم ${x.disc}% أعلى من صلاحية المندوب (${+CFG.rep_discount_limit}%). لا يُرسل العرض قبل موافقة مدير الفرع.</div>`:''}
    ${itemsTable(x)}<dl class="tot">${totHtml(x)}</dl><div class="acts">${acts}<button class="btn" data-act="print" data-id="${x.id}">طباعة / PDF</button></div>`;
  }else{const o=S.orders.find(k=>k.id===card.id);if(!o)return;const x=S.quotes.find(k=>k.id===o.qid),c=cust(o.cid),i=ORD.indexOf(o.status),tot=oTotal(o);
    $('cardName').textContent='أمر تشغيل رقم '+o.no;
    b.innerHTML=`<div class="steps">${ORD.map((s,k)=>`<span class="${k<i?'d':k===i?'n':''}">${s}</span>`).join('')}</div>
    ${oLate(o)?'<div class="note">الأمر متأخر عن موعد التسليم.</div>':''}
    <dl class="kv"><dt>العميل</dt><dd><button class="btn sm" data-act="open" data-t="c" data-id="${c.id}">${esc(c.name)}</button> <span class="num muted">${esc(c.phone)}</span></dd>
    <dt>الحي</dt><dd>${esc(c.district)||'—'}</dd><dt>عرض السعر</dt><dd><button class="btn sm" data-act="open" data-t="q" data-id="${x.id}">رقم ${x.no}</button></dd><dt>تاريخ الأمر</dt><dd class="num">${fmt(o.date)}</dd></dl>
    <div class="inl"><label>موعد التسليم والتركيب<input id="oDue" type="date" value="${o.due}" data-f="due"></label>
    <label>المدفوع من العميل ر.س<input id="oPaid" type="number" min="0" step="0.01" value="${o.paid}" data-f="paid"></label></div>
    <dl class="tot"><dt>إجمالي الأمر</dt><dd>${money(tot)}</dd><dt>المدفوع</dt><dd>(${money(o.paid)})</dd><dt class="g">المتبقي ر.س</dt><dd class="g">${money(tot-o.paid)}</dd></dl>
    <div class="acts">${i<ORD.length-1?`<button class="btn pri" data-act="oNext" data-id="${o.id}">نقل إلى: ${ORD[i+1]}</button>`:'<span class="pill ok">الأمر مكتمل</span>'}${i>0&&i<ORD.length-1?`<button class="btn" data-act="oPrev" data-id="${o.id}">رجوع خطوة</button>`:''}</div>
    <div class="sec">بنود الأمر</div>${itemsTable(x)}`;
  }
}
function opts(el,arr,sel){el.innerHTML=arr.map(([v,t])=>`<option value="${v}" ${v===sel?'selected':''}>${esc(t)}</option>`).join('')}
const staff=()=>USERS.filter(u=>u.active).map(u=>[u.id,u.name+(u.role==='manager'?' (مدير)':'')]);
const newItem=()=>({room:'',prod:PRODUCTS[0].n,unit:PRODUCTS[0].unit,price:PRODUCTS[0].price,w:'',h:'',qty:1});
function drawItems(){
  $('qItems').innerHTML=draft.items.map((it,i)=>`<div class="ir">
   <label>المكان<input id="it-${i}-room" data-i="${i}" data-k="room" value="${esc(it.room)}" placeholder="المجلس" autocomplete="off"></label>
   <label>المنتج<select id="it-${i}-prod" data-i="${i}" data-k="prod">${(prod(it.prod)?[]:[{n:it.prod}]).concat(PRODUCTS).map(p=>`<option ${p.n===it.prod?'selected':''}>${esc(p.n)}</option>`).join('')}</select></label>
   <label>العرض سم<input id="it-${i}-w" type="number" min="0" data-i="${i}" data-k="w" value="${it.w}" ${it.unit==='قطعة'?'disabled':''}></label>
   <label>الارتفاع سم<input id="it-${i}-h" type="number" min="0" data-i="${i}" data-k="h" value="${it.h}" ${it.unit!=='م²'?'disabled':''}></label>
   <label>العدد<input id="it-${i}-qty" type="number" min="1" data-i="${i}" data-k="qty" value="${it.qty}"></label>
   <label>سعر ${it.unit}<input id="it-${i}-price" type="number" min="0" step="0.01" data-i="${i}" data-k="price" value="${it.price}"></label>
   <div class="lt"><small>الإجمالي</small><b id="lt-${i}"></b></div>
   <button type="button" class="btn sm" data-act="delItem" data-i="${i}">حذف</button></div>`).join('');
  drawTotals()}
function drawTotals(){draft.items.forEach((it,i)=>{$('lt-'+i).textContent=money(lineTotal(it))});$('qTot').innerHTML=totHtml(draft);
  $('qWarn').innerHTML=!isMgr()&&(+draft.disc||0)>+CFG.rep_discount_limit?`<div class="note">خصم أعلى من ${+CFG.rep_discount_limit}% يحتاج موافقة مدير الفرع قبل الإرسال.</div>`:''}
function openEditor(){
  $('qTitle').textContent=draft.id?'تعديل عرض سعر رقم '+draft.no:'عرض سعر جديد';$('qErr').textContent='';
  opts($('qCust'),[['','اختر العميل']].concat(myCust().map(c=>[c.id,c.name+' · '+c.phone])),draft.cid);
  $('qValid').value=draft.valid;$('qDisc').value=draft.disc;$('qNotes').value=draft.notes;drawItems();if(!$('dQuote').open)$('dQuote').showModal()}
function show(t,id){card={t,id};drawCard();if(!$('dCard').open)$('dCard').showModal()}

function vSettings(){
  return `<div class="grp">المستخدمون</div><div class="list">${USERS.map(u=>`<div class="row u"><span class="n">${esc(u.name)}${u.id===ME.id?' <small class="muted">(أنت)</small>':''}</span>
   <select data-f="role" data-id="${u.id}" ${u.id===ME.id?'disabled':''} aria-label="الدور"><option value="rep" ${u.role==='rep'?'selected':''}>مندوب</option><option value="manager" ${u.role==='manager'?'selected':''}>مدير</option></select>
   <span><span class="pill ${u.active?'ok':'bad'}">${u.active?'مفعّل':'بانتظار التفعيل'}</span></span>
   <button class="btn sm ${u.active?'':'pri'}" data-act="uTog" data-id="${u.id}" ${u.id===ME.id?'disabled':''}>${u.active?'إيقاف':'تفعيل'}</button></div>`).join('')}</div>
  <div class="grp">المنتجات والأسعار</div>
  <form id="fProd" class="bar"><input id="pName" placeholder="اسم المنتج" autocomplete="off" aria-label="اسم المنتج">
   <select id="pUnit" aria-label="وحدة التسعير">${UNITS.map(u=>`<option>${u}</option>`).join('')}</select>
   <input id="pPrice" type="number" min="0" step="0.01" placeholder="السعر قبل الضريبة" aria-label="السعر" style="flex:0 1 170px"><button class="btn pri">إضافة منتج</button></form>
  <div class="list">${ALLPROD.map(p=>`<div class="row u"><span class="n">${esc(p.n)}</span><span class="muted">سعر ${p.unit}</span>
   <input type="number" min="0" step="0.01" data-f="price" data-id="${p.id}" value="${p.price}" aria-label="سعر ${esc(p.n)}">
   <button class="btn sm" data-act="pTog" data-id="${p.id}">${p.active?'إيقاف':'تفعيل'}</button></div>`).join('')||'<div class="empty">لا توجد منتجات. أضف أول منتج عشان تتفعّل عروض الأسعار.</div>'}</div>
  <div class="grp">إعدادات عامة</div>
  <form id="fCfg" class="list" style="padding:16px"><div class="fg">
   <label>اسم الشركة<input id="gName" value="${esc(CFG.company_name)}" autocomplete="off"></label>
   <label>حد خصم المندوب بدون موافقة %<input id="gDisc" type="number" min="0" max="100" step="0.5" value="${+CFG.rep_discount_limit}"></label>
   <label>الحد الأدنى لمساحة البند م²<input id="gMin" type="number" min="0" step="0.1" value="${+CFG.min_area}"></label>
   <label>نسبة الضريبة %<input id="gVat" type="number" min="0" max="100" step="0.5" value="${r2(CFG.vat_rate*100)}"></label></div>
   <div style="margin-top:12px"><button class="btn pri">حفظ الإعدادات</button></div></form>`;
}
function render(){
  const tabs=['customers','followups','tasks','quotes','orders'].concat(isMgr()?['settings']:[]);
  const h=(location.hash||'#customers').slice(1),v=tabs.includes(h)?h:'customers';
  $('navSet').hidden=!isMgr();
  document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+v));
  tiles();
  $('view').innerHTML={customers:vCustomers,followups:vFollow,tasks:vTasks,quotes:vQuotes,orders:vOrders,settings:vSettings}[v]();
  if(card)drawCard();
}
function printQuote(x){const c=cust(x.cid);
  $('print').innerHTML=`<h1>${esc(CFG.company_name)}</h1><h2>عرض سعر رقم ${x.no}</h2>
  <dl class="kv"><dt>العميل</dt><dd>${esc(c.name)}</dd><dt>الجوال</dt><dd class="num">${esc(c.phone)}</dd><dt>الحي</dt><dd>${esc(c.district)||'—'}</dd>
  <dt>التاريخ</dt><dd class="num">${x.date}</dd><dt>صلاحية العرض</dt><dd>${x.valid} يوم</dd><dt>مسؤول المبيعات</dt><dd>${esc(uname(x.by))}</dd></dl>
  ${itemsTable(x)}<dl class="tot">${totHtml(x)}</dl>${x.notes?`<p>${esc(x.notes)}</p>`:''}`;
  window.print()}

document.addEventListener('click',async e=>{
  const x=e.target.closest('[data-close]');if(x){x.closest('dialog').close();return}
  const b=e.target.closest('[data-act]');if(!b||b.disabled)return;const a=b.dataset.act,id=b.dataset.id;
  if(a==='open')show(b.dataset.t,id);
  else if(a==='newCust'){$('fCust').reset();$('cErr').textContent='';opts($('cRep'),staff(),isMgr()?(USERS.find(u=>u.active&&u.role==='rep')||ME).id:ME.id);$('cRep').disabled=!isMgr();$('dCust').showModal()}
  else if(a==='fol'){folFor=id;const c=cust(id);$('fFol').reset();$('fErr').textContent='';$('folTitle').textContent='تسجيل متابعة: '+c.name;opts($('fStatus'),STATUS.map(s=>[s,s]),c.status==='جديد'?'قيد المتابعة':c.status);$('dFol').showModal()}
  else if(a==='newTask'){$('fTask').reset();$('tErr').textContent='';opts($('tWho'),isMgr()?staff():[[ME.id,ME.name]],id?(cust(id)||{}).rep:ME.id);opts($('tCust'),[['','بدون عميل']].concat(myCust().map(c=>[c.id,c.name])),id||'');$('tDue').value=day(1);$('dTask').showModal()}
  else if(a==='tog'){const v=b.checked;run(async()=>ok(await T('tasks').update({done:v}).eq('id',id)))}
  else if(a==='newQuote'){if(!PRODUCTS.length)return toast(isMgr()?'أضف المنتجات والأسعار من تبويب الإعدادات أولاً.':'لا توجد منتجات مسعّرة بعد. اطلب من المدير إضافتها.',true);
    draft={cid:id||'',valid:7,disc:0,notes:'',items:[newItem()]};openEditor()}
  else if(a==='editQuote'){draft=JSON.parse(JSON.stringify(S.quotes.find(k=>k.id===id)));openEditor()}
  else if(a==='addItem'){if(PRODUCTS.length){draft.items.push(newItem());drawItems()}}
  else if(a==='delItem'){draft.items.splice(+b.dataset.i,1);if(!draft.items.length&&PRODUCTS.length)draft.items.push(newItem());drawItems()}
  else if(a==='okDisc')run(async()=>ok(await T('quotes').update({disc_approved:true}).eq('id',id)));
  else if(a==='qSet'){const k=S.quotes.find(z=>z.id===id),c=cust(k.cid),s=b.dataset.s;run(async()=>{
    ok(await T('quotes').update({status:s}).eq('id',id));
    if(s==='مرسل للعميل'&&c.status!=='متعاقد')ok(await T('customers').update(Object.assign({status:'عرض سعر مرسل'},c.nextDate?{}:{next_date:day(2),next_action:'متابعة رد العميل على العرض'})).eq('id',c.id))})}
  else if(a==='toOrder'){const k=S.quotes.find(z=>z.id===id),c=cust(k.cid);let oid;
    if(await run(async()=>{const o=ok(await T('orders').insert({quote_id:+k.id,customer_id:+k.cid,due:day(10)}).select().single());oid=String(o.id);
      ok(await T('customers').update({status:'متعاقد',next_date:null,next_action:''}).eq('id',c.id));
      const who=isMgr()?c.rep:ME.id;ok(await T('tasks').insert({title:'تحصيل العربون لأمر التشغيل '+o.id,customer_id:+c.id,assignee:who,due:day(1)}))}))show('o',oid)}
  else if(a==='oNext'||a==='oPrev'){const o=S.orders.find(k=>k.id===id),s=ORD[ORD.indexOf(o.status)+(a==='oNext'?1:-1)];run(async()=>ok(await T('orders').update({status:s}).eq('id',id)))}
  else if(a==='print')printQuote(S.quotes.find(k=>k.id===id));
  else if(a==='uTog'){const u=USERS.find(k=>k.id===id);run(async()=>ok(await T('profiles').update({active:!u.active}).eq('id',id)))}
  else if(a==='pTog'){const p=ALLPROD.find(k=>k.id===id);run(async()=>ok(await T('products').update({active:!p.active}).eq('id',id)))}
  else if(a==='logout'){await sb.auth.signOut()}
  else if(a==='authMode'){document.body.dataset.auth=b.dataset.m;$('aErr').textContent='';$('aMsg').textContent=''}
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.row[role=button]'))e.target.click()});
$('view').addEventListener('input',e=>{if(e.target.id==='q'){q=e.target.value.trim();const p=e.target.selectionStart;render();const n=$('q');n.focus();n.setSelectionRange(p,p)}});
$('view').addEventListener('change',e=>{const t=e.target,f=t.dataset.f,id=t.dataset.id;
  if(t.id==='fs'){fs=t.value;render()}else if(t.id==='fq'){fq=t.value;render()}
  else if(f==='role')run(async()=>ok(await T('profiles').update({role:t.value}).eq('id',id)));
  else if(f==='price'){const v=+t.value;if(!(v>=0))return toast('السعر غير صحيح.',true);run(async()=>ok(await T('products').update({price:v}).eq('id',id)))}});
$('view').addEventListener('submit',e=>{e.preventDefault();
  if(e.target.id==='fProd'){const name=$('pName').value.trim(),price=+$('pPrice').value;if(!name)return toast('اكتب اسم المنتج.',true);if(!($('pPrice').value!==''&&price>=0))return toast('اكتب سعر المنتج.',true);
    run(async()=>ok(await T('products').insert({name,unit:$('pUnit').value,price})))}
  if(e.target.id==='fCfg'){const company_name=$('gName').value.trim()||'Secret';
    run(async()=>ok(await T('settings').update({company_name,rep_discount_limit:Math.min(100,Math.max(0,+$('gDisc').value||0)),min_area:Math.max(0,+$('gMin').value||0),vat_rate:Math.min(1,Math.max(0,(+$('gVat').value||0)/100))}).eq('id',1))).then(k=>k&&toast('تم حفظ الإعدادات.'))}});
$('cardBody').addEventListener('change',e=>{const f=e.target.dataset.f;if(!f||!card||card.t!=='o')return;const id=card.id;
  if(f==='due'&&e.target.value){const v=e.target.value;run(async()=>ok(await T('orders').update({due:v}).eq('id',id)))}
  if(f==='paid'){const v=Math.max(0,r2(+e.target.value||0));run(async()=>ok(await T('orders').update({paid:v}).eq('id',id)))}});
$('dQuote').addEventListener('input',e=>{const t=e.target,k=t.dataset.k;
  if(k){const it=draft.items[+t.dataset.i];it[k]=t.value;if(k==='prod'){const p=prod(t.value);if(p){it.unit=p.unit;it.price=p.price}drawItems()}else drawTotals()}
  else if(t.id==='qDisc'){draft.disc=t.value;drawTotals()}});
$('dCard').addEventListener('close',()=>{card=null});
$('fCust').addEventListener('submit',async e=>{e.preventDefault();const E=$('cErr');E.textContent='';
  const name=$('cName').value.trim(),phone=$('cPhone').value.trim();
  if(!name)return E.textContent='اكتب اسم العميل.';
  if(!/^05\d{8}$/.test(phone))return E.textContent='رقم الجوال لازم يكون 10 أرقام ويبدأ بـ 05.';
  const row={name,phone,district:$('cDistrict').value.trim(),type:$('cType').value,source:$('cSource').value,rep_id:isMgr()?$('cRep').value:ME.id,notes:$('cNotes').value.trim(),next_date:day(0),next_action:'اتصال أول'};
  if(await run(async()=>{const own=ok(await sb.rpc('phone_owner',{p:phone}));if(own)throw new Error('الرقم مسجل مسبقاً باسم: '+own);ok(await T('customers').insert(row))},E))$('dCust').close()});
$('fFol').addEventListener('submit',async e=>{e.preventDefault();const E=$('fErr');E.textContent='';
  const note=$('fNote').value.trim(),st=$('fStatus').value,nx=$('fNext').value,kind=$('fKind').value,act=$('fNextAct').value.trim(),cid=folFor;
  if(!note)return E.textContent='اكتب ملخص ما حصل في المتابعة.';
  if(!nx&&st!=='متعاقد'&&st!=='غير مهتم')return E.textContent='حدد تاريخ المتابعة القادمة، أو غيّر الحالة إلى متعاقد أو غير مهتم.';
  if(await run(async()=>{ok(await T('followups').insert({customer_id:+cid,kind,note}));ok(await T('customers').update({status:st,next_date:nx||null,next_action:nx?act:''}).eq('id',cid))},E))$('dFol').close()});
$('fTask').addEventListener('submit',async e=>{e.preventDefault();const E=$('tErr');E.textContent='';
  const title=$('tTitle').value.trim();if(!title)return E.textContent='اكتب عنوان المهمة.';
  const row={title,customer_id:$('tCust').value?+$('tCust').value:null,assignee:$('tWho').value,due:$('tDue').value||null};
  if(await run(async()=>ok(await T('tasks').insert(row)),E))$('dTask').close()});
$('fQuote').addEventListener('submit',async e=>{e.preventDefault();const E=$('qErr');E.textContent='';
  draft.cid=$('qCust').value;draft.valid=Math.max(1,+$('qValid').value||7);draft.disc=Math.min(100,Math.max(0,+$('qDisc').value||0));draft.notes=$('qNotes').value.trim();
  if(!draft.cid)return E.textContent='اختر العميل.';
  const bad=draft.items.findIndex(it=>lineTotal(it)<=0);
  if(bad>=0)return E.textContent='البند '+(bad+1)+' ناقص: تأكد من المقاسات والعدد والسعر.';
  const d=draft,head={customer_id:+d.cid,valid_days:d.valid,discount:d.disc,notes:d.notes};let qid=d.id;
  if(await run(async()=>{
    if(qid){ok(await T('quotes').update(head).eq('id',qid));ok(await T('quote_items').delete().eq('quote_id',qid))}
    else qid=String(ok(await T('quotes').insert(head).select().single()).id);
    ok(await T('quote_items').insert(d.items.map((it,i)=>({quote_id:+qid,position:i,room:it.room||'',product:it.prod,unit:it.unit,price:+it.price||0,width:+it.w||0,height:+it.h||0,qty:+it.qty||1}))))},E)){draft=null;$('dQuote').close();show('q',qid)}});
addEventListener('hashchange',()=>{if(ME)render()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ME&&ME.active&&!busy&&!document.querySelector('dialog[open]'))loadAll().then(render).catch(()=>{})});

/* ===== الدخول ===== */
function screen(s){document.body.dataset.screen=s}
async function enter(){
  let u=null;try{u=((await sb.auth.getSession()).data.session||{}).user}catch(e){}
  if(!u){ME=null;return screen('auth')}
  try{const p=ok(await T('profiles').select('*').eq('id',u.id).maybeSingle());
    if(!p){ME=null;$('pendMsg').textContent='الحساب غير مكتمل. تواصل مع مدير النظام.';return screen('pending')}
    ME={id:p.id,name:p.full_name,role:p.role,active:p.active};S.me=ME.id;
    if(!ME.active){$('pendMsg').textContent='أهلاً '+ME.name+'. حسابك مسجّل وبانتظار تفعيل المدير.';return screen('pending')}
    await loadAll();$('whoName').textContent=ME.name+(isMgr()?' · مدير':' · مندوب');screen('app');render()}
  catch(e){$('aErr').textContent='تعذر الاتصال بالنظام: '+e.message;screen('auth')}
}
$('fAuth').addEventListener('submit',async e=>{e.preventDefault();const E=$('aErr'),M=$('aMsg');E.textContent='';M.textContent='';
  const up=document.body.dataset.auth==='up',email=$('aEmail').value.trim(),password=$('aPass').value,full_name=$('aName').value.trim();
  if(up&&!full_name)return E.textContent='اكتب اسمك.';
  if(!email||!password)return E.textContent='اكتب البريد وكلمة المرور.';
  if(up&&password.length<8)return E.textContent='كلمة المرور 8 أحرف على الأقل.';
  $('aBtn').disabled=true;
  try{const r=up?await sb.auth.signUp({email,password,options:{data:{full_name},emailRedirectTo:location.origin+location.pathname}}):await sb.auth.signInWithPassword({email,password});
    if(r.error)E.textContent=/Invalid login/.test(r.error.message)?'البريد أو كلمة المرور غير صحيحة.':/already registered/.test(r.error.message)?'البريد مسجّل مسبقاً. سجّل دخولك.':/not confirmed/.test(r.error.message)?'أكّد بريدك من الرسالة اللي وصلتك ثم سجّل دخولك.':r.error.message;
    else if(!r.data.session)M.textContent='تم إنشاء الحساب. افتح رسالة التأكيد في بريدك ثم سجّل دخولك.';
    else{$('aPass').value='';await enter()}}
  finally{$('aBtn').disabled=false}});
sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'){ME=null;for(const d of document.querySelectorAll('dialog[open]'))d.close();screen('auth')}});
enter();
