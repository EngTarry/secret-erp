/* Secret ERP — الإصدار 2. البيانات والصلاحيات في Supabase، والحماية مفروضة على الجداول نفسها. */
const SB_URL='https://ojkoziceccsbnidteecf.supabase.co';
const SB_KEY='sb_publishable_kYkSVXnb5eVhkMtQ4fVTcA_7VMi_NOp'; /* مفتاح عام مصمم ليظهر في المتصفح */
const sb=supabase.createClient(SB_URL,SB_KEY);

const STAGES=['في الانتظار','جاري العمل','عرض سعر','متعاقد','ملغي'];
const SCLS={'في الانتظار':'mut','جاري العمل':'info','عرض سعر':'warn','متعاقد':'ok','ملغي':'bad'};
const QCLS={'مسودة':'mut','مرسل للعميل':'warn','معتمد':'ok','مرفوض':'bad','ملغي':'bad'};
const OFLOW=['مسودة','بانتظار الموافقة','معتمد','في المصنع','جاهز للتركيب','تم التركيب'];
const OCLS={'مسودة':'mut','بانتظار الموافقة':'warn','معتمد':'info','في المصنع':'info','جاهز للتركيب':'info','تم التركيب':'ok','ملغي':'bad'};
const REASONS=['كنسل بسبب السعر','كنسل الزيارة','تأجيل','اشترى من غيرنا'];
const SOURCES=['معرض','ميداني','تسويق','توصية','مشروع'];
let USERS=[],STYLES=[],FABRICS=[],ME=null;
let CFG={company_name:'Secret',vat_rate:0.15,rep_discount_limit:10,tall_pct:25,bundle_pct:10,valid_days:10,deposit_pct:70,terms:'',side_m:0.25,head_cm:10,hem_cm:20,seam_cm:4,fabric_share:50};
let S={customers:[],followups:[],quotes:[],orders:[]},sheet=null,draft=null,odraft=null;

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iso=d=>{const x=new Date(d.getTime()-d.getTimezoneOffset()*6e4);return x.toISOString().slice(0,10)};
const day=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
const r2=n=>Math.round((+n||0)*100)/100;
const money=n=>r2(n).toLocaleString('en',{minimumFractionDigits:2,maximumFractionDigits:2});
const num=n=>r2(n).toLocaleString('en');
const fmtD=s=>s?s.slice(8,10)+'/'+s.slice(5,7):'—';
const fmtDT=s=>{if(!s)return'—';const d=new Date(s),t=iso(d);const hm=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');return(t===day(0)?'اليوم':t===day(1)?'بكرة':t===day(-1)?'أمس':fmtD(t))+' '+hm};
const localDT=d=>{const x=new Date(d.getTime()-d.getTimezoneOffset()*6e4);return x.toISOString().slice(0,16)};
const uname=id=>(USERS.find(u=>u.id===id)||{}).name||'—';
const isMgr=()=>!!ME&&ME.role==='manager';
const cust=id=>S.customers.find(c=>c.id===id);
const quote=id=>S.quotes.find(q=>q.id===id);
const order=id=>S.orders.find(o=>o.id===id);
const fab=c=>FABRICS.find(f=>f.code===c);
const fabLabel=c=>{const f=fab(c);return f&&f.name?f.name:c};
const I={home:'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',users:'M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M21 20v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',flow:'M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z',doc:'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6',box:'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',gear:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19 12a7 7 0 0 0-.1-1.3l2-1.5-2-3.4-2.3.9a7 7 0 0 0-2.3-1.3L14 3h-4l-.3 2.4a7 7 0 0 0-2.3 1.3l-2.3-.9-2 3.4 2 1.5a7 7 0 0 0 0 2.6l-2 1.5 2 3.4 2.3-.9a7 7 0 0 0 2.3 1.3L10 21h4l.3-2.4a7 7 0 0 0 2.3-1.3l2.3.9 2-3.4-2-1.5c.1-.4.1-.9.1-1.3',bell:'M18 9a6 6 0 1 0-12 0c0 6-3 7-3 7h18s-3-1-3-7M10 20a2 2 0 0 0 4 0',plus:'M12 5v14M5 12h14',x:'M6 6l12 12M18 6L6 18',clock:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2',at:'M16 12a4 4 0 1 0-1.2 2.8M16 8v5a2.5 2.5 0 0 0 5 0v-1a9 9 0 1 0-3.5 7.1',check:'M5 12l5 5 9-10',back:'M9 14l-4-4 4-4M5 10h9a5 5 0 0 1 0 10h-2',pin:'M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',phone:'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',print:'M7 9V3h10v6M7 18H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M7 14h10v7H7z',out:'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9'};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[n]}"/></svg>`;
const pill=(t,c)=>`<span class="pill ${c||''}">${esc(t)}</span>`;

/* ===== التسعير: بمتر العرض، السعر شامل المسار والتركيب =====
   كمية القماش لكل طبقة:
     المفرود L = العرض × الكسرة + عدد الفتحات × حواشي القطعة
     القصّة  D = الارتفاع + طيّة الراس + طيّة الكلفة
     لو D ≤ عرض الرول: قطعة واحدة بالعرض، الكمية = L
     وإلا شرائح طولية: العدد N = تقريب لأعلى (L × 0.98 ÷ (عرض الرول − الوصلة))، الكمية = N × D
   زيادة السعر عند الشرائح = حصة القماش من السعر × (الكمية ÷ L − 1). الطبقتان معاً بخصم العرض.
   البنود القديمة بلا fx تبقى على النسبة الثابتة المحفوظة معها. */
const fxNow=style=>{const st=STYLES.find(s=>s.name===style);return{F:+(st&&st.full)||3,side:+CFG.side_m||0,head:+CFG.head_cm||0,hem:+CFG.hem_cm||0,seam:+CFG.seam_cm||0,share:+CFG.fabric_share||0}};
function fabQty(it,roll,nn){const x=it.fx,w=+it.w||0,h=+it.h||0,n=nn||(+it.panels===1?1:2),R=(+roll||0)/100;
  const L=w*x.F+n*x.side,D=h+(x.head+x.hem)/100;
  if(!(w>0&&h>0))return{L:0,D:0,N:0,Q:0,k:1};
  if(!(R>0)||D<=R+1e-9)return{L:r2(L),D:r2(D),N:0,Q:r2(L),k:1};
  const N=Math.max(1,Math.ceil(L*0.98/Math.max(0.1,R-x.seam/100)-1e-9)),Q=N*D; /* سماح 2% من الكسرة قبل إضافة شريحة كاملة */
  return{L:r2(L),D:r2(D),N,Q:r2(Q),k:1+x.share/100*(Q/L-1)}}
/* الكمية بعدد الفتحات الفعلي، ومعامل السعر محسوب على فتحتين دائماً حتى ما يتغير سعر المتر بتغيير الفتح */
const layer=(it,roll)=>Object.assign(fabQty(it,roll),{k:fabQty(it,roll,2).k});
function calc(it){
  const w=+it.w||0,h=+it.h||0,q=+it.qty||0;let k1=1,k2=1,t1=false,t2=false,g1=null,g2=null;
  if(it.fx){if(it.f1){g1=layer(it,it.roll1);k1=g1.k;t1=g1.N>0}if(it.f2){g2=layer(it,it.roll2);k2=g2.k;t2=g2.N>0}}
  else{const up=1+(+it.tall||0)/100;t1=!!it.f1&&+it.roll1>0&&h*100>+it.roll1;t2=!!it.f2&&+it.roll2>0&&h*100>+it.roll2;k1=t1?up:1;k2=t2?up:1}
  const p1=it.f1?(+it.base1||0)*k1:0,p2=it.f2?(+it.base2||0)*k2:0;
  const both=!!it.f1&&!!it.f2,full=p1+p2,per=both?full*(1-(+it.bundle||0)/100):full;
  return{t1,t2,tall:t1||t2,both,g1,g2,up:r2((Math.max(k1,k2)-1)*100),p1:r2(p1),p2:r2(p2),full:r2(full),per:r2(per),total:r2(q*w*per),save:r2(q*w*(full-per))};
}
/* سطر كمية القماش للعرض الداخلي وأمر التشغيل */
const qtyTxt=(it,c)=>!it.fx?'':[[it.f1,c.g1],[it.f2,c.g2]].filter(x=>x[0]&&x[1]&&x[1].Q>0).map(([f,g])=>fabLabel(f)+': '+num(g.Q*(+it.qty||1))+' م'+(g.N?' ('+g.N+' شرائح × '+num(g.D)+' م)':' (قطعة بالعرض، القصّة '+num(g.D)+' م)')).join(' · ');
const tallPill=(it,c)=>c.tall?pill(it.fx?'الارتفاع أعلى من الرول: شرائح طولية +'+c.up+'%':'ارتفاع أعلى من عرض القماش +'+it.tall+'%','warn'):'';
function totals(items,disc){const sub=r2(items.reduce((a,it)=>a+calc(it).total,0)),d=r2(sub*(+disc||0)/100),net=r2(sub-d),vat=r2(net*CFG.vat_rate);return{sub,disc:d,net,vat,total:r2(net+vat)}}
const qTot=q=>totals(q.items,q.disc).total;
const oTot=o=>totals(o.items,o.disc).total;
const needsOk=q=>(+q.disc||0)>+CFG.rep_discount_limit&&!q.discOk;
const qExpired=q=>q.status==='مرسل للعميل'&&q.date<day(-q.valid);
function reprice(it){const st=STYLES.find(s=>s.name===it.style),a=fab(it.f1),b=fab(it.f2);
  if(a){it.base1=st?+(a.prices[st.id]||0):0;it.roll1=a.roll}else if(!it.f1){it.base1=0;it.roll1=0}
  if(b){it.base2=st?+(b.prices[st.id]||0):0;it.roll2=b.roll}else if(!it.f2){it.base2=0;it.roll2=0}
  it.tall=0;it.bundle=+CFG.bundle_pct;it.fx=fxNow(it.style)}

/* ===== القاعدة ===== */
const ok=r=>{if(r.error)throw new Error(r.error.message);return r.data};
const T=t=>sb.from(t);
function legacyItem(i){const w=+i.width,h=+i.height,q=+i.qty,p=+i.price;const t=i.unit==='م²'?q*Math.max(w*h/1e4,1)*p:i.unit==='متر طولي'?q*w/100*p:q*p;
  return{room:i.room,style:'',f1:i.product||'بند',f2:'',base1:r2(t),base2:0,roll1:0,roll2:0,tall:0,bundle:0,w:1,h:'',qty:1,note:'',legacy:true}}
const mapItem=i=>(i.fabric1==null&&i.fabric2==null&&i.product)?legacyItem(i):{id:i.id,room:i.room,style:i.style,f1:i.fabric1||'',f2:i.fabric2||'',base1:+i.base1,base2:+i.base2,roll1:+i.roll1,roll2:+i.roll2,tall:+i.tall_pct,bundle:+i.bundle_pct,w:+i.width||'',h:+i.height||'',qty:+i.qty,note:i.note||'',panels:+i.panels||2,fx:i.fx||null,estW:+i.est_width||0,estH:+i.est_height||0,mount:i.mount||'',direction:i.direction||''};
const itemRow=(it,i)=>({position:i,room:it.room||'',style:it.style||'',fabric1:it.f1||null,fabric2:it.f2||null,base1:+it.base1||0,base2:+it.base2||0,roll1:+it.roll1||0,roll2:+it.roll2||0,tall_pct:+it.tall||0,bundle_pct:+it.bundle||0,width:+it.w||0,height:+it.h||0,qty:+it.qty||1,note:it.note||'',panels:+it.panels===1?1:2,fx:it.fx||null});
const byPos=(a,b)=>a.position-b.position;
async function loadAll(){
  const [pr,cu,fo,qu,or,st,fb,cf]=await Promise.all([
    T('profiles').select('*').order('created_at'),T('customers').select('*'),T('followups').select('*').order('created_at'),
    T('quotes').select('*, quote_items(*)'),T('orders').select('*, order_items(*)'),
    T('styles').select('*').order('id'),T('fabrics').select('*').order('code'),T('settings').select('*').eq('id',1).maybeSingle()]);
  USERS=ok(pr).map(p=>({id:p.id,name:p.full_name,role:p.role,active:p.active}));
  STYLES=ok(st).map(s=>({id:String(s.id),name:s.name,active:s.active,full:+s.fullness||3}));
  FABRICS=ok(fb).map(f=>({id:String(f.id),code:f.code,name:f.name,roll:+f.roll_width,prices:f.prices||{},active:f.active}));
  if(ok(cf))CFG=Object.assign({},CFG,cf.data);
  const d=s=>iso(new Date(s));
  S.customers=ok(cu).map(c=>({id:String(c.id),no:c.id,name:c.name,phone:c.phone,district:c.district,city:c.city||'',map:c.map_url||'',source:c.source,status:c.status,rep:c.rep_id,notes:c.notes,reason:c.cancel_reason||'',by:c.created_by,at:c.created_at,last:c.last_contact}));
  S.followups=ok(fo).map(f=>({id:String(f.id),cid:String(f.customer_id),by:f.created_by,at:f.created_at,note:f.note,to:f.to_user,cc:f.cc_user,remind:f.remind_at,open:f.open,seen:f.seen}));
  S.quotes=ok(qu).map(q=>({id:String(q.id),no:q.id,cid:String(q.customer_id),by:q.created_by,date:d(q.created_at),valid:q.valid_days,disc:+q.discount,discOk:q.disc_approved,notes:q.notes,status:q.status,items:(q.quote_items||[]).sort(byPos).map(mapItem)}));
  S.orders=ok(or).map(o=>({id:String(o.id),no:o.id,qid:String(o.quote_id),cid:String(o.customer_id),by:o.created_by,date:d(o.created_at),due:o.due,status:o.status,paid:+o.paid,disc:+o.discount,note:o.note||'',ret:o.return_note||'',items:(o.order_items||[]).sort(byPos).map(mapItem)}));
  $('brandName').textContent=CFG.company_name;document.title=CFG.company_name+' ERP';
}
let toastT;
function toast(msg,bad){const t=$('toast');t.textContent=msg;t.className='toast on'+(bad?' bad':'');clearTimeout(toastT);toastT=setTimeout(()=>t.className='toast',bad?7000:2400)}
let busy=false;
async function run(fn,errEl){
  if(busy)return false;busy=true;document.body.classList.add('busy');if(errEl)errEl.textContent='';
  try{await fn();await loadAll();render();return true}
  catch(e){const m=/duplicate key/.test(e.message)?'القيمة مسجلة مسبقاً.':/row-level security|permission denied/.test(e.message)?'ما عندك صلاحية لهذه العملية.':e.message;if(errEl)errEl.textContent=m;else toast(m,true);return false}
  finally{busy=false;document.body.classList.remove('busy')}
}

/* ===== مشتقات ===== */
const myCust=()=>S.customers.filter(c=>isMgr()||c.rep===ME.id);
const mine=cid=>!!cust(cid)&&(isMgr()||cust(cid).rep===ME.id);
const myQuotes=()=>S.quotes.filter(q=>mine(q.cid));
const myOrders=()=>S.orders.filter(o=>mine(o.cid));
const openFU=cid=>{for(let i=S.followups.length-1;i>=0;i--){const f=S.followups[i];if(f.cid===cid&&f.open)return f}return null};
const due=f=>!!f&&!!f.remind&&new Date(f.remind)<=new Date();
const active=c=>c.status!=='ملغي'&&c.status!=='متعاقد';
function findCust(q,lim){q=q.trim();if(!q)return[];const dg=/^\d+$/.test(q);
  return myCust().filter(c=>dg?(c.phone.startsWith(q)||c.phone.startsWith('0'+q)):(c.name.includes(q)||c.district.includes(q))).slice(0,lim||8)}
/* ما يحتاج إجراء من المستخدم الحالي */
function actions(){const a=[],me=ME.id;
  for(const o of myOrders()){
    if(isMgr()&&o.status==='بانتظار الموافقة')a.push({tone:'warn',icon:'box',title:'أمر تشغيل '+o.no+' بانتظار موافقتك',sub:cust(o.cid).name+' · '+uname(o.by),t:'o',id:o.id});
    if(o.by===me&&o.status==='مسودة')a.push({tone:o.ret?'bad':'info',icon:o.ret?'back':'box',title:o.ret?'أمر تشغيل '+o.no+' رجع لك من المدير':'أمر تشغيل '+o.no+' ينتظر المقاسات الفعلية',sub:cust(o.cid).name+(o.ret?' · '+o.ret:''),t:'o',id:o.id})}
  for(const q of myQuotes()){
    if(isMgr()&&q.status==='مسودة'&&needsOk(q))a.push({tone:'warn',icon:'doc',title:'خصم '+q.disc+'% بانتظار موافقتك',sub:'عرض '+q.no+' · '+cust(q.cid).name,t:'q',id:q.id});
    if(!isMgr()&&q.status==='معتمد'&&!S.orders.some(o=>o.qid===q.id&&o.status!=='ملغي'))a.push({tone:'ok',icon:'check',title:'عرض '+q.no+' معتمد: أنشئ أمر التشغيل',sub:cust(q.cid).name,t:'q',id:q.id});
    if(qExpired(q)&&(q.by===me||cust(q.cid).rep===me))a.push({tone:'mut',icon:'clock',title:'عرض '+q.no+' انتهت صلاحيته',sub:cust(q.cid).name,t:'q',id:q.id})}
  for(const c of myCust()){const f=openFU(c.id);if(!f)continue;
    if((f.to===me||f.cc===me)&&!f.seen&&f.by!==me)a.push({tone:'info',icon:'at',title:(f.to===me?'إشارة من ':'نسخة من ')+uname(f.by),sub:c.name+' · '+f.note,t:'c',id:c.id,at:f.at});
    else if(due(f)&&(c.rep===me||f.to===me||f.by===me))a.push({tone:'bad',icon:'clock',title:'تذكير: '+c.name,sub:fmtDT(f.remind)+' · '+f.note,t:'c',id:c.id,at:f.remind})}
  return a}
/* عملاء نشطون بلا تذكير قادم ولا تواصل منذ 7 أيام */
function forgotten(){const lim=Date.now()-7*864e5;return myCust().filter(c=>{if(!active(c))return false;const f=openFU(c.id);if(f&&f.remind&&new Date(f.remind)>new Date())return false;return new Date(c.last||c.at).getTime()<lim})}

/* ===== الشاشات ===== */
const rowC=c=>{const f=openFU(c.id);return `<button class="row rc" data-act="open" data-t="c" data-id="${c.id}">
  <span class="av">${esc(c.name.trim()[0]||'؟')}</span><span class="grow"><b>${esc(c.name)}</b><small><span class="num">${esc(c.phone)}</span>${c.district?' · '+esc(c.district):''}</small></span>
  ${isMgr()?`<span class="hide-s muted">${esc(uname(c.rep))}</span>`:''}
  <span class="hide-s">${f&&f.remind&&active(c)?pill(fmtDT(f.remind),due(f)?'bad':'mut'):''}</span>${pill(c.status,SCLS[c.status])}</button>`};
const rowQ=q=>`<button class="row" data-act="open" data-t="q" data-id="${q.id}"><span class="no num">${q.no}</span>
  <span class="grow"><b>${esc(cust(q.cid).name)}</b><small>${fmtD(q.date)} · ${q.items.length} ستارة${isMgr()?' · '+esc(uname(q.by)):''}</small></span>
  <b class="num">${money(qTot(q))}</b>${q.status==='مسودة'&&needsOk(q)?pill('خصم ينتظر المدير','bad'):qExpired(q)?pill('منتهي','mut'):pill(q.status,QCLS[q.status])}</button>`;
const rowO=o=>`<button class="row" data-act="open" data-t="o" data-id="${o.id}"><span class="no num">${o.no}</span>
  <span class="grow"><b>${esc(cust(o.cid).name)}</b><small>تسليم ${fmtD(o.due)}${isMgr()?' · '+esc(uname(o.by)):''}</small></span>
  <b class="num">${money(oTot(o))}</b>${pill(o.status,OCLS[o.status])}</button>`;
const empty=t=>`<div class="empty">${t}</div>`;
const actRow=a=>`<button class="row act ${a.tone}" data-act="open" data-t="${a.t}" data-id="${a.id}"><span class="ai">${ic(a.icon)}</span><span class="grow"><b>${esc(a.title)}</b><small>${esc(a.sub)}</small></span></button>`;

function vHome(){
  const cs=myCust(),act=actions(),hr=new Date().getHours(),os=myOrders(),qs=myQuotes(),fg=isMgr()?forgotten():[];
  const run=os.filter(o=>['معتمد','في المصنع','جاهز للتركيب'].includes(o.status));
  const sold=os.filter(o=>!['مسودة','بانتظار الموافقة','ملغي'].includes(o.status)&&o.date.slice(0,7)===day(0).slice(0,7)).reduce((a,o)=>a+oTot(o),0);
  const kp=(n,l,go,tone)=>`<a class="kpi ${tone||''}" href="#${go}"><b class="num">${n}</b><span>${l}</span></a>`;
  return `<div class="hello"><div><h1>${hr<12?'صباح الخير':'مساء الخير'}، ${esc(ME.name.split(' ')[0])}</h1>
   <p>${act.length?'عندك '+act.length+' '+(act.length>10?'بند':'بنود')+' تحتاج إجراء.':'ما في شيء معلّق عليك الآن.'}</p></div>
   <button class="btn gold" data-act="newCust">${ic('plus')}عميل جديد</button></div>
  <div class="kpis">${kp(cs.filter(active).length,'عملاء في المسار','pipeline')}${kp(qs.filter(q=>q.status==='مرسل للعميل'&&!qExpired(q)).length,'عروض بانتظار رد العميل','quotes')}
   ${kp(run.length,'أوامر قيد التنفيذ','orders')}${kp(num(sold),'مبيعات الشهر شاملة الضريبة','orders','wide')}</div>
  <div class="cols"><section><h2>يحتاج إجراء منك</h2><div class="list">${act.map(actRow).join('')||empty('كل شيء تمام.')}</div></section>
  <section>${isMgr()?`<h2>عملاء بلا متابعة من 7 أيام</h2><div class="list">${fg.slice(0,8).map(rowC).join('')||empty('ما في عميل منسي.')}</div>`
   :`<h2>متابعاتي القادمة</h2><div class="list">${cs.filter(c=>active(c)&&openFU(c.id)&&openFU(c.id).remind&&!due(openFU(c.id))).sort((a,b)=>openFU(a.id).remind<openFU(b.id).remind?-1:1).slice(0,8).map(rowC).join('')||empty('ما في متابعات مجدولة.')}</div>`}</section></div>`;
}
let fq='',fst='',fqs='';
function vCustomers(){
  const cs=myCust().filter(c=>(!fst||c.status===fst)&&(!fq||findCust(fq,1e4).includes(c))).sort((a,b)=>b.no-a.no);
  return `<div class="head"><h1>العملاء</h1><button class="btn gold" data-act="newCust">${ic('plus')}عميل جديد</button></div>
  <div class="tools"><input id="fq" type="search" inputmode="search" placeholder="رقم الجوال أو الاسم" value="${esc(fq)}" aria-label="بحث">
   <div class="chips">${['',...STAGES].map(s=>`<button class="chip ${s===fst?'on':''}" data-act="fst" data-s="${s}">${s||'الكل'}</button>`).join('')}</div></div>
  <div class="list">${cs.map(rowC).join('')||empty('لا يوجد عملاء بهذه الشروط.')}</div>`;
}
function vPipeline(){
  const cols=STAGES.slice(0,4);
  return `<div class="head"><h1>مسار العملاء</h1><p class="muted">الحالة تتحرك لحالها: أول متابعة، ثم عرض سعر، ثم أمر تشغيل معتمد.</p></div>
  <div class="board">${cols.map(s=>{const cs=myCust().filter(c=>c.status===s).sort((a,b)=>{const x=openFU(a.id),y=openFU(b.id);return (x&&x.remind||'9')<(y&&y.remind||'9')?-1:1});
   return `<section class="col"><h3>${pill(s,SCLS[s])}<span class="num">${cs.length}</span></h3>${cs.map(c=>{const f=openFU(c.id);return `<button class="card" data-act="open" data-t="c" data-id="${c.id}"><b>${esc(c.name)}</b><small><span class="num">${esc(c.phone)}</span></small>
    ${f?`<p>${esc(f.note)}</p>`:''}<span class="cf">${isMgr()?`<i>${esc(uname(c.rep))}</i>`:'<i></i>'}${f&&f.remind?pill(fmtDT(f.remind),due(f)?'bad':'mut'):s==='متعاقد'?'':pill('بلا تذكير','warn')}</span></button>`}).join('')||'<div class="none">فارغ</div>'}</section>`}).join('')}</div>`;
}
function vQuotes(){
  const qs=myQuotes().filter(q=>!fqs||q.status===fqs).sort((a,b)=>b.no-a.no);
  return `<div class="head"><h1>عروض الأسعار</h1><button class="btn gold" data-act="newQuote">${ic('plus')}عرض سعر</button></div>
  <div class="tools"><div class="chips">${['',...Object.keys(QCLS)].map(s=>`<button class="chip ${s===fqs?'on':''}" data-act="fqs" data-s="${s}">${s||'الكل'}</button>`).join('')}</div></div>
  <div class="list">${qs.map(rowQ).join('')||empty('لا توجد عروض.')}</div>`;
}
function vOrders(){
  const os=myOrders().sort((a,b)=>b.no-a.no),w=os.filter(o=>o.status==='بانتظار الموافقة');
  return `<div class="head"><h1>أوامر التشغيل</h1><p class="muted">المندوب ينشئ الأمر من عرض معتمد ويدخل المقاسات الفعلية، والمدير يوافق.</p></div>
  ${isMgr()&&w.length?`<h2>تحتاج موافقتك</h2><div class="list hl">${w.map(rowO).join('')}</div><h2>كل الأوامر</h2>`:''}
  <div class="list">${os.map(rowO).join('')||empty('لا توجد أوامر تشغيل.')}</div>`;
}
function vSettings(){
  const act=STYLES.filter(s=>s.active);
  return `<div class="head"><h1>الإعدادات</h1></div>
  <h2>الفريق</h2><div class="list">${USERS.map(u=>`<div class="row"><span class="av">${esc(u.name.trim()[0]||'؟')}</span><span class="grow"><b>${esc(u.name)}</b>${u.id===ME.id?'<small>أنت</small>':''}</span>
   <select data-f="role" data-id="${u.id}" ${u.id===ME.id?'disabled':''} aria-label="الدور"><option value="rep" ${u.role==='rep'?'selected':''}>مندوب</option><option value="manager" ${u.role==='manager'?'selected':''}>مدير</option></select>
   ${pill(u.active?'مفعّل':'بانتظار التفعيل',u.active?'ok':'bad')}<button class="btn sm ${u.active?'':'gold'}" data-act="uTog" data-id="${u.id}" ${u.id===ME.id?'disabled':''}>${u.active?'إيقاف':'تفعيل'}</button></div>`).join('')}</div>
  <h2>طرق التفصيل</h2><form id="fStyle" class="tools"><input id="sName" placeholder="مثال: ويفي" autocomplete="off" aria-label="طريقة تفصيل جديدة"><button class="btn">إضافة</button>
   </form>
  <div class="ox"><table class="mx"><tr><th>الطريقة</th><th>الكسرة (كم ضعف العرض)</th><th></th></tr>${STYLES.map(s=>`<tr class="${s.active?'':'off'}"><td><b>${esc(s.name)}</b></td><td><input type="number" min="1" max="6" step="0.05" data-f="full" data-id="${s.id}" value="${s.full}" aria-label="كسرة ${esc(s.name)}"></td><td><button class="btn sm" data-act="sTog" data-id="${s.id}">${s.active?'إيقاف':'تفعيل'}</button></td></tr>`).join('')||'<tr><td colspan="3" class="empty">أضف طريقة تفصيل.</td></tr>'}</table></div>
  <h2>الأقمشة وسعر متر العرض</h2><p class="muted">السعر شامل المسار والتركيب، قبل الضريبة. اكتب سعر كل قماش لكل طريقة تفصيل.</p>
  <form id="fFab" class="tools"><input id="bCode" placeholder="كود القماش" autocomplete="off" aria-label="كود القماش" dir="ltr"><input id="bName" placeholder="الاسم الظاهر للعميل" autocomplete="off" aria-label="اسم القماش">
   <input id="bRoll" type="number" min="0" step="1" placeholder="عرض الرول سم" aria-label="عرض الرول" style="max-width:150px"><button class="btn">إضافة قماش</button></form>
  <div class="ox"><table class="mx"><tr><th>القماش</th><th>عرض الرول سم</th>${act.map(s=>`<th>${esc(s.name)}</th>`).join('')}<th></th></tr>
  ${FABRICS.map(f=>`<tr class="${f.active?'':'off'}"><td><b dir="ltr">${esc(f.code)}</b><small>${esc(f.name)}</small></td><td><input type="number" min="0" data-f="roll" data-id="${f.id}" value="${f.roll}" aria-label="عرض رول ${esc(f.code)}"></td>
   ${act.map(s=>`<td><input type="number" min="0" step="0.01" data-f="fp" data-id="${f.id}" data-s="${s.id}" value="${f.prices[s.id]??''}" placeholder="—" aria-label="سعر ${esc(f.code)} ${esc(s.name)}"></td>`).join('')}
   <td><button class="btn sm" data-act="bTog" data-id="${f.id}">${f.active?'إيقاف':'تفعيل'}</button></td></tr>`).join('')||`<tr><td colspan="${act.length+3}" class="empty">أضف طرق التفصيل ثم الأقمشة، وبعدها تتفعّل عروض الأسعار.</td></tr>`}</table></div>
  <h2>قواعد التسعير والشروط</h2><form id="fCfg" class="panel"><div class="fg">
   <label>اسم الشركة<input id="gName" value="${esc(CFG.company_name)}" autocomplete="off"></label>
   <label>طيّة الراس (الشريط) سم<input id="gHead" type="number" min="0" step="0.5" value="${+CFG.head_cm}"></label>
   <label>قماش الكلفة سم (10 سم بطيّتين = 20)<input id="gHem" type="number" min="0" step="0.5" value="${+CFG.hem_cm}"></label>
   <label>حواشي الجوانب لكل قطعة م<input id="gSide" type="number" min="0" step="0.01" value="${+CFG.side_m}"></label>
   <label>قماش الوصلة بين الشرائح سم<input id="gSeam" type="number" min="0" step="0.5" value="${+CFG.seam_cm}"></label>
   <label>حصة القماش من سعر المتر % (لحساب زيادة الشرائح)<input id="gShare" type="number" min="0" max="100" step="1" value="${+CFG.fabric_share}"></label>
   <label>خصم عرض الطبقتين %<input id="gBundle" type="number" min="0" max="100" step="0.5" value="${+CFG.bundle_pct}"></label>
   <label>حد خصم المندوب بدون موافقة %<input id="gDisc" type="number" min="0" max="100" step="0.5" value="${+CFG.rep_discount_limit}"></label>
   <label>صلاحية عرض السعر بالأيام<input id="gValid" type="number" min="1" value="${+CFG.valid_days}"></label>
   <label>الدفعة المقدمة %<input id="gDep" type="number" min="0" max="100" value="${+CFG.deposit_pct}"></label>
   <label>نسبة الضريبة %<input id="gVat" type="number" min="0" max="100" step="0.5" value="${r2(CFG.vat_rate*100)}"></label>
   <label class="w">الشروط والأحكام (تُطبع في كل عرض سعر، كل شرط في سطر)<textarea id="gTerms" rows="7">${esc(CFG.terms)}</textarea></label></div>
   <button class="btn gold">حفظ</button></form>`;
}
const VIEWS={home:vHome,customers:vCustomers,pipeline:vPipeline,quotes:vQuotes,orders:vOrders,settings:vSettings};
function render(){
  const h=(location.hash||'#home').slice(1),v=VIEWS[h]&&(h!=='settings'||isMgr())?h:'home';
  $('navSet').hidden=!isMgr();
  document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+v));
  const keep=document.activeElement&&document.activeElement.id==='fq'?document.activeElement.selectionStart:null;
  $('view').innerHTML=VIEWS[v]();
  if(keep!==null){const n=$('fq');n.focus();n.setSelectionRange(keep,keep)}
  const n=actions().length;$('bellN').textContent=n||'';$('bellN').hidden=!n;
  if(sheet)drawSheet();
}

/* ===== اللوحة الجانبية ===== */
function itemsHtml(items,order){return `<div class="its">${items.map((it,i)=>{const c=calc(it);return `<article class="it"><header><b>${i+1}. ${esc(it.room||'ستارة')}</b><b class="num">${money(c.total)}</b></header>
  <p>${it.legacy?esc(it.f1):`${esc(fabLabel(it.f1))}${it.f2?' + '+esc(fabLabel(it.f2)):''}${it.style?' · '+esc(it.style):''}`}</p>
  ${it.legacy?'':`<p class="muted">العرض ${it.w} م × الارتفاع ${it.h||'—'} م · العدد ${it.qty} · ${money(c.per)} للمتر</p>`}
  ${order&&(it.estW!==+it.w||it.estH!==+it.h)?`<p class="muted">التقديري كان: ${it.estW} × ${it.estH} م</p>`:''}
  ${order&&(it.mount||it.direction)?`<p class="muted">${[it.mount&&'التركيب: '+it.mount,it.direction&&'الفتح: '+it.direction].filter(Boolean).map(esc).join(' · ')}</p>`:''}
  ${qtyTxt(it,c)?`<p class="muted">القماش المطلوب: ${esc(qtyTxt(it,c))}${it.fx?' · '+(+it.panels===1?'فتحة وحدة':'فتحتين'):''}</p>`:''}
  <p>${tallPill(it,c)}${c.both&&c.save>0?pill('عرض الطبقتين: وفّر '+money(c.save),'ok'):''}</p>${it.note?`<p class="nt">${esc(it.note)}</p>`:''}</article>`}).join('')}</div>`}
function totHtml(items,disc){const t=totals(items,disc);return `<dl class="tot"><dt>الإجمالي</dt><dd>${money(t.sub)}</dd>${t.disc?`<dt>الخصم ${+disc}%</dt><dd>(${money(t.disc)})</dd>`:''}<dt>ضريبة القيمة المضافة ${r2(CFG.vat_rate*100)}%</dt><dd>${money(t.vat)}</dd><dt class="g">الإجمالي ر.س</dt><dd class="g">${money(t.total)}</dd></dl>`}
function drawSheet(){
  const b=$('shB');
  if(sheet.t==='c'){const c=cust(sheet.id);if(!c)return closeSheet();
    const fl=S.followups.filter(f=>f.cid===c.id),qs=S.quotes.filter(q=>q.cid===c.id),os=S.orders.filter(o=>o.cid===c.id),live=os.filter(o=>!['مسودة','بانتظار الموافقة','ملغي'].includes(o.status));
    const sold=live.reduce((a,o)=>a+oTot(o),0),paid=live.reduce((a,o)=>a+o.paid,0),f=openFU(c.id);
    const toDef=isMgr()?c.rep:(USERS.find(u=>u.active&&u.role==='manager')||{}).id||'';
    const keepNote=$('fuNote')?$('fuNote').value:'',keepR=$('fuRemind')?$('fuRemind').value:'';
    $('shT').innerHTML=`${esc(c.name)} ${pill(c.status,SCLS[c.status])}`;
    b.innerHTML=`<div class="cinfo"><a class="num" href="tel:${esc(c.phone)}">${ic('phone')}${esc(c.phone)}</a>${c.map?`<a href="${esc(c.map)}" target="_blank" rel="noopener">${ic('pin')}الموقع</a>`:''}
     <span class="muted">${[c.district,c.city].filter(Boolean).map(esc).join('، ')}</span><span class="muted">المندوب: ${esc(uname(c.rep))}</span></div>
    ${c.status==='ملغي'?`<div class="note bad">ملغي: ${esc(c.reason)}</div>`:''}
    <div class="stats"><div><b class="num">${qs.length}</b><span>عروض</span></div><div><b class="num">${os.filter(o=>o.status!=='ملغي').length}</b><span>أوامر</span></div><div><b class="num">${num(sold)}</b><span>مبيعات</span></div><div><b class="num">${num(sold-paid)}</b><span>متبقٍ عليه</span></div></div>
    <div class="acts"><button class="btn gold" data-act="newQuote" data-id="${c.id}">${ic('doc')}عرض سعر</button><button class="btn" data-act="editCust" data-id="${c.id}">تعديل</button>
     ${c.status==='ملغي'?`<button class="btn" data-act="reopen" data-id="${c.id}">إعادة فتح</button>`:`<button class="btn danger" data-act="cancelCust" data-id="${c.id}">العميل كنسل</button>`}</div>
    <h3>المتابعات</h3><div class="thread">${fl.map(x=>`<div class="msg ${x.by===ME.id?'mine':''}"><header><b>${esc(uname(x.by))}</b>${x.to?`<span>${ic('at')}${esc(uname(x.to))}</span>`:''}<time>${fmtDT(x.at)}</time></header><p>${esc(x.note)}</p>
     ${x.open&&x.remind?`<footer>${pill('تذكير '+fmtDT(x.remind),due(x)?'bad':'mut')}</footer>`:''}</div>`).join('')||'<p class="muted">لا توجد متابعات بعد.</p>'}</div>
    ${c.status==='ملغي'?'':`<form id="fFu" class="composer"><textarea id="fuNote" rows="2" placeholder="إيش صار مع العميل؟">${esc(keepNote)}</textarea>
     <div class="cr"><label>إشارة إلى<select id="fuTo"><option value="">بدون</option>${USERS.filter(u=>u.active&&u.id!==ME.id).map(u=>`<option value="${u.id}" ${u.id===toDef?'selected':''}>${esc(u.name)}</option>`).join('')}</select></label>
      <label>تذكير<input id="fuRemind" type="datetime-local" value="${esc(keepR)}"></label></div>
     <div class="cr"><span class="chips">${[[1,'بكرة'],[3,'بعد 3 أيام'],[7,'بعد أسبوع']].map(([d,l])=>`<button type="button" class="chip" data-act="rq" data-d="${d}">${l}</button>`).join('')}</span><button class="btn gold">حفظ المتابعة</button></div><div class="err" id="fuErr"></div></form>`}
    ${qs.length?`<h3>عروض الأسعار</h3><div class="list">${qs.sort((a,z)=>z.no-a.no).map(rowQ).join('')}</div>`:''}
    ${os.length?`<h3>أوامر التشغيل</h3><div class="list">${os.sort((a,z)=>z.no-a.no).map(rowO).join('')}</div>`:''}
    <p class="meta">أضافه ${esc(uname(c.by))} · ${fmtDT(c.at)}${c.source?' · المصدر: '+esc(c.source):''}</p>`;
  }else if(sheet.t==='q'){const q=quote(sheet.id);if(!q)return closeSheet();const c=cust(q.cid),o=S.orders.find(x=>x.qid===q.id&&x.status!=='ملغي'),nk=needsOk(q),t=totals(q.items,q.disc);
    $('shT').innerHTML=`عرض سعر <span class="num">${q.no}</span> ${pill(qExpired(q)?'منتهي الصلاحية':q.status,qExpired(q)?'mut':QCLS[q.status])}`;
    let a='';
    if(q.status==='مسودة')a=`<button class="btn" data-act="editQuote" data-id="${q.id}">تعديل</button>${nk&&isMgr()?`<button class="btn gold" data-act="okDisc" data-id="${q.id}">الموافقة على الخصم</button>`:''}<button class="btn gold" data-act="qSet" data-s="مرسل للعميل" data-id="${q.id}" ${nk?'disabled':''}>تم إرساله للعميل</button>`;
    else if(q.status==='مرسل للعميل')a=`<button class="btn gold" data-act="qSet" data-s="معتمد" data-id="${q.id}">العميل وافق</button><button class="btn" data-act="qSet" data-s="مرفوض" data-id="${q.id}">العميل رفض</button><button class="btn" data-act="qSet" data-s="مسودة" data-id="${q.id}">إرجاع للتعديل</button>`;
    else if(q.status==='معتمد')a=o?`<button class="btn" data-act="open" data-t="o" data-id="${o.id}">أمر التشغيل ${o.no}</button>`:isMgr()?'<span class="muted">أمر التشغيل ينشئه المندوب لأنه صاحب المقاسات.</span>':`<button class="btn gold" data-act="toOrder" data-id="${q.id}">${ic('box')}إنشاء أمر التشغيل</button>`;
    b.innerHTML=`<div class="cinfo"><button class="lnk" data-act="open" data-t="c" data-id="${c.id}">${ic('users')}${esc(c.name)}</button><span class="num muted">${esc(c.phone)}</span><span class="muted">${fmtD(q.date)} · صالح ${q.valid} يوم · ${esc(uname(q.by))}</span></div>
    ${nk&&q.status==='مسودة'?`<div class="note warn">الخصم ${q.disc}% أعلى من صلاحية المندوب (${+CFG.rep_discount_limit}%). لا يُرسل قبل موافقة المدير.</div>`:''}
    ${itemsHtml(q.items)}${totHtml(q.items,q.disc)}<p class="muted">الدفعة المقدمة ${+CFG.deposit_pct}%: ${money(t.total*CFG.deposit_pct/100)}</p>
    ${q.notes?`<p class="nt">${esc(q.notes)}</p>`:''}<div class="acts">${a}<button class="btn" data-act="print" data-id="${q.id}">${ic('print')}طباعة</button></div>`;
  }else{const o=order(sheet.id);if(!o)return closeSheet();const c=cust(o.cid),q=quote(o.qid),i=OFLOW.indexOf(o.status),tot=oTot(o),qt=q?qTot(q):tot,df=r2(tot-qt),own=o.by===ME.id;
    $('shT').innerHTML=`أمر تشغيل <span class="num">${o.no}</span> ${pill(o.status,OCLS[o.status])}`;
    let a='';
    if(o.status==='مسودة'&&own)a=`<button class="btn gold" data-act="editOrder" data-id="${o.id}">${ic('box')}المقاسات الفعلية والتفاصيل</button>`;
    else if(o.status==='بانتظار الموافقة'&&isMgr())a=own?'<span class="muted">يحتاج موافقة مدير آخر.</span>':`<button class="btn gold" data-act="oApprove" data-id="${o.id}">${ic('check')}موافقة</button><button class="btn" data-act="oReturn" data-id="${o.id}">${ic('back')}إرجاع للمندوب</button>`;
    else if(i>=2&&i<5&&isMgr())a=`<button class="btn gold" data-act="oMove" data-s="${OFLOW[i+1]}" data-id="${o.id}">نقل إلى: ${OFLOW[i+1]}</button>${i>2?`<button class="btn" data-act="oMove" data-s="${OFLOW[i-1]}" data-id="${o.id}">رجوع خطوة</button>`:''}`;
    b.innerHTML=`${o.status==='ملغي'?'':`<div class="steps">${OFLOW.map((s,k)=>`<span class="${k<i?'d':k===i?'n':''}">${s}</span>`).join('')}</div>`}
    <div class="cinfo"><button class="lnk" data-act="open" data-t="c" data-id="${c.id}">${ic('users')}${esc(c.name)}</button><a class="num" href="tel:${esc(c.phone)}">${esc(c.phone)}</a>${c.map?`<a href="${esc(c.map)}" target="_blank" rel="noopener">${ic('pin')}الموقع</a>`:''}
     <span class="muted">${esc(uname(o.by))} · تسليم ${fmtD(o.due)}</span>${q?`<button class="lnk" data-act="open" data-t="q" data-id="${q.id}">عرض ${q.no}</button>`:''}</div>
    ${o.ret&&o.status==='مسودة'?`<div class="note bad">ملاحظة المدير: ${esc(o.ret)}</div>`:''}
    ${df?`<div class="note ${df>0?'warn':'ok'}">عرض السعر ${money(qt)} · بعد المقاسات الفعلية ${money(tot)} · الفرق ${df>0?'+':''}${money(df)}</div>`:''}
    ${itemsHtml(o.items,true)}${o.note?`<p class="nt">ملاحظات الأمر: ${esc(o.note)}</p>`:''}${totHtml(o.items,o.disc)}
    ${i>=2?`<div class="pay"><label>المدفوع من العميل ر.س<input id="oPaid" type="number" min="0" step="0.01" value="${o.paid}" data-f="paid" ${isMgr()?'':'disabled'}></label><div><span>المتبقي</span><b class="num">${money(tot-o.paid)}</b></div></div>`:''}
    <div class="acts">${a}${isMgr()&&o.status!=='ملغي'&&o.status!=='تم التركيب'?`<button class="btn danger" data-act="oCancel" data-id="${o.id}">إلغاء الأمر</button>`:''}</div>`;
  }
}
function openSheet(t,id){sheet={t,id};document.body.classList.add('sheet');drawSheet();$('sheet').scrollTop=0;
  if(t==='c'&&S.followups.some(f=>f.cid===id&&!f.seen&&(f.to===ME.id||f.cc===ME.id))){S.followups.forEach(f=>{if(f.cid===id&&(f.to===ME.id||f.cc===ME.id))f.seen=true});sb.rpc('mark_seen',{cid:+id}).then(()=>render())}}
function closeSheet(){sheet=null;document.body.classList.remove('sheet')}

/* ===== نوافذ الإدخال ===== */
const opts=(arr,sel)=>arr.map(([v,t])=>`<option value="${esc(v)}" ${v===sel?'selected':''}>${esc(t)}</option>`).join('');
const staff=()=>USERS.filter(u=>u.active).map(u=>[u.id,u.name+(u.role==='manager'?' (مدير)':'')]);
/* سؤال بسبب: يرجع النص أو null */
let askRes=null;
function ask(title,chips,label){$('askT').textContent=title;$('askL').textContent=label||'السبب';$('askV').value='';$('askE').textContent='';
  $('askC').innerHTML=(chips||[]).map(c=>`<button type="button" class="chip" data-act="askChip">${esc(c)}</button>`).join('');$('dAsk').showModal();return new Promise(r=>askRes=r)}
let custCb=null,editCid=null;
function openCust(phone,cb,id){const c=id?cust(id):null;editCid=id||null;custCb=cb||null;$('fCust').reset();$('cErr').textContent='';$('cDup').innerHTML='';
  $('custT').textContent=c?'تعديل بيانات العميل':'عميل جديد';$('cFirst').hidden=!!c;
  $('cRep').innerHTML=opts(staff(),c?c.rep:isMgr()?(USERS.find(u=>u.active&&u.role==='rep')||ME).id:ME.id);$('cRep').disabled=!isMgr();$('cSource').innerHTML=opts(SOURCES.map(s=>[s,s]),c?c.source:SOURCES[0]);
  if(c){$('cName').value=c.name;$('cPhone').value=c.phone;$('cDistrict').value=c.district;$('cCity').value=c.city;$('cMap').value=c.map}else{$('cPhone').value=/^\d+$/.test(phone||'')?phone:'';$('cCity').value='جدة';$('cRemind').value=localDT(new Date(Date.now()+864e5))}
  $('dCust').showModal();(c||$('cPhone').value?$('cName'):$('cPhone')).focus()}
async function dupCheck(){const p=$('cPhone').value.trim(),box=$('cDup');box.innerHTML='';if(!/^05\d{8}$/.test(p))return;
  const loc=S.customers.find(c=>c.phone===p&&c.id!==editCid);
  if(loc&&mine(loc.id))return box.innerHTML=`<div class="note warn">العميل موجود: ${esc(loc.name)}. <button type="button" class="lnk" data-act="dupOpen" data-id="${loc.id}">افتح ملفه</button></div>`;
  if(editCid)return;const r=await sb.rpc('phone_owner',{p});if(r.data&&$('cPhone').value.trim()===p)box.innerHTML=`<div class="note warn">الرقم مسجل مسبقاً باسم: ${esc(r.data)}</div>`}

/* اختيار العميل: بحث بأول أرقام الجوال أو الاسم */
function pickHtml(list,q,forQuote){return list.map(c=>`<button type="button" class="opt" data-act="${forQuote?'qPick':'open'}" data-t="c" data-id="${c.id}"><b>${esc(c.name)}</b><small><span class="num">${esc(c.phone)}</span>${c.district?' · '+esc(c.district):''}</small></button>`).join('')
  +(q?`<button type="button" class="opt new" data-act="${forQuote?'qNewCust':'newCust'}" data-q="${esc(q)}">${ic('plus')}عميل جديد${/^\d+$/.test(q)?' بالرقم '+esc(q):''}</button>`:'')}
function drawQCust(){const c=draft.cid&&cust(draft.cid);$('qCustBox').innerHTML=c?`<div class="picked"><b>${esc(c.name)}</b><small><span class="num">${esc(c.phone)}</span></small><button type="button" class="lnk" data-act="qUnpick">تغيير</button></div>`
  :`<input id="qCustQ" inputmode="search" placeholder="رقم الجوال أو الاسم" autocomplete="off" aria-label="العميل"><div class="pop in" id="qCustRes"></div>`}

/* عرض السعر */
const newItem=()=>{const it={room:'',style:(STYLES.find(s=>s.active)||{}).name||'',f1:'',f2:'',base1:0,base2:0,roll1:0,roll2:0,tall:0,bundle:+CFG.bundle_pct,w:'',h:'',qty:1,note:'',panels:2};it.fx=fxNow(it.style);return it};
function itemSum(it,i){const c=calc(it);return `${c.per?`<span><span class="num">${money(c.per)}</span> للمتر × <span class="num">${+it.w||0}</span> م × <span class="num">${+it.qty||0}</span></span>`:'<span class="muted">اختر القماش وطريقة التفصيل واكتب المقاس</span>'}
  ${tallPill(it,c)}${c.both&&c.save>0?pill('عرض الطبقتين: وفّر '+money(c.save),'ok'):''}<b class="num">${money(c.total)}</b>${qtyTxt(it,c)?`<span class="muted" style="flex-basis:100%">القماش: ${esc(qtyTxt(it,c))}</span>`:''}`}
function drawItems(){const fo=sel=>`<option value="">—</option>`+FABRICS.filter(f=>f.active||f.code===sel).map(f=>`<option value="${esc(f.code)}" ${f.code===sel?'selected':''}>${esc(f.code)}${f.name?' — '+esc(f.name):''}</option>`).join('')+(sel&&!fab(sel)?`<option selected>${esc(sel)}</option>`:'');
  $('qItems').innerHTML=draft.items.map((it,i)=>`<article class="ed"><header><b>ستارة ${i+1}</b><button type="button" class="lnk" data-act="delItem" data-i="${i}">حذف</button></header><div class="eg">
   <label>الغرفة<input id="it${i}room" data-i="${i}" data-k="room" value="${esc(it.room)}" placeholder="المجلس" autocomplete="off"></label>
   <label>العرض م<input id="it${i}w" type="number" min="0" step="0.01" inputmode="decimal" data-i="${i}" data-k="w" value="${it.w}"></label>
   <label>الارتفاع م<input id="it${i}h" type="number" min="0" step="0.01" inputmode="decimal" data-i="${i}" data-k="h" value="${it.h}"></label>
   <label>العدد<input id="it${i}qty" type="number" min="1" step="1" inputmode="numeric" data-i="${i}" data-k="qty" value="${it.qty}"></label>
   <label>الفتح<select id="it${i}panels" data-i="${i}" data-k="panels">${opts([['2','فتحتين'],['1','فتحة وحدة']],String(+it.panels===1?1:2))}</select></label>
   <label>طريقة التفصيل<select id="it${i}style" data-i="${i}" data-k="style">${STYLES.filter(s=>s.active||s.name===it.style).map(s=>`<option ${s.name===it.style?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>
   <label>الطبقة الأولى<select id="it${i}f1" data-i="${i}" data-k="f1">${fo(it.f1)}</select></label>
   <label>الطبقة الثانية (اختياري)<select id="it${i}f2" data-i="${i}" data-k="f2">${fo(it.f2)}</select></label>
   <label class="w">ملاحظة<input id="it${i}note" data-i="${i}" data-k="note" value="${esc(it.note)}" autocomplete="off"></label></div>
   <footer class="sum" id="sum${i}">${itemSum(it,i)}</footer></article>`).join('');drawQTot()}
function drawQTot(){draft.items.forEach((it,i)=>{const s=$('sum'+i);if(s)s.innerHTML=itemSum(it,i)});$('qTot').innerHTML=totHtml(draft.items,draft.disc);
  $('qWarn').innerHTML=!isMgr()&&(+draft.disc||0)>+CFG.rep_discount_limit?`<div class="note warn">خصم أعلى من ${+CFG.rep_discount_limit}% يحتاج موافقة المدير قبل الإرسال.</div>`:''}
function openQuote(){$('quoteT').textContent=draft.id?'تعديل عرض سعر '+draft.no:'عرض سعر جديد';$('qErr').textContent='';$('qDisc').value=draft.disc;$('qNotes').value=draft.notes;drawQCust();drawItems();if(!$('dQuote').open)$('dQuote').showModal()}
function startQuote(cid){if(!STYLES.some(s=>s.active)||!FABRICS.some(f=>f.active))return toast(isMgr()?'أضف طرق التفصيل والأقمشة وأسعارها من الإعدادات أولاً.':'لا توجد أقمشة مسعّرة بعد. اطلب من المدير إضافتها.',true);
  draft={cid:cid||'',disc:0,notes:'',items:[newItem()]};openQuote()}

/* أمر التشغيل: المقاسات الفعلية */
function oSum(it,i){const c=calc(it),ch=it.estW!==+it.w||it.estH!==+it.h;return `<span class="muted">التقديري: العرض ${it.estW} × الارتفاع ${it.estH} م</span>${ch?pill('تغيّر المقاس','warn'):''}${tallPill(it,c)}<b class="num">${money(c.total)}</b>${qtyTxt(it,c)?`<span class="muted" style="flex-basis:100%">القماش: ${esc(qtyTxt(it,c))}</span>`:''}`}
function drawOrder(){const o=odraft,q=quote(o.qid);$('orderT').textContent='أمر تشغيل '+o.no+' · '+cust(o.cid).name;
  $('oItems').innerHTML=o.items.map((it,i)=>`<article class="ed"><header><b>${i+1}. ${esc(it.room||'ستارة')}</b><span class="muted">${esc(fabLabel(it.f1))}${it.f2?' + '+esc(fabLabel(it.f2)):''} · ${esc(it.style)} · العدد ${it.qty}</span></header><div class="eg">
   <label>العرض الفعلي م<input id="oi${i}w" type="number" min="0" step="0.01" inputmode="decimal" data-i="${i}" data-k="w" value="${it.w}"></label>
   <label>الارتفاع الفعلي م<input id="oi${i}h" type="number" min="0" step="0.01" inputmode="decimal" data-i="${i}" data-k="h" value="${it.h}"></label>
   <label>التركيب<select id="oi${i}mount" data-i="${i}" data-k="mount">${opts([['','—'],['سقف','سقف'],['جدار','جدار']],it.mount)}</select></label>
   <label>الفتح<select id="oi${i}direction" data-i="${i}" data-k="direction">${opts([['','—'],['اتجاه واحد','اتجاه واحد'],['اتجاهين','اتجاهين']],it.direction)}</select></label>
   <label class="w">تفاصيل وملاحظات للمصنع والفني<input id="oi${i}note" data-i="${i}" data-k="note" value="${esc(it.note)}" autocomplete="off"></label></div>
   <footer class="sum" id="osum${i}">${oSum(it,i)}</footer></article>`).join('');
  $('oNote').value=o.note;$('oDue').value=o.due;drawOTot()}
function drawOTot(){const o=odraft,q=quote(o.qid),t=oTot(o),qt=q?qTot(q):t,df=r2(t-qt);o.items.forEach((it,i)=>{const s=$('osum'+i);if(s)s.innerHTML=oSum(it,i)});
  $('oTot').innerHTML=totHtml(o.items,o.disc)+(df?`<div class="note ${df>0?'warn':'ok'}">عرض السعر ${money(qt)} · الفرق ${df>0?'+':''}${money(df)}</div>`:'')}
async function saveOrder(send){const o=odraft,E=$('oErr');const bad=o.items.findIndex(it=>!(+it.w>0&&+it.h>0));
  if(bad>=0)return E.textContent='الستارة '+(bad+1)+': اكتب العرض والارتفاع الفعليين.';
  if(await run(async()=>{for(const it of o.items)ok(await T('order_items').update({width:+it.w,height:+it.h,mount:it.mount,direction:it.direction,note:it.note,panels:+it.panels===1?1:2}).eq('id',it.id));
    ok(await T('orders').update({note:$('oNote').value.trim(),due:$('oDue').value||o.due}).eq('id',o.id));
    if(send)ok(await T('orders').update({status:'بانتظار الموافقة'}).eq('id',o.id))},E)){$('dOrder').close();odraft=null;openSheet('o',o.id);toast(send?'تم الإرسال للمدير.':'تم الحفظ.')}}

function printQuote(q){const c=cust(q.cid),t=totals(q.items,q.disc),terms=(CFG.terms||'').split('\n').map(s=>s.trim()).filter(Boolean);
  $('print').innerHTML=`<header><h1>${esc(CFG.company_name)}</h1><div><b>عرض سعر ${q.no}</b><span>${q.date} · صالح ${q.valid} يوم</span></div></header>
  <p class="pc"><b>${esc(c.name)}</b> · <span class="num">${esc(c.phone)}</span>${c.district?' · '+esc(c.district):''} · مسؤول المبيعات: ${esc(uname(q.by))}</p>
  <table><tr><th>#</th><th>الغرفة</th><th>الوصف</th><th>العرض × الارتفاع م</th><th>العدد</th><th>سعر المتر</th><th>الإجمالي</th></tr>
  ${q.items.map((it,i)=>{const k=calc(it);return `<tr><td>${i+1}</td><td>${esc(it.room)}</td><td>${esc(fabLabel(it.f1))}${it.f2?' + '+esc(fabLabel(it.f2)):''}${it.style?'<br>'+esc(it.style):''}${k.both&&k.save>0?'<br><small>عرض الطبقتين: وفّرت '+money(k.save)+'</small>':''}</td><td>${it.legacy?'—':it.w+' × '+it.h}</td><td>${it.qty}</td><td>${money(k.per)}</td><td>${money(k.total)}</td></tr>`}).join('')}</table>
  ${totHtml(q.items,q.disc)}<p>السعر شامل المسار والتركيب. الدفعة المقدمة ${+CFG.deposit_pct}%: ${money(t.total*CFG.deposit_pct/100)} ر.س</p>${q.notes?`<p>${esc(q.notes)}</p>`:''}
  ${terms.length?`<h3>الشروط والأحكام</h3><ol>${terms.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:''}`;window.print()}

/* ===== الأحداث ===== */
const closePops=()=>{$('gsRes').innerHTML='';$('bellPop').innerHTML=''};
document.addEventListener('click',async e=>{
  const cl=e.target.closest('[data-close]');if(cl){const d=cl.closest('dialog');d.close();if(d.id==='dAsk'&&askRes){askRes(null);askRes=null}return}
  if(e.target.id==='sheetBg')return closeSheet();
  const b=e.target.closest('[data-act]');if(!b){if(!e.target.closest('.gs,.bellw'))closePops();return}
  if(b.disabled)return;const a=b.dataset.act,id=b.dataset.id;
  if(a==='open'){closePops();for(const d of document.querySelectorAll('dialog[open]'))d.close();if($('gs'))$('gs').value='';openSheet(b.dataset.t,id)}
  else if(a==='shClose')closeSheet();
  else if(a==='bell'){const l=actions();$('gsRes').innerHTML='';$('bellPop').innerHTML=$('bellPop').innerHTML?'':`<h4>يحتاج إجراء منك</h4>${l.map(actRow).join('')||empty('كل شيء تمام.')}`}
  else if(a==='fst'){fst=b.dataset.s;render()}
  else if(a==='fqs'){fqs=b.dataset.s;render()}
  else if(a==='newCust'){closePops();openCust(b.dataset.q||'')}
  else if(a==='editCust')openCust('',null,id);
  else if(a==='dupOpen'){$('dCust').close();openSheet('c',id)}
  else if(a==='rq'){const d=new Date();d.setDate(d.getDate()+ +b.dataset.d);d.setHours(10,0,0,0);$('fuRemind').value=localDT(d)}
  else if(a==='cancelCust'){const r=await ask('ليش العميل كنسل؟',REASONS,'سبب آخر (اختياري لو اخترت من فوق)');if(r)run(async()=>ok(await sb.rpc('cancel_customer',{cid:+id,reason:r}))).then(k=>k&&toast('تم الإلغاء، وأُلغيت عروضه المفتوحة.'))}
  else if(a==='reopen')run(async()=>ok(await T('customers').update({status:'جاري العمل',cancel_reason:''}).eq('id',id)));
  else if(a==='askChip'){for(const x of $('askC').children)x.classList.toggle('on',x===b)}
  else if(a==='newQuote')startQuote(id);
  else if(a==='editQuote'){draft=JSON.parse(JSON.stringify(quote(id)));openQuote()}
  else if(a==='qPick'){draft.cid=id;drawQCust()}
  else if(a==='qUnpick'){draft.cid='';drawQCust();$('qCustQ').focus()}
  else if(a==='qNewCust')openCust(b.dataset.q||'',cid=>{draft.cid=cid;drawQCust()});
  else if(a==='addItem'){draft.items.push(newItem());drawItems();const n=draft.items.length-1;$('it'+n+'room').focus()}
  else if(a==='delItem'){draft.items.splice(+b.dataset.i,1);if(!draft.items.length)draft.items.push(newItem());drawItems()}
  else if(a==='okDisc')run(async()=>ok(await T('quotes').update({disc_approved:true}).eq('id',id)));
  else if(a==='qSet')run(async()=>ok(await T('quotes').update({status:b.dataset.s}).eq('id',id)));
  else if(a==='print')printQuote(quote(id));
  else if(a==='toOrder'){const q=quote(id);let oid;
    if(await run(async()=>{const o=ok(await T('orders').insert({quote_id:+q.id,customer_id:+q.cid,due:day(15)}).select().single());oid=String(o.id);
      ok(await T('order_items').insert(q.items.map((it,i)=>Object.assign(itemRow(it,i),{order_id:o.id,est_width:+it.w||0,est_height:+it.h||0,direction:+it.panels===1?'اتجاه واحد':'اتجاهين'}))))})){odraft=JSON.parse(JSON.stringify(order(oid)));$('oErr').textContent='';drawOrder();$('dOrder').showModal()}}
  else if(a==='editOrder'){odraft=JSON.parse(JSON.stringify(order(id)));$('oErr').textContent='';drawOrder();$('dOrder').showModal()}
  else if(a==='oSave')saveOrder(false);
  else if(a==='oSend')saveOrder(true);
  else if(a==='oApprove')run(async()=>ok(await T('orders').update({status:'معتمد'}).eq('id',id))).then(k=>k&&toast('تم اعتماد الأمر.'));
  else if(a==='oReturn'){const r=await ask('إرجاع الأمر للمندوب',[],'إيش المطلوب تعديله؟');if(r)run(async()=>ok(await T('orders').update({status:'مسودة',return_note:r}).eq('id',id)))}
  else if(a==='oMove')run(async()=>ok(await T('orders').update({status:b.dataset.s}).eq('id',id)));
  else if(a==='oCancel'){const r=await ask('إلغاء أمر التشغيل',[],'سبب الإلغاء');if(r)run(async()=>ok(await T('orders').update({status:'ملغي',return_note:r}).eq('id',id)))}
  else if(a==='uTog'){const u=USERS.find(k=>k.id===id);run(async()=>ok(await T('profiles').update({active:!u.active}).eq('id',id)))}
  else if(a==='sTog'){const s=STYLES.find(k=>k.id===id);run(async()=>ok(await T('styles').update({active:!s.active}).eq('id',id)))}
  else if(a==='bTog'){const f=FABRICS.find(k=>k.id===id);run(async()=>ok(await T('fabrics').update({active:!f.active}).eq('id',id)))}
  else if(a==='logout')await sb.auth.signOut();
  else if(a==='authMode'){document.body.dataset.auth=b.dataset.m;$('aErr').textContent='';$('aMsg').textContent=''}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')){if($('gsRes').innerHTML||$('bellPop').innerHTML)closePops();else if(sheet)closeSheet()}
  if(e.key==='/'&&ME&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)&&!document.querySelector('dialog[open]')){e.preventDefault();$('gs').focus()}});
document.addEventListener('input',e=>{const t=e.target;
  if(t.id==='gs'){$('bellPop').innerHTML='';const q=t.value.trim();$('gsRes').innerHTML=q?pickHtml(findCust(q),q,false):''}
  else if(t.id==='fq'){fq=t.value;render()}
  else if(t.id==='qCustQ'){const q=t.value.trim();$('qCustRes').innerHTML=q?pickHtml(findCust(q),q,true):''}
  else if(t.id==='cPhone')dupCheck();
  else if(t.id==='qDisc'){draft.disc=t.value;drawQTot()}
  else if(t.closest('#qItems')&&t.dataset.k){const it=draft.items[+t.dataset.i],k=t.dataset.k;it[k]=t.value;if(k==='style'||k==='f1'||k==='f2')reprice(it);drawQTot()}
  else if(t.closest('#oItems')&&t.dataset.k){const it=odraft.items[+t.dataset.i],k=t.dataset.k;it[k]=t.value;if(k==='direction'&&t.value)it.panels=t.value==='اتجاه واحد'?1:2;drawOTot()}});
$('view').addEventListener('change',e=>{const t=e.target,f=t.dataset.f,id=t.dataset.id;if(!f)return;
  if(f==='role')run(async()=>ok(await T('profiles').update({role:t.value}).eq('id',id)));
  else if(f==='full')run(async()=>ok(await T('styles').update({fullness:Math.min(6,Math.max(1,+t.value||3))}).eq('id',id)));
  else if(f==='roll')run(async()=>ok(await T('fabrics').update({roll_width:Math.max(0,+t.value||0)}).eq('id',id)));
  else if(f==='fp'){const fb=FABRICS.find(k=>k.id===id),p=Object.assign({},fb.prices);if(t.value==='')delete p[t.dataset.s];else p[t.dataset.s]=Math.max(0,r2(t.value));run(async()=>ok(await T('fabrics').update({prices:p}).eq('id',id)))}});
$('shB').addEventListener('change',e=>{if(e.target.dataset.f==='paid'&&sheet&&sheet.t==='o'){const v=Math.max(0,r2(e.target.value)),id=sheet.id;run(async()=>ok(await T('orders').update({paid:v}).eq('id',id)))}});
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target.id;
  if(f==='fAsk'){const chip=$('askC').querySelector('.on'),v=[chip&&chip.textContent,$('askV').value.trim()].filter(Boolean).join(' · ');if(!v)return $('askE').textContent='اكتب السبب أو اختر من القائمة.';$('dAsk').close();if(askRes){askRes(v);askRes=null}}
  else if(f==='fFu'){const E=$('fuErr'),c=cust(sheet.id),note=$('fuNote').value.trim(),rm=$('fuRemind').value;
    if(!note)return E.textContent='اكتب إيش صار مع العميل.';
    if(!rm&&c.status!=='متعاقد')return E.textContent='حدد تاريخ التذكير عشان العميل ما ينتسى.';
    const row={customer_id:+c.id,note,to_user:$('fuTo').value||null,remind_at:rm?new Date(rm).toISOString():null};
    $('fuNote').value='';$('fuRemind').value='';if(!await run(async()=>ok(await T('followups').insert(row)),E)){$('fuNote').value=note;$('fuRemind').value=rm}}
  else if(f==='fCust'){const E=$('cErr'),name=$('cName').value.trim(),phone=$('cPhone').value.trim();
    if(!/^05\d{8}$/.test(phone))return E.textContent='رقم الجوال 10 أرقام ويبدأ بـ 05.';
    if(!name)return E.textContent='اكتب اسم العميل.';
    const row={name,phone,district:$('cDistrict').value.trim(),city:$('cCity').value.trim(),map_url:$('cMap').value.trim(),source:$('cSource').value,rep_id:isMgr()?$('cRep').value:ME.id};
    const note=$('cNote').value.trim(),rm=$('cRemind').value,eid=editCid,cb=custCb;let nid=eid;
    if(await run(async()=>{if(eid)ok(await T('customers').update(row).eq('id',eid));
      else{const own=ok(await sb.rpc('phone_owner',{p:phone}));if(own)throw new Error('الرقم مسجل مسبقاً باسم: '+own);
        nid=String(ok(await T('customers').insert(row).select().single()).id);
        if(note)ok(await T('followups').insert({customer_id:+nid,note,to_user:row.rep_id!==ME.id?row.rep_id:null,remind_at:rm?new Date(rm).toISOString():null}))}},E)){$('dCust').close();if(cb)cb(nid);else if(!eid)openSheet('c',nid)}}
  else if(f==='fQuote'){const E=$('qErr'),d=draft;d.disc=Math.min(100,Math.max(0,+$('qDisc').value||0));d.notes=$('qNotes').value.trim();
    if(!d.cid)return E.textContent='اختر العميل.';
    for(let i=0;i<d.items.length;i++){const it=d.items[i],n='الستارة '+(i+1)+': ';
      if(!it.f1)return E.textContent=n+'اختر قماش الطبقة الأولى.';if(!(+it.w>0&&+it.h>0))return E.textContent=n+'اكتب العرض والارتفاع.';
      if(it.f2&&it.f2===it.f1)return E.textContent=n+'الطبقتان نفس القماش.';
      if(!(calc(it).total>0)||(it.f2&&!(+it.base2>0)))return E.textContent=n+'لا يوجد سعر لهذا القماش بطريقة التفصيل المختارة.'}
    const head={customer_id:+d.cid,valid_days:+CFG.valid_days||10,discount:d.disc,notes:d.notes};let qid=d.id;
    if(await run(async()=>{if(qid){ok(await T('quotes').update(head).eq('id',qid));ok(await T('quote_items').delete().eq('quote_id',qid))}
      else qid=String(ok(await T('quotes').insert(head).select().single()).id);
      ok(await T('quote_items').insert(d.items.map((it,i)=>Object.assign(itemRow(it,i),{quote_id:+qid,product:it.f1,price:calc(it).per}))))},E)){draft=null;$('dQuote').close();openSheet('q',qid)}}
  else if(f==='fStyle'){const name=$('sName').value.trim();if(name)run(async()=>ok(await T('styles').insert({name})))}
  else if(f==='fFab'){const code=$('bCode').value.trim();if(!code)return toast('اكتب كود القماش.',true);run(async()=>ok(await T('fabrics').insert({code,name:$('bName').value.trim(),roll_width:+$('bRoll').value||280})))}
  else if(f==='fCfg'){const pc=(id,mx)=>Math.min(mx||100,Math.max(0,+$(id).value||0));
    run(async()=>ok(await T('settings').update({company_name:$('gName').value.trim()||'Secret',head_cm:pc('gHead'),hem_cm:pc('gHem'),side_m:pc('gSide',2),seam_cm:pc('gSeam',30),fabric_share:pc('gShare'),bundle_pct:pc('gBundle'),rep_discount_limit:pc('gDisc'),valid_days:Math.max(1,Math.round(+$('gValid').value||10)),deposit_pct:pc('gDep'),vat_rate:pc('gVat')/100,terms:$('gTerms').value.trim()}).eq('id',1))).then(k=>k&&toast('تم الحفظ.'))}
  else if(f==='fAuth'){const E=$('aErr'),M=$('aMsg');E.textContent='';M.textContent='';
    const up=document.body.dataset.auth==='up',email=$('aEmail').value.trim(),password=$('aPass').value,full_name=$('aName').value.trim();
    if(up&&!full_name)return E.textContent='اكتب اسمك.';if(!email||!password)return E.textContent='اكتب البريد وكلمة المرور.';
    if(up&&password.length<8)return E.textContent='كلمة المرور 8 أحرف على الأقل.';
    $('aBtn').disabled=true;
    try{const r=up?await sb.auth.signUp({email,password,options:{data:{full_name},emailRedirectTo:location.origin+location.pathname}}):await sb.auth.signInWithPassword({email,password});
      if(r.error)E.textContent=/Invalid login/.test(r.error.message)?'البريد أو كلمة المرور غير صحيحة.':/already registered/.test(r.error.message)?'البريد مسجّل مسبقاً. سجّل دخولك.':/not confirmed/.test(r.error.message)?'أكّد بريدك من الرسالة اللي وصلتك ثم سجّل دخولك.':r.error.message;
      else if(!r.data.session)M.textContent='تم إنشاء الحساب. افتح رسالة التأكيد في بريدك ثم سجّل دخولك.';
      else{$('aPass').value='';await enter()}}
    finally{$('aBtn').disabled=false}}
});
$('dAsk').addEventListener('cancel',()=>{if(askRes){askRes(null);askRes=null}});
addEventListener('hashchange',()=>{if(ME&&ME.active){closePops();render();scrollTo(0,0)}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ME&&ME.active&&!busy&&!document.querySelector('dialog[open]'))loadAll().then(render).catch(()=>{})});
setInterval(()=>{if(ME&&ME.active&&!document.hidden&&!busy&&!document.querySelector('dialog[open]')&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))loadAll().then(render).catch(()=>{})},60000);

/* ===== الدخول ===== */
function screen(s){document.body.dataset.screen=s}
async function enter(){
  let u=null;try{u=((await sb.auth.getSession()).data.session||{}).user}catch(e){}
  if(!u){ME=null;return screen('auth')}
  try{const p=ok(await T('profiles').select('*').eq('id',u.id).maybeSingle());
    if(!p){ME=null;$('pendMsg').textContent='الحساب غير مكتمل. تواصل مع مدير النظام.';return screen('pending')}
    ME={id:p.id,name:p.full_name,role:p.role,active:p.active};
    if(!ME.active){$('pendMsg').textContent='أهلاً '+ME.name+'. حسابك مسجّل وبانتظار تفعيل المدير.';return screen('pending')}
    await loadAll();$('whoName').textContent=ME.name;$('whoRole').textContent=isMgr()?'مدير':'مندوب';$('whoAv').textContent=ME.name.trim()[0]||'؟';screen('app');render()}
  catch(e){$('aErr').textContent='تعذر الاتصال بالنظام: '+e.message;screen('auth')}
}
sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'){ME=null;closeSheet();for(const d of document.querySelectorAll('dialog[open]'))d.close();screen('auth')}});
enter();
