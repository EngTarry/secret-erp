/* Secret ERP — الإصدار 10. البيانات والصلاحيات في Supabase، والحماية مفروضة على الجداول نفسها. */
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
let CFG={company_name:'Secret',vat_rate:0.15,rep_discount_limit:10,tall_pct:25,bundle_pct:10,valid_days:10,deposit_pct:70,terms:'',side_m:0.25,head_cm:10,hem_cm:20,seam_cm:4,fabric_share:50,tiers:[{name:'الأساسية',main:22,sheer:14,single:179,alone:129,two:249},{name:'المميزة',main:30,sheer:22,single:229,alone:159,two:329},{name:'الفاخرة',main:40,sheer:30,single:279,alone:189,two:399}]};
let COSTS={},SUPS={};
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
const I={menu:'M4 6h16M4 12h16M4 18h16',task:'M9 11l3 3 8-8M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9',home:'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',users:'M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M21 20v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',flow:'M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z',doc:'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6',box:'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',cart:'M3 4h2l2.4 11h10.2L20 8H6.2M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2M17 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2',gear:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19 12a7 7 0 0 0-.1-1.3l2-1.5-2-3.4-2.3.9a7 7 0 0 0-2.3-1.3L14 3h-4l-.3 2.4a7 7 0 0 0-2.3 1.3l-2.3-.9-2 3.4 2 1.5a7 7 0 0 0 0 2.6l-2 1.5 2 3.4 2.3-.9a7 7 0 0 0 2.3 1.3L10 21h4l.3-2.4a7 7 0 0 0 2.3-1.3l2.3.9 2-3.4-2-1.5c.1-.4.1-.9.1-1.3',bell:'M18 9a6 6 0 1 0-12 0c0 6-3 7-3 7h18s-3-1-3-7M10 20a2 2 0 0 0 4 0',plus:'M12 5v14M5 12h14',x:'M6 6l12 12M18 6L6 18',clock:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2',at:'M16 12a4 4 0 1 0-1.2 2.8M16 8v5a2.5 2.5 0 0 0 5 0v-1a9 9 0 1 0-3.5 7.1',check:'M5 12l5 5 9-10',back:'M9 14l-4-4 4-4M5 10h9a5 5 0 0 1 0 10h-2',pin:'M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',phone:'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',print:'M7 9V3h10v6M7 18H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M7 14h10v7H7z',out:'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9'};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[n]}"/></svg>`;
const pill=(t,c)=>`<span class="pill ${c||''}">${esc(t)}</span>`;

/* ===== التسعير: بمتر العرض، السعر شامل المسار والتركيب =====
   كمية القماش (قاعدة محمد 1/1/2027، fx.rule=2):
     1) الارتفاع أقل من عرض القماش بـ15 سم أو أكثر: الكمية = عرض المسار × الكسرة (ويفي 3، أمريكي 2)
     2) غير كذا: بالفجات. كل فجة بعرض القماش الكامل تاخذ من المسار (عرض القماش ÷ الكسرة)، والكسر ينحسب فجة كاملة. الكمية = عدد الفجات × الارتفاع
   زيادة السعر في الفجات = حصة القماش من السعر × (الكمية ÷ كمية القاعدة الأولى − 1)، ولا تنزل تحت الصفر.
   البنود المحفوظة قبل هذا التاريخ تبقى على معادلتها القديمة.
   البنود القديمة بلا fx تبقى على النسبة الثابتة المحفوظة معها. */
/* الفئة السعرية من سعر شراء المتر (شامل الضريبة) ونوع القماش. 3 = تسعير خاص، null = غير مسعّر */
const tiers=()=>Array.isArray(CFG.tiers)?CFG.tiers:[];
function tierOf(kind,cost){cost=+cost;if(!(cost>0))return null;const T=tiers();for(let i=0;i<T.length;i++)if(cost<=+(kind==='sheer'?T[i].sheer:T[i].main))return i;return T.length}
const wvOf=t=>t&&t.wv!=null?+t.wv:30; /* زيادة الشيفون لو تفصيله ويفي (دبل ويفي) */
const tierName=t=>t==null?'غير مسعّر':(tiers()[t]||{}).name||'تسعير خاص';
const fullOf=n=>{const st=STYLES.find(s=>s.name===n);return +(st&&st.full)||3};
const fxNow=it=>({F:fullOf(it.style),F2:fullOf(it.style2||it.style),rule:2,gap:15,share:+CFG.fabric_share||0});
function fabQty(it,roll,F,nn){const x=it.fx,w=+it.w||0,h=+it.h||0,n=nn||(+it.panels===1?1:2),R=(+roll||0)/100;
  if(x.rule===2){if(!(w>0&&h>0))return{L:0,D:0,N:0,Q:0,k:1};
    const L=w*F;if(!(R>0)||h<=R-x.gap/100+1e-9)return{L:r2(L),D:h,N:0,Q:r2(L),k:1,F};
    const N=Math.ceil(w*F/R-1e-9),Q=N*h;return{L:r2(L),D:h,N,Q:r2(Q),k:Math.max(1,1+x.share/100*(Q/L-1))}}
  const L=w*F+n*x.side,D=h+(x.head+x.hem)/100;
  if(!(w>0&&h>0))return{L:0,D:0,N:0,Q:0,k:1};
  if(!(R>0)||D<=R+1e-9)return{L:r2(L),D:r2(D),N:0,Q:r2(L),k:1};
  const N=Math.max(1,Math.ceil(L*0.98/Math.max(0.1,R-x.seam/100)-1e-9)),Q=N*D; /* سماح 2% من الكسرة قبل إضافة شريحة كاملة */
  return{L:r2(L),D:r2(D),N,Q:r2(Q),k:1+x.share/100*(Q/L-1)}}
/* الكمية بعدد الفتحات الفعلي، ومعامل السعر محسوب على فتحتين دائماً حتى ما يتغير سعر المتر بتغيير الفتح */
const layer=(it,roll,F)=>Object.assign(fabQty(it,roll,F),{k:fabQty(it,roll,F,2).k});
function calc(it){
  const w=+it.w||0,h=+it.h||0,q=+it.qty||0,x=it.fx;let k1=1,k2=1,t1=false,t2=false,g1=null,g2=null;
  if(x){if(it.f1){g1=layer(it,it.roll1,x.F);k1=g1.k;t1=g1.N>0}if(it.f2){g2=layer(it,it.roll2,x.F2||x.F);k2=g2.k;t2=g2.N>0}}
  else{const up=1+(+it.tall||0)/100;t1=!!it.f1&&+it.roll1>0&&h*100>+it.roll1;t2=!!it.f2&&+it.roll2>0&&h*100>+it.roll2;k1=t1?up:1;k2=t2?up:1}
  const both=!!it.f1&&!!it.f2,tier=!!x&&x.inc1!=null,v=1+(+CFG.vat_rate||0);
  /* الفئات: الأسعار مخزنة شاملة الضريبة ودقيقة، فيطلع إجمالي العميل رقم نظيف */
  const b1=tier?(+x.inc1||0)/v:(+it.base1||0),b2=tier?(+x.inc2||0)/v:(+it.base2||0);
  const p1=it.f1?b1*k1:0,p2=it.f2?b2*k2:0,full=p1+p2;
  const per=!both?full:tier?(x.two&&b1+b2>0?full*((+x.two/v)/(b1+b2)):full):full*(1-(+it.bundle||0)/100);
  return{t1,t2,tall:t1||t2,both,g1,g2,tier:tier?x.tier:null,up:r2((Math.max(k1,k2)-1)*100),p1:r2(p1),p2:r2(p2),full:r2(full),per:r2(per),perInc:r2(per*v),raw:q*w*per,total:r2(q*w*per),save:r2(q*w*(full-per)),saveShow:r2(q*w*(full-per)*(tier?v:1))};
}
/* سطر كمية القماش للعرض الداخلي وأمر التشغيل */
const qtyTxt=(it,c)=>!it.fx?'':[[it.f1,c.g1],[it.f2,c.g2]].filter(x=>x[0]&&x[1]&&x[1].Q>0).map(([f,g])=>fabLabel(f)+': '+num(g.Q*(+it.qty||1))+' م'+(it.fx.rule===2?(g.N?' ('+g.N+' فجات × '+num(g.D)+' م)':' ('+num(+it.w)+' × '+num(g.F)+')'):g.N?' ('+g.N+' شرائح × '+num(g.D)+' م)':' (قطعة بالعرض، القصّة '+num(g.D)+' م)')).join(' · ');
const tallPill=(it,c)=>c.tall?pill(it.fx&&it.fx.rule===2?'حساب بالفجات'+(c.up>0?' +'+c.up+'%':''):it.fx?'الارتفاع أعلى من الرول: شرائح طولية +'+c.up+'%':'ارتفاع أعلى من عرض القماش +'+it.tall+'%','warn'):'';
/* أقصى ارتفاع للقماش على السعر العادي، وأقمشة بديلة من نفس النوع والفئة تكفي ارتفاع العميل */
const maxH=f=>f&&+f.roll>0?r2(+f.roll/100-0.15):0;
function fitTxt(it,c){const h=+it.h;if(!it.fx||it.fx.rule!==2||!c.tall||!(h>0))return'';
  return [[it.f1,c.t1],[it.f2,c.t2]].filter(x=>x[0]&&x[1]).map(([code])=>{const f=fab(code);if(!f)return'';const L=FABRICS.filter(x=>x.active&&x.code!==code&&x.kind===f.kind&&x.tier===f.tier&&maxH(x)>=h-1e-9).map(x=>x.code);
    return esc(code)+' حده '+maxH(f)+' م. '+(L.length?'بدون زيادة ارتفاع من نفس الفئة: '+L.slice(0,8).map(esc).join('، ')+(L.length>8?' و'+(L.length-8)+' غيرها':''):'ما فيه قماش من نفس الفئة يكفي الارتفاع.')}).filter(Boolean).map(t=>`<span class="muted" style="flex-basis:100%">${t}</span>`).join('')}
/* فتح كل طبقة: 1 = اتجاه واحد، 2 = اتجاهين. الطبقة الثانية بلا قيمة = نفس الأولى */
const dirOf=(it,k)=>+(k?it.panels2||it.panels:it.panels)===1?1:2;
const dirN=n=>n===1?'اتجاه واحد':'اتجاهين';
const dirTxt=it=>!it.f2||dirOf(it,0)===dirOf(it,1)?dirN(dirOf(it,0)):'الأولى '+dirN(dirOf(it,0))+'، الثانية '+dirN(dirOf(it,1));
const styleTxt=it=>(it.style||'')+(it.f2&&it.style2&&it.style2!==it.style?' + '+it.style2:'');
function totals(items,disc){const C=items.map(calc),v=1+(+CFG.vat_rate||0);
  /* بنود الفئات: الإجمالي من السعر الشامل مباشرة عشان ما تنقص هللة، والضريبة هي الفرق */
  if(C.length&&C.every(c=>c.tier!=null)){const raw=C.reduce((a,c)=>a+c.raw,0),k=1-(+disc||0)/100,s=r2(raw),n=r2(raw*k),t=r2(raw*k*v);return{sub:s,disc:r2(s-n),net:n,vat:r2(t-n),total:t}}
  const sub=r2(C.reduce((a,c)=>a+c.total,0)),d=r2(sub*(+disc||0)/100),net=r2(sub-d),vat=r2(net*CFG.vat_rate);return{sub,disc:d,net,vat,total:r2(net+vat)}}
const qTot=q=>totals(q.items,q.disc).total;
const oTot=o=>totals(o.items,o.disc).total;
const needsOk=q=>(+q.disc||0)>+CFG.rep_discount_limit&&!q.discOk;
const qExpired=q=>q.status==='مرسل للعميل'&&q.date<day(-q.valid);
/* تسعير البند من الفئة: الطبقتان تتسعران على الفئة الأعلى بينهما */
function reprice(it){const a=fab(it.f1),b=fab(it.f2),T=tiers(),v=1+(+CFG.vat_rate||0),x=fxNow(it);
  const okT=t=>t!=null&&t<T.length,pr=(f,t,F)=>f.kind==='sheer'?+T[t].alone+(F>=3?wvOf(T[t]):0):+T[t].single;
  let t=null;if(a&&b){if(okT(a.tier)&&okT(b.tier))t=Math.max(a.tier,b.tier)}else if(a&&okT(a.tier))t=a.tier;
  x.tier=t;x.inc1=a&&t!=null?pr(a,t,x.F):0;x.inc2=b&&t!=null?pr(b,t,x.F2):0;x.two=a&&b&&t!=null&&a.kind!==b.kind?+T[t].two+((a.kind==='sheer'?x.F:x.F2)>=3?wvOf(T[t]):0):0;
  it.fx=x;it.tall=0;it.bundle=0;it.base1=r2(x.inc1/v);it.base2=r2(x.inc2/v);it.roll1=a?a.roll:0;it.roll2=b?b.roll:0}

/* ===== القاعدة ===== */
const ok=r=>{if(r.error)throw new Error(r.error.message);return r.data};
const T=t=>sb.from(t);
function legacyItem(i){const w=+i.width,h=+i.height,q=+i.qty,p=+i.price;const t=i.unit==='م²'?q*Math.max(w*h/1e4,1)*p:i.unit==='متر طولي'?q*w/100*p:q*p;
  return{room:i.room,style:'',f1:i.product||'بند',f2:'',base1:r2(t),base2:0,roll1:0,roll2:0,tall:0,bundle:0,w:1,h:'',qty:1,note:'',legacy:true}}
const mapItem=i=>(i.fabric1==null&&i.fabric2==null&&i.product)?legacyItem(i):{id:i.id,room:i.room,style:i.style,f1:i.fabric1||'',f2:i.fabric2||'',base1:+i.base1,base2:+i.base2,roll1:+i.roll1,roll2:+i.roll2,tall:+i.tall_pct,bundle:+i.bundle_pct,w:+i.width||'',h:+i.height||'',qty:+i.qty,note:i.note||'',color1:i.color1||'',color2:i.color2||'',panels:+i.panels||2,panels2:+i.panels2||+i.panels||2,style2:i.style2||'',fx:i.fx||null,estW:+i.est_width||0,estH:+i.est_height||0,mount:i.mount||'',direction:i.direction||''};
const itemRow=(it,i)=>({position:i,room:it.room||'',style:it.style||'',style2:it.f2?(it.style2||''):'',fabric1:it.f1||null,fabric2:it.f2||null,base1:+it.base1||0,base2:+it.base2||0,roll1:+it.roll1||0,roll2:+it.roll2||0,tall_pct:+it.tall||0,bundle_pct:+it.bundle||0,width:+it.w||0,height:+it.h||0,qty:+it.qty||1,note:it.note||'',color1:(it.color1||'').trim(),color2:it.f2?(it.color2||'').trim():'',panels:dirOf(it,0),panels2:it.f2?dirOf(it,1):null,fx:it.fx||null});
const byPos=(a,b)=>a.position-b.position;
async function loadAll(){
  const [pr,cu,fo,qu,or,st,fb,cf,fc,pu,ps,sk]=await Promise.all([
    T('profiles').select('*').order('created_at'),T('customers').select('*'),T('followups').select('*').order('created_at'),
    T('quotes').select('*, quote_items(*)'),T('orders').select('*, order_items(*)'),
    T('styles').select('*').order('id'),T('fabrics').select('*').order('code'),T('settings').select('*').eq('id',1).maybeSingle(),T('fabric_costs').select('*'),T('purchases').select('*'),T('purchase_settings').select('*').eq('id',1).maybeSingle(),T('quote_stock').select('*')]);
  USERS=ok(pr).map(p=>({id:p.id,name:p.full_name,role:p.role,active:p.active}));
  STYLES=ok(st).map(s=>({id:String(s.id),name:s.name,active:s.active,full:+s.fullness||3}));
  COSTS={};SUPS={};(fc.data||[]).forEach(c=>{COSTS[String(c.fabric_id)]=+c.cost;SUPS[String(c.fabric_id)]=c.supplier||''}); /* سعر الشراء يراه المدير فقط */
  PUR={};(pu.data||[]).forEach(x=>PUR[String(x.quote_id)]=x.lines||{});STK={};(sk.data||[]).forEach(x=>STK[String(x.quote_id)]={status:x.status,note:x.note||''});PCFG=Object.assign({sew:20,add:0,track:{}},ps.data&&ps.data.data);
  FABRICS=ok(fb).map(f=>({id:String(f.id),code:f.code,name:f.name,roll:+f.roll_width,kind:f.kind||'main',tier:f.tier==null?null:+f.tier,lock:!!f.tier_lock,active:f.active}));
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
/* عروض تنتظر المدير في المشتريات: جديدة من المندوب أو زادت كميتها. تختفي لما يحدد التوفر */
const pNeed=()=>isMgr()?pList().filter(q=>!qExpired(q)&&[KST[0],KST[3]].includes(pState(q))).sort((a,b)=>b.no-a.no):[];
const pMsg=q=>pState(q)===KST[3]?'كمية القماش زادت بعد المقاسات':'عرض سعر جديد من '+uname(q.by);
let pSeen=new Set();
/* بطاقة حمراء تبقى لين يفتحها أو يقفلها، مرة لكل عرض في الجلسة */
function pAlert(L){const b=$('pAlert'),on=sheet&&sheet.t==='p'?sheet.id:'';if(on)pSeen.add(on);if(location.hash==='#purchases')L.forEach(q=>pSeen.add(q.id));const N=L.filter(q=>!pSeen.has(q.id));
  b.hidden=!N.length;b.innerHTML=N.length?`<div><b>${ic('cart')}${N.length===1?esc(pMsg(N[0])):N.length===2?'عرضين ينتظرون تأكيدك':N.length+' عروض تنتظر تأكيدك'}</b><button type="button" class="xb" data-act="pAlX" aria-label="إغلاق">✕</button></div><p>${N.length===1?'عرض '+N[0].no+' · '+esc(cust(N[0].cid).name)+'. ':''}افتح التقرير الداخلي وتأكد من الكميات والألوان.</p><button type="button" class="btn" ${N.length===1?`data-act="open" data-t="p" data-id="${N[0].id}"`:'data-act="pAlGo"'}>${N.length===1?'افتح العرض':'افتح المشتريات'}</button>`:''}
function pTop(){const L=pNeed();return L.length?`<section class="redb" role="alert"><header>${ic('cart')}<div><b>${nP(L.length,'عرض واحد ينتظر','عرضين ينتظرون','عروض تنتظر','عرض ينتظر')} تأكيدك</b><span>افتح التقرير الداخلي لكل عرض، وتأكد من الكميات والألوان مع المورد قبل ما يعتمد العميل.</span></div></header>
  ${L.slice(0,6).map(q=>`<div class="rr"><b class="num">${q.no}</b><span><b>${esc(cust(q.cid).name)}</b><small>${esc(pMsg(q))} · ${fmtF(q.date)}</small></span><button class="btn sm" data-act="pInt" data-id="${q.id}">${ic('print')}التقرير الداخلي</button><button class="btn sm rd" data-act="open" data-t="p" data-id="${q.id}">افتح وتأكد</button></div>`).join('')}${L.length>6?`<p>و${L.length-6} غيرها في الجدول تحت.</p>`:''}</section>`:''}
function actions(){const a=[],me=ME.id;
  for(const o of myOrders()){
    if(isMgr()&&o.status==='بانتظار الموافقة')a.push({tone:'warn',icon:'box',title:'أمر تشغيل '+o.no+' بانتظار موافقتك',sub:cust(o.cid).name+' · '+uname(o.by),t:'o',id:o.id});
    if(o.by===me&&o.status==='مسودة')a.push({tone:o.ret?'bad':'info',icon:o.ret?'back':'box',title:o.ret?'أمر تشغيل '+o.no+' رجع لك من المدير':'أمر تشغيل '+o.no+' ينتظر المقاسات الفعلية',sub:cust(o.cid).name+(o.ret?' · '+o.ret:''),t:'o',id:o.id})}
  for(const q of myQuotes()){
    if(isMgr()&&pList().includes(q)&&!qExpired(q)){const ks=pState(q);if(ks===KST[0]||ks===KST[3])a.push({tone:'bad',icon:'cart',title:'عرض '+q.no+': '+pMsg(q),sub:cust(q.cid).name+' · افتح التقرير الداخلي وتأكد من الكميات والألوان',t:'p',id:q.id})}
    if(!isMgr()&&STK[q.id]&&STK[q.id].status==='no'&&q.status!=='معتمد'&&!['ملغي','مرفوض'].includes(q.status))a.push({tone:'bad',icon:'cart',title:'عرض '+q.no+': القماش أو اللون غير متوفر',sub:cust(q.cid).name+(STK[q.id].note?' · '+STK[q.id].note:''),t:'q',id:q.id});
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
const empty=t=>`<div class="empty">${t}</div>`;
const actRow=a=>`<button class="row act ${a.tone}" data-act="open" data-t="${a.t}" data-id="${a.id}"><span class="ai">${ic(a.icon)}</span><span class="grow"><b>${esc(a.title)}</b><small>${esc(a.sub)}</small></span></button>`;

function vHome(){
  const cs=myCust(),act=actions(),hr=new Date().getHours(),os=myOrders(),qs=myQuotes(),fg=isMgr()?forgotten():[];
  const run=os.filter(o=>['معتمد','في المصنع','جاهز للتركيب'].includes(o.status));
  const sold=os.filter(o=>!['مسودة','بانتظار الموافقة','ملغي'].includes(o.status)&&o.date.slice(0,7)===day(0).slice(0,7)).reduce((a,o)=>a+oTot(o),0);
  const kp=(n,l,go,tone,i)=>`<a class="kpi ${tone||''}" href="#${go}"><span class="ki">${ic(i)}</span><div><b class="num">${n}</b><span>${l}</span></div></a>`;
  return `<div class="hello"><div><h1>${hr<12?'صباح الخير':'مساء الخير'}، ${esc(ME.name.split(' ')[0])}</h1>
   <p>${act.length?'بنود تحتاج إجراء منك: '+act.length:'ما في شيء معلّق عليك الآن.'}</p></div>
   <button class="btn gold" data-act="newCust">${ic('plus')}عميل جديد</button></div>
  <div class="kpis">${kp(cs.filter(active).length,'عملاء نشطين','customers','k1','users')}${kp(qs.filter(q=>q.status==='مرسل للعميل'&&!qExpired(q)).length,'عروض بانتظار رد العميل','quotes','k2','doc')}
   ${kp(run.length,'أوامر قيد التنفيذ','orders','k3','box')}${kp(num(sold),'مبيعات الشهر شاملة الضريبة','orders','k4','check')}</div>
  <div class="cols"><section><h2>يحتاج إجراء منك</h2><div class="list">${act.map(actRow).join('')||empty('كل شيء تمام.')}</div></section>
  <section>${isMgr()?`<h2>عملاء بلا متابعة من 7 أيام</h2><div class="list">${fg.slice(0,8).map(rowC).join('')||empty('ما في عميل منسي.')}</div>`
   :`<h2>متابعاتي القادمة</h2><div class="list">${cs.filter(c=>active(c)&&openFU(c.id)&&openFU(c.id).remind&&!due(openFU(c.id))).sort((a,b)=>openFU(a.id).remind<openFU(b.id).remind?-1:1).slice(0,8).map(rowC).join('')||empty('ما في متابعات مجدولة.')}</div>`}</section></div>`;
}
/* القوائم: بحث + حالة + مندوب + صفحات، نفس الشكل في كل الشاشات */
const PAGE=20,newL=()=>({q:'',st:'',rep:'',p:1});
const LS={customers:newL(),tasks:newL(),quotes:newL(),orders:newL(),purchases:newL()};
const mCust=(c,q)=>{q=q.trim();if(!q)return true;if(!c)return false;return /^\d+$/.test(q)?c.phone.startsWith(q)||c.phone.startsWith('0'+q):c.name.includes(q)||c.district.includes(q)};
const td=(l,h,c)=>`<td data-l="${l}" class="${c||''}">${h}</td>`;
const tr=(t,id,cells)=>`<tr data-act="open" data-t="${t}" data-id="${id}">${cells.join('')}</tr>`;
const lk=(h,t,id)=>`<button class="lnk" data-act="open" data-t="${t}" data-id="${id}">${h}</button>`;
const dt=(head,rows,none)=>rows.length?`<div class="ox"><table class="dt"><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`:`<div class="ox">${empty(none)}</div>`;
const fmtF=x=>x?x.slice(0,10).split('-').reverse().join('/'):'—';
function listPage(k,title,btn,sts,rows,head,row,none,sub){const l=LS[k],n=rows.length,pages=Math.max(1,Math.ceil(n/PAGE));l.p=Math.min(l.p,pages);
  return `<div class="head"><h1>${title}</h1>${btn}${sub?`<p>${sub}</p>`:''}</div>
  <div class="tools"><input id="fq" data-k="${k}" type="search" inputmode="search" placeholder="بحث برقم الجوال أو الاسم${k==='quotes'||k==='orders'||k==='purchases'?' أو الرقم التسلسلي':''}" value="${esc(l.q)}" aria-label="بحث">
   <select data-lf="st" data-k="${k}" aria-label="الحالة"><option value="">كل الحالات</option>${sts.map(x=>`<option ${x===l.st?'selected':''}>${x}</option>`).join('')}</select>
   ${isMgr()?`<select data-lf="rep" data-k="${k}" aria-label="المندوب"><option value="">كل المناديب</option>${USERS.filter(u=>u.active).map(u=>`<option value="${u.id}" ${u.id===l.rep?'selected':''}>${esc(u.name)}</option>`).join('')}</select>`:''}
   ${l.q||l.st||l.rep?`<button class="lnk" data-act="lclr" data-k="${k}">مسح الفلتر</button>`:''}<span class="muted cnt">${n} سجل</span></div>
  ${dt(head,rows.slice((l.p-1)*PAGE,l.p*PAGE).map(row),none)}
  ${pages>1?`<div class="pager"><button class="btn sm" data-act="lp" data-k="${k}" data-d="-1" ${l.p<2?'disabled':''}>السابق</button><span>صفحة ${l.p} من ${pages}</span><button class="btn sm" data-act="lp" data-k="${k}" data-d="1" ${l.p>=pages?'disabled':''}>التالي</button></div>`:''}`}
const hR=()=>isMgr()?['المندوب']:[],tR=id=>isMgr()?[td('المندوب',esc(uname(id)))]:[];
function vCustomers(){const l=LS.customers;
  const cs=myCust().filter(c=>(!l.st||c.status===l.st)&&(!l.rep||c.rep===l.rep)&&mCust(c,l.q)).sort((a,b)=>b.no-a.no);
  return listPage('customers','العملاء',`<button class="btn gold" data-act="newCust">${ic('plus')}إضافة عميل</button>`,STAGES,cs,['#','اسم العميل','رقم الجوال','الحي','المصدر',...hR(),'تاريخ الإضافة','الحالة'],
   c=>tr('c',c.id,[td('#',c.no,'num'),td('العميل',lk(esc(c.name),'c',c.id),'tt'),td('الجوال',`<span class="num">${esc(c.phone)}</span>`),td('الحي',esc(c.district||'—')),td('المصدر',esc(c.source||'—')),...tR(c.rep),td('الإضافة',fmtF(iso(new Date(c.at))),'num'),td('الحالة',pill(c.status,SCLS[c.status]))]),'لا يوجد عملاء بهذه الشروط.')}
/* المهام: عميل نشط = مهمة على مندوبه. المتأخر أولاً ثم الأقرب، ثم اللي بلا تذكير */
const TST=['متأخرة','اليوم','قادمة','بلا تذكير'];
const tState=c=>{const f=openFU(c.id);return !f||!f.remind?'بلا تذكير':due(f)?'متأخرة':iso(new Date(f.remind))===day(0)?'اليوم':'قادمة'};
const TCLS={'متأخرة':'bad','اليوم':'warn','قادمة':'info','بلا تذكير':'mut'};
function vTasks(){const l=LS.tasks,rk=c=>{const f=openFU(c.id);return f&&f.remind?new Date(f.remind).getTime():9e15};
  const cs=myCust().filter(c=>active(c)&&(!l.st||tState(c)===l.st)&&(!l.rep||c.rep===l.rep)&&mCust(c,l.q)).sort((a,b)=>rk(a)-rk(b));
  return listPage('tasks','المهام والمتابعات',`<button class="btn gold" data-act="newCust">${ic('plus')}مهمة لعميل جديد</button>`,TST,cs,['اسم العميل','رقم الجوال',...(isMgr()?['المستخدم']:[]),'آخر متابعة','موعد التذكير','حالة العميل','المهمة'],
   c=>{const f=openFU(c.id),s=tState(c);return tr('c',c.id,[td('العميل',lk(esc(c.name),'c',c.id),'tt'),td('الجوال',`<span class="num">${esc(c.phone)}</span>`),...(isMgr()?[td('المستخدم',esc(uname(c.rep)))]:[]),td('آخر متابعة',f?`<span class="clip">${esc(f.note)}</span>`:'—'),td('التذكير',f&&f.remind?fmtDT(f.remind):'—'),td('حالة العميل',pill(c.status,SCLS[c.status])),td('المهمة',pill(s,TCLS[s]))])},'ما في مهام بهذه الشروط.','كل عميل نشط له مهمة عند مندوبه. افتح العميل واكتب المتابعة وموعد التذكير.')}
const qPill=q=>q.status==='مسودة'&&needsOk(q)?pill('خصم ينتظر المدير','bad'):qExpired(q)?pill('منتهي','mut'):pill(q.status,QCLS[q.status]);
const qHead=()=>['الرقم التسلسلي','اسم العميل','رقم الجوال','التاريخ',...hR(),'الإجمالي بعد الضريبة','الحالة'];
const qRow=q=>{const c=cust(q.cid);return tr('q',q.id,[td('الرقم',lk(q.no,'q',q.id),'num'),td('العميل',`<b>${esc(c.name)}</b>`,'tt'),td('الجوال',`<span class="num">${esc(c.phone)}</span>`),td('التاريخ',fmtF(q.date),'num'),...tR(q.by),td('الإجمالي',money(qTot(q)),'num'),td('الحالة',qPill(q))])};
const oHead=()=>['الرقم التسلسلي','اسم العميل','رقم الجوال','التاريخ','تاريخ التسليم',...hR(),'الإجمالي بعد الضريبة','المتبقي','الحالة'];
const oRow=o=>{const c=cust(o.cid);return tr('o',o.id,[td('الرقم',lk(o.no,'o',o.id),'num'),td('العميل',`<b>${esc(c.name)}</b>`,'tt'),td('الجوال',`<span class="num">${esc(c.phone)}</span>`),td('التاريخ',fmtF(o.date),'num'),td('التسليم',fmtF(o.due),'num'),...tR(o.by),td('الإجمالي',money(oTot(o)),'num'),td('المتبقي',money(oTot(o)-o.paid),'num'),td('الحالة',pill(o.status,OCLS[o.status]))])};
function vPipeline(){
  const cols=STAGES.slice(0,4);
  return `<div class="head"><h1>مسار العملاء</h1><p class="muted">الحالة تتحرك لحالها: أول متابعة، ثم عرض سعر، ثم أمر تشغيل معتمد.</p></div>
  <div class="board">${cols.map(s=>{const cs=myCust().filter(c=>c.status===s).sort((a,b)=>{const x=openFU(a.id),y=openFU(b.id);return (x&&x.remind||'9')<(y&&y.remind||'9')?-1:1});
   return `<section class="col"><h3>${pill(s,SCLS[s])}<span class="num">${cs.length}</span></h3>${cs.map(c=>{const f=openFU(c.id);return `<button class="card" data-act="open" data-t="c" data-id="${c.id}"><b>${esc(c.name)}</b><small><span class="num">${esc(c.phone)}</span></small>
    ${f?`<p>${esc(f.note)}</p>`:''}<span class="cf">${isMgr()?`<i>${esc(uname(c.rep))}</i>`:'<i></i>'}${f&&f.remind?pill(fmtDT(f.remind),due(f)?'bad':'mut'):s==='متعاقد'?'':pill('بلا تذكير','warn')}</span></button>`}).join('')||'<div class="none">فارغ</div>'}</section>`}).join('')}</div>`;
}
function vQuotes(){const l=LS.quotes,q0=l.q.trim();
  const qs=myQuotes().filter(q=>(!l.st||q.status===l.st)&&(!l.rep||q.by===l.rep)&&(String(q.no)===q0||mCust(cust(q.cid),q0))).sort((a,b)=>b.no-a.no);
  return listPage('quotes','عروض الأسعار',`<button class="btn gold" data-act="newQuote">${ic('plus')}إضافة عرض سعر</button>`,Object.keys(QCLS),qs,qHead(),qRow,'لا توجد عروض بهذه الشروط.')}
function vOrders(){const l=LS.orders,q0=l.q.trim();
  const os=myOrders().filter(o=>(!l.st||o.status===l.st)&&(!l.rep||o.by===l.rep)&&(String(o.no)===q0||mCust(cust(o.cid),q0))).sort((a,b)=>b.no-a.no);
  return listPage('orders','أوامر التشغيل','',[...OFLOW,'ملغي'],os,oHead(),oRow,'لا توجد أوامر تشغيل بهذه الشروط.','المندوب ينشئ الأمر من عرض معتمد ويدخل المقاسات الفعلية، والمدير يوافق.')}
function vSettings(){
  const act=STYLES.filter(s=>s.active);
  return `<div class="head"><h1>الإعدادات</h1></div>
  <h2>الفريق</h2><div class="list">${USERS.map(u=>`<div class="row"><span class="av">${esc(u.name.trim()[0]||'؟')}</span><span class="grow"><b>${esc(u.name)}</b>${u.id===ME.id?'<small>أنت</small>':''}</span>
   <select data-f="role" data-id="${u.id}" ${u.id===ME.id?'disabled':''} aria-label="الدور"><option value="rep" ${u.role==='rep'?'selected':''}>مندوب</option><option value="manager" ${u.role==='manager'?'selected':''}>مدير</option></select>
   ${pill(u.active?'مفعّل':'بانتظار التفعيل',u.active?'ok':'bad')}<button class="btn sm ${u.active?'':'gold'}" data-act="uTog" data-id="${u.id}" ${u.id===ME.id?'disabled':''}>${u.active?'إيقاف':'تفعيل'}</button></div>`).join('')}</div>
  <h2>طرق التفصيل</h2><form id="fStyle" class="tools"><input id="sName" placeholder="مثال: ويفي" autocomplete="off" aria-label="طريقة تفصيل جديدة"><button class="btn">إضافة</button>
   </form>
  <div class="ox"><table class="mx"><tr><th>الطريقة</th><th>الكسرة (كم ضعف العرض)</th><th></th></tr>${STYLES.map(s=>`<tr class="${s.active?'':'off'}"><td><b>${esc(s.name)}</b></td><td><input type="number" min="1" max="6" step="0.05" data-f="full" data-id="${s.id}" value="${s.full}" aria-label="كسرة ${esc(s.name)}"></td><td><button class="btn sm" data-act="sTog" data-id="${s.id}">${s.active?'إيقاف':'تفعيل'}</button></td></tr>`).join('')||'<tr><td colspan="3" class="empty">أضف طريقة تفصيل.</td></tr>'}</table></div>
  <h2>الأقمشة</h2><p class="muted">اكتب سعر شراء المتر شامل الضريبة، والنظام يحط القماش في فئته وسعر بيعه تلقائياً. سعر الشراء يظهر للمدير فقط.</p>
  <form id="fFab" class="tools"><input id="bCode" placeholder="كود القماش" autocomplete="off" aria-label="كود القماش" dir="ltr"><input id="bName" placeholder="الاسم الظاهر للعميل" autocomplete="off" aria-label="اسم القماش">
   <select id="bKind" aria-label="نوع القماش" style="max-width:210px;flex:0 1 210px"><option value="main">أساسي (بلاك أوت، لينن)</option><option value="sheer">شيفون</option></select>
   <input id="bRoll" type="number" min="0" step="1" placeholder="عرض الرول سم" aria-label="عرض الرول" style="max-width:140px"><input id="bCost" type="number" min="0" step="0.01" placeholder="سعر الشراء" aria-label="سعر شراء المتر شامل الضريبة" style="max-width:130px"><button class="btn">إضافة قماش</button></form>
  <div class="ox"><table class="mx"><tr><th>القماش</th><th>النوع</th><th>عرض الرول سم</th><th>سعر الشراء شامل</th><th>المورد</th><th>الفئة</th><th></th></tr>
  ${FABRICS.map(f=>`<tr class="${f.active?'':'off'}"><td><b dir="ltr">${esc(f.code)}</b><small>${esc(f.name)}</small></td>
   <td><select data-f="kind" data-id="${f.id}" aria-label="نوع ${esc(f.code)}"><option value="main" ${f.kind==='main'?'selected':''}>أساسي</option><option value="sheer" ${f.kind==='sheer'?'selected':''}>شيفون</option></select></td>
   <td><input type="number" min="0" data-f="roll" data-id="${f.id}" value="${f.roll}" aria-label="عرض رول ${esc(f.code)}"></td>
   <td><input type="number" min="0" step="0.01" data-f="cost" data-id="${f.id}" value="${COSTS[f.id]||''}" placeholder="—" aria-label="سعر شراء ${esc(f.code)}"></td>
   <td><input data-f="sup" data-id="${f.id}" value="${esc(SUPS[f.id]||'')}" aria-label="مورد ${esc(f.code)}"></td>
   <td><select data-f="tier" data-id="${f.id}" aria-label="فئة ${esc(f.code)}"><option value="">تلقائي: ${esc(tierName(tierOf(f.kind,COSTS[f.id])))}</option>${tiers().map((t,i)=>`<option value="${i}" ${f.lock&&f.tier===i?'selected':''}>${esc(t.name)} (ثابتة)</option>`).join('')}</select></td>
   <td><button class="btn sm" data-act="bTog" data-id="${f.id}">${f.active?'إيقاف':'تفعيل'}</button></td></tr>`).join('')||`<tr><td colspan="7" class="empty">أضف طرق التفصيل ثم الأقمشة، وبعدها تتفعّل عروض الأسعار.</td></tr>`}</table></div>
  <h2>الفئات السعرية</h2><p class="muted">حد سعر الشراء شامل الضريبة لكل فئة، وسعر بيع متر العرض شامل الضريبة والمسار والتركيب. القماش فوق أعلى حد يصير «تسعير خاص».</p>
  <form id="fTier"><div class="ox"><table class="mx"><tr><th>الفئة</th><th>حد شراء الأساسي</th><th>حد شراء الشيفون</th><th>بيع طبقة أساسي</th><th>بيع شيفون لحاله</th><th>بيع الطبقتين</th><th>زيادة الشيفون ويفي</th></tr>
  ${tiers().map((t,i)=>`<tr><td><input id="tg${i}name" value="${esc(t.name)}" aria-label="اسم الفئة ${i+1}" style="min-width:110px"></td>${['main','sheer','single','alone','two','wv'].map(k=>`<td><input id="tg${i}${k}" type="number" min="0" step="0.5" value="${k==='wv'?wvOf(t):+t[k]}" aria-label="${k} ${esc(t.name)}"></td>`).join('')}</tr>`).join('')}</table></div>
  <div class="acts"><button class="btn gold">حفظ الفئات</button></div></form>
  <h2>قواعد التسعير والشروط</h2><form id="fCfg" class="panel"><div class="fg">
   <label>اسم الجهة في عرض السعر<input id="gIss" value="${esc(CFG.issuer_name||'')}" autocomplete="off"></label>
   <label>رقم الآيبان (يُطبع في عرض السعر)<input id="gIban" value="${esc(CFG.issuer_iban||'')}" dir="ltr" autocomplete="off" placeholder="SA"></label>
   <label>الرقم الضريبي للجهة (15 رقم)<input id="gVatNo" value="${esc(CFG.issuer_vat||'')}" dir="ltr" inputmode="numeric" autocomplete="off"></label>
   <label>رقم السجل التجاري<input id="gCr" value="${esc(CFG.issuer_cr||'')}" dir="ltr" inputmode="numeric" autocomplete="off"></label>
   <label>اسم الشركة<input id="gName" value="${esc(CFG.company_name)}" autocomplete="off"></label>
   <label>حصة القماش من سعر المتر % (لحساب زيادة الفجات)<input id="gShare" type="number" min="0" max="100" step="1" value="${+CFG.fabric_share}"></label>
   <label>حد خصم المندوب بدون موافقة %<input id="gDisc" type="number" min="0" max="100" step="0.5" value="${+CFG.rep_discount_limit}"></label>
   <label>صلاحية عرض السعر بالأيام<input id="gValid" type="number" min="1" value="${+CFG.valid_days}"></label>
   <label>الدفعة المقدمة %<input id="gDep" type="number" min="0" max="100" value="${+CFG.deposit_pct}"></label>
   <label>نسبة الضريبة %<input id="gVat" type="number" min="0" max="100" step="0.5" value="${r2(CFG.vat_rate*100)}"></label>
   <label class="w">الشروط والأحكام (تُطبع في كل عرض سعر، كل شرط في سطر)<textarea id="gTerms" rows="7">${esc(CFG.terms)}</textarea></label></div>
   <button class="btn gold">حفظ</button></form>`;
}
/* ===== المشتريات (للمدير فقط) =====
   الكميات من أمر التشغيل إذا انرفعت المقاسات الفعلية، وإلا من عرض السعر. وتنحسب دائماً بقاعدة القماش الحالية. */
let PUR={},STK={},PCFG={sew:20,add:0,track:{}},pd=null;
const KST=['بانتظار التأكد','متوفر','غير متوفر','الكمية زادت'];
const KCLS={'بانتظار التأكد':'bad','متوفر':'ok','غير متوفر':'bad','الكمية زادت':'bad'};
const liveO=q=>S.orders.find(o=>o.qid===q.id&&!['ملغي','مسودة'].includes(o.status));
const pSrc=q=>{const o=liveO(q);return{o,items:(o||q).items}};
const trackCm=F=>F>=3?4:3; /* المسار مع الرنر: ويفي 4 سم، أمريكي 3 سم */
const trackCost=s=>{const st=STYLES.find(x=>x.name===s),v=st&&PCFG.track[st.id];return v==null||v===''?10:+v};
const nP=(n,one,two,few,many)=>n===1?one:n===2?two:n+' '+(n<=10?few:many);
const fajat=n=>nP(n,'فجة وحدة','فجتين','فجات','فجة'),qitaa=n=>nP(n,'قطعة وحدة','قطعتين','قطع','قطعة');
/* طبقات الستارة: كل طبقة وش يُقص لها */
function cuts(it){if(it.legacy)return[];const x=it.fx&&it.fx.rule===2?it.fx:fxNow(it),q=+it.qty||1;
  return[[it.f1,it.color1,it.style,x.F,it.roll1],[it.f2,it.color2,it.style2||it.style,x.F2||x.F,it.roll2]].filter(a=>a[0]).map(([code,color,style,F,roll],k)=>{
    const f=fab(code),R=+roll||(f?f.roll:0),np=dirOf(it,k),g=fabQty(Object.assign({},it,{fx:x,panels:np}),R,F);
    const n=(g.N||np)*q,len=g.N?r2(g.D+(+PCFG.add||0)/100):Math.ceil(g.L/np*100-1e-6)/100;
    return{k,code,color:(color||'').trim(),style,F,R,N:g.N,per:g.N||np,n,len,Q:r2(n*len),w:+it.w||0,h:+it.h||0,q}})}
const cutTxt=c=>c.N?fajat(c.N):'بدون فجات';
function pLines(q){const m=new Map();pSrc(q).items.forEach((it,i)=>cuts(it).forEach(c=>{const key=c.code+'|'+c.color;if(!m.has(key))m.set(key,{key,code:c.code,color:c.color,R:c.R,cuts:[],Q:0});const l=m.get(key);l.cuts.push(Object.assign({i,room:it.room},c));l.Q=r2(l.Q+c.Q)}));return[...m.values()]}
/* توزيع القطع على اللفات: رقم واحد = كل اللفات بهذا الطول، عدة أرقام = اللفات الموجودة عند المورد بالضبط */
function packRolls(l,txt){const R=String(txt||'').split(/[^\d.]+/).map(Number).filter(x=>x>0);if(!R.length)return null;
  const P=[];l.cuts.forEach(c=>{for(let i=0;i<c.n;i++)P.push(c.len)});P.sort((a,b)=>b-a);
  const one=R.length===1,bins=one?[]:R.sort((a,b)=>b-a).map(x=>({len:x,left:x,p:[]})),miss=[];
  for(const p of P){let b=bins.find(x=>x.left>=p-1e-9);if(!b&&one&&p<=R[0]+1e-9){b={len:R[0],left:R[0],p:[]};bins.push(b)}if(b){b.left=r2(b.left-p);b.p.push(p)}else miss.push(p)}
  const used=bins.filter(b=>b.p.length);return{used,miss,buy:r2(used.reduce((a,b)=>a+b.len,0)),left:r2(used.reduce((a,b)=>a+b.left,0))}}
/* ===== العلامات البصرية: كل قماش له لون وحرف ثابت في الشاشة وكل التقارير، والشكل يكفي لو الطباعة أبيض وأسود ===== */
const FCOL=['#0b7a8f','#a3195b','#5b3f9e','#2e7d32','#8a5a00','#1f5fa8','#7a2e2e','#444c52'],FLET='أبجدهوزحطي';
const bdg=i=>`<span class="fb" style="background:${FCOL[i%FCOL.length]}">${FLET[i]||i+1}</span>`;
const fIdx=(q,key)=>pLines(q).findIndex(l=>l.key===key);
const svgT=(x,y,t,s,c)=>`<text x="${x}" y="${y}" font-size="${s}" font-weight="700" text-anchor="middle" fill="${c}">${t}</text>`;
const PAN='#e9952b',STR='#3aa0b3';
const panI=(x,n)=>`<rect x="${x}" y="1" width="13" height="26" rx="1.5" fill="${PAN}" stroke="#7a4700"/>${n?svgT(x+6.5,18,n,10,'#000'):''}`,strI=(x,n,w=44)=>`<rect x="${x}" y="8" width="${w}" height="12" rx="1.5" fill="${STR}" stroke="#0a4a57"/>${n?svgT(x+w/2,18,n,10,'#000'):''}`;
/* فجات = مستطيلات واقفة برتقالي، قطعة متصلة = شريط ممدود أزرق. كل مجموعة ستارة وحدة */
function cutPic(c){const w=c.N?15:47,g=10,fit=c.n<=(c.N?14:4),Q=fit?c.q:1;let x=1,h='',k=0;for(let a=0;a<Q;a++){for(let b=0;b<c.per&&b<16;b++){k++;h+=c.N?panI(x,k):strI(x,k);x+=w}x+=g}
  if(!fit&&c.q>1){h+=svgT(x+8,19,'×'+c.q,13,'#000');x+=24}return `<svg class="cp" viewBox="0 0 ${x} 28" width="${x}" height="28" direction="ltr" role="img" aria-label="${cutTxt(c)}">${h}</svg>`}
/* اللفة كشريط: وش ينقص منها وكم يبقى */
function rollPic(l,txt){const k=packRolls(l,txt);if(!k)return'';const pl=new Set(l.cuts.filter(c=>c.N).map(c=>c.len));
  return `<div class="rl">${k.used.map((b,i)=>{let x=0;const W=600,f=W/b.len,seg=b.p.map(p=>{const w=p*f,o=`<rect x="${x}" y="1" width="${w}" height="24" fill="${pl.has(p)?PAN:STR}" stroke="#333" stroke-width=".8"/>${w>26?svgT(x+w/2,17,r2(p).toFixed(2),11,'#000'):''}`;x+=w;return o}).join(''),r=W-x;
   return `<div><b>لفة ${i+1}: ${num(b.len)} م</b><svg viewBox="0 0 ${W} 26" width="100%" direction="ltr">${seg}${r>1?`<rect x="${x}" y="1" width="${r}" height="24" fill="#fff" stroke="#333" stroke-width=".8" stroke-dasharray="4 3"/>${r>60?svgT(x+r/2,17,'باقي '+r2(b.left).toFixed(2),11,'#444'):''}`:''}</svg></div>`}).join('')}${k.miss.length?`<div class="al bad">✕ اللفات ما تكفي. ${qitaa(k.miss.length)} ما دخلت: ${k.miss.map(x=>r2(x).toFixed(2)).join('، ')} م</div>`:''}</div>`}
const AVT={ok:['ok','✓ متوفر'],no:['bad','✕ غير متوفر'],up:['bad','↑ الكمية زادت'],'':['wn','؟ لم يتأكد']};
const avTag=a=>`<span class="av2 ${AVT[a][0]}">${AVT[a][1]}</span>`;
const pVal=(q,l)=>{const v=(pd&&pd.qid===q.id?pd.lines:PUR[q.id]||{})[l.key]||{};return v};
const pSup=(q,l)=>{const v=pVal(q,l).sup,f=fab(l.code);return v!=null?v:f&&SUPS[f.id]||''};
const pPrice=(q,l)=>{const v=pVal(q,l).price,f=fab(l.code);return v!=null&&v!==''?+v:f&&COSTS[f.id]||0};
/* التأكيد يبقى صالح طالما الكمية المؤكدة تغطي المطلوب */
const pAv=(q,l)=>{const v=pVal(q,l);return v.av==='ok'&&!(pd&&pd.qid===q.id&&pd.touched[l.key])&&+v.qty<l.Q-0.005?'up':v.av||''};
function pState(q){const s=STK[q.id];if(s&&s.status==='no')return KST[2];const L=pLines(q),P=PUR[q.id]||{};
  if(s&&s.status==='ok')return L.some(l=>!(P[l.key]&&P[l.key].av==='ok'&&+P[l.key].qty>=l.Q-0.005))?KST[3]:KST[1];return KST[0]}
function pCost(q){const L=pLines(q),{items,o}=pSrc(q);let fabC=0,miss=[],sew=0,trk=0;
  L.forEach(l=>{const p=pPrice(q,l),v=pVal(q,l),k=v.whole?packRolls(l,v.rolls):null;if(!(p>0))miss.push(l);fabC+=(k&&k.buy?k.buy:l.Q)*p});
  items.forEach(it=>cuts(it).forEach(c=>{const m=c.w*c.q;sew+=m*(+PCFG.sew||0);trk+=m*trackCost(c.style)}));
  const v=1+(+CFG.vat_rate||0),net=totals(items,(o||q).disc).net,cost=r2(fabC+sew+trk),cn=r2((fabC+trk)/v+sew);
  return{fab:r2(fabC),sew:r2(sew),trk:r2(trk),cost,net,cn,gp:r2(net-cn),miss}}
const pList=()=>S.quotes.filter(q=>!['ملغي','مرفوض'].includes(q.status)&&!(liveO(q)&&liveO(q).status==='تم التركيب')&&pLines(q).length);
function vPurchases(){const l=LS.purchases,q0=l.q.trim();
  const qs=pList().filter(q=>(!l.st||pState(q)===l.st)&&(!l.rep||q.by===l.rep)&&(String(q.no)===q0||mCust(cust(q.cid),q0))).sort((a,b)=>b.no-a.no);
  return pTop()+listPage('purchases','المشتريات','',KST,qs,['عرض السعر','اسم العميل','المندوب','الأقمشة','إجمالي القماش م','التكلفة شامل الضريبة','حالة العرض','توفر القماش'],
   q=>{const L=pLines(q),c=pCost(q),s=pState(q);return tr('p',q.id,[td('العرض',lk(q.no,'p',q.id),'num'),td('العميل',`<b>${esc(cust(q.cid).name)}</b>`,'tt'),td('المندوب',esc(uname(q.by))),td('الأقمشة',L.length,'num'),td('القماش',num(L.reduce((a,x)=>a+x.Q,0)),'num'),td('التكلفة',c.miss.length?'<span class="muted">ناقص سعر شراء</span>':money(c.cost),'num'),td('العرض',liveO(q)?pill('أمر تشغيل '+liveO(q).no,'info'):qPill(q)),td('التوفر',pill(s,KCLS[s]))])},
   'لا توجد طلبات بهذه الشروط.','كل عرض سعر يوصل هنا تلقائياً. تأكد من القماش واللون والكمية مع المورد قبل ما يعتمد العميل.')
  +`<h2>ثوابت التكلفة</h2><form id="fPcfg" class="panel"><div class="fg"><label>الخياطة: سعر متر العرض لكل طبقة<input id="pcSew" type="number" min="0" step="0.5" value="${+PCFG.sew}"></label>
   ${STYLES.filter(s=>s.active).map(s=>`<label>مسار ${esc(s.name)}: سعر المتر شامل الضريبة<input id="pcT${s.id}" type="number" min="0" step="0.5" value="${trackCost(s.name)}"></label>`).join('')}
   <label>زيادة على طول قص الفجة سم (للشراء فقط)<input id="pcAdd" type="number" min="0" max="60" step="1" value="${+PCFG.add||0}"></label></div><button class="btn gold">حفظ</button></form>`}
function rollTxt(l,v){const k=packRolls(l,v.rolls);if(!k)return'';
  return (k.used.length?`<span>${nP(k.used.length,'لفة وحدة','لفتين','لفات','لفة')} (${k.used.map(b=>num(b.len)).join(' + ')} م)، يبقى ${num(k.left)} م</span>`:'')+(k.miss.length?pill('ما تكفي: باقي '+qitaa(k.miss.length)+' أطولها '+num(k.miss[0])+' م','bad'):pill('اللفات تكفي','ok'))}
function pCalc(q,l){const v=pVal(q,l),p=pPrice(q,l),k=v.whole?packRolls(l,v.rolls):null,m=k&&k.buy?k.buy:l.Q;
  return `${rollPic(l,v.rolls)}${rollTxt(l,v)}${pAv(q,l)==='up'?pill('الكمية زادت من '+num(v.qty)+' إلى '+num(l.Q)+' م، أكّد من جديد','bad'):''}<b class="num">${p>0?money(m*p):'اكتب سعر الشراء'}</b>`}
function pRepHtml(q){const G=supGroups(q);return `<button class="btn gold" data-act="pInt" data-id="${q.id}">${ic('print')}التقرير الداخلي</button>`+G.filter(g=>g[0]).map(([s])=>`<button class="btn" data-act="pSupp" data-id="${q.id}" data-s="${esc(s)}">${ic('print')}للمورد: ${esc(s)}</button>`).join('')+(G.some(g=>!g[0])?'<span class="muted">اكتب المورد لكل قماش عشان يطلع تقريره.</span>':'')}
function pTotHtml(q){const c=pCost(q);return `<dl class="tot"><dt>القماش</dt><dd>${money(c.fab)}</dd><dt>الخياطة</dt><dd>${money(c.sew)}</dd><dt>المسارات</dt><dd>${money(c.trk)}</dd><dt class="g">التكلفة ر.س</dt><dd class="g">${money(c.cost)}</dd>${c.miss.length?'':`<dt>البيع بدون الضريبة</dt><dd>${money(c.net)}</dd><dt>الباقي بعد التكلفة</dt><dd>${money(c.gp)}${c.net>0?' ('+Math.round(c.gp/c.net*100)+'%)':''}</dd>`}</dl>${c.miss.length?`<div class="note warn">التكلفة ناقصة: ${c.miss.length} قماش بدون سعر شراء.</div>`:'<p class="muted">الباقي محسوب بدون ضريبة القماش والمسارات، وقبل الرواتب والتركيب والمصاريف.</p>'}`}
function drawPurch(b){const q=quote(sheet.id),c=cust(q.cid),{o}=pSrc(q),L=pLines(q),s=pState(q);
  if(!pd||pd.qid!==q.id)pd={qid:q.id,lines:JSON.parse(JSON.stringify(PUR[q.id]||{})),note:(STK[q.id]||{}).note||'',touched:{}};
  $('shB0').textContent='المشتريات';$('shT').innerHTML=`عرض سعر <span class="num">${q.no}</span> ${pill(s,KCLS[s])}`;
  const sup=[...new Set(Object.values(PUR).flatMap(x=>Object.values(x).map(y=>y.sup)).filter(Boolean))];
  b.innerHTML=`<div class="acts"><span id="pRep" class="acts" style="margin:0">${pRepHtml(q)}</span>${o&&OFLOW.indexOf(o.status)>=2?`<button class="btn" data-act="pTail" data-id="${o.id}">${ic('print')}تقرير الخياط</button>`:''}<button class="btn" data-act="open" data-t="q" data-id="${q.id}">فتح عرض السعر</button></div>
  ${[KST[0],KST[3]].includes(s)?`<div class="redb one" role="alert"><header>${ic('cart')}<div><b>${s===KST[3]?'الكمية زادت. أكّد من جديد':'هذا العرض ينتظر تأكيدك'}</b><span>1. افتح التقرير الداخلي وراجع الكميات والألوان. 2. اسأل المورد. 3. اختر «متوفر» أو «غير متوفر» لكل قماش واحفظ.</span></div></header></div>`:''}
  ${o?`<div class="note ok">الكميات من المقاسات الفعلية في أمر التشغيل ${o.no}.</div>`:'<div class="note warn">الكميات تقديرية من عرض السعر. لا تشترِ القماش قبل أمر التشغيل والمقاسات الفعلية.</div>'}
  <datalist id="supL">${sup.map(x=>`<option value="${esc(x)}">`).join('')}</datalist>
  <form id="fPur">${L.map((l,i)=>{const v=pVal(q,l),av=pAv(q,l),f=fab(l.code);return box(`${bdg(i)} ${esc(fabLabel(l.code))} <span dir="ltr">${esc(l.code)}</span> · اللون: ${esc(l.color||'غير محدد')}`,`
   <div class="ox"><table class="dt"><thead><tr><th>الستارة</th><th>التفصيل</th><th>العرض × الارتفاع م</th><th>العدد</th><th>الفجات</th><th>القص</th><th>القماش م</th></tr></thead><tbody>${l.cuts.map(x=>`<tr>${td('الستارة',`<b>${x.i+1}. ${esc(x.room||'ستارة')}</b>`,'tt')}${td('التفصيل',esc(x.style))}${td('المقاس',num(x.w)+' × '+num(x.h),'num')}${td('العدد',x.q,'num')}${td('الفجات',cutPic(x)+' '+pill(cutTxt(x),x.N?'warn':'info'))}${td('القص',`${x.n} × ${num(x.len)} م`,'num')}${td('القماش',`<b>${num(x.Q)}</b>`,'num')}</tr>`).join('')}
   <tr>${td('الإجمالي','<b>الإجمالي</b>','tt')}<td colspan="5" class="hide-s"></td>${td('القماش',`<b>${num(l.Q)}</b>`,'num')}</tr></tbody></table></div>
   ${!l.color?'<div class="note bad">اللون غير محدد. رجّع العرض للمندوب يكتب اللون.</div>':''}${!(l.R>0)?'<div class="note bad">عرض القماش غير مسجل في الإعدادات، فما ينعرف هل يحتاج فجات.</div>':''}
   <div class="eg pg"><label>التوفر<select data-pl="${i}" data-k="av">${opts([['','لم يتم التأكد'],['ok','متوفر'],['no','غير متوفر']],av==='up'?'':av)}</select></label>
    <label>المورد<input data-pl="${i}" data-k="sup" list="supL" value="${esc(pSup(q,l))}" autocomplete="off"></label>
    <label>سعر المتر شامل الضريبة<input data-pl="${i}" data-k="price" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(v.price??(f&&COSTS[f.id]||'')??'')}"></label>
    <label>أطوال اللفات عند المورد م<input placeholder="50 أو 50، 43" data-pl="${i}" data-k="rolls" inputmode="text" value="${esc(v.rolls||'')}" autocomplete="off"></label>
    <label>طريقة البيع<select data-pl="${i}" data-k="whole">${opts([['','بالمتر'],['1','لفة كاملة']],v.whole?'1':'')}</select></label></div>
   <footer class="sum" id="pc${i}">${pCalc(q,l)}</footer>`)}).join('')}
   ${box('النتيجة للمندوب',`<label style="display:grid;gap:4px" class="muted">ملاحظة للمندوب، مثل اللون البديل (يشوفها المندوب)<input id="pNote" value="${esc(pd.note)}" autocomplete="off"></label><div class="acts"><button class="btn gold">حفظ</button><span class="muted">إذا كل الأقمشة «متوفر» يقدر المندوب يعتمد موافقة العميل.</span></div><div class="err" id="pErr"></div>`)}
   ${box('التكلفة',`<div id="pTot">${pTotHtml(q)}</div>`)}</form>`}
async function savePurch(){const q=quote(pd.qid),L=pLines(q),lines={};
  for(const l of L){const v=Object.assign({},pd.lines[l.key]),av=pAv(q,l);v.av=av==='up'?'':av;v.sup=pSup(q,l);if(v.av==='ok'&&!l.color)return $('pErr').textContent='ما تقدر تأكد توفر '+fabLabel(l.code)+' بدون لون. رجّع العرض للمندوب.';v.qty=v.av==='ok'?l.Q:0;lines[l.key]=v}
  const a=L.map(l=>lines[l.key].av),st=a.includes('no')?'no':a.every(x=>x==='ok')?'ok':'',note=pd.note.trim();
  if(await run(async()=>{ok(await T('purchases').upsert({quote_id:+q.id,lines,updated_at:new Date().toISOString()}));
    if(st)ok(await T('quote_stock').upsert({quote_id:+q.id,status:st,note}));else ok(await T('quote_stock').delete().eq('quote_id',q.id));pd=null},$('pErr')))toast(st==='ok'?'تم. المندوب يقدر يعتمد العميل الآن.':st==='no'?'تم. وصل للمندوب إن القماش غير متوفر.':'تم الحفظ.')}
/* حالة التوفر في صفحة العرض، للمندوب والمدير */
function stkHtml(q){if(!['مسودة','مرسل للعميل','معتمد'].includes(q.status)||!pLines(q).length)return'';const s=STK[q.id],t=s?(s.status==='ok'?'القماش واللون متوفرين.':'القماش أو اللون غير متوفر.'):'توفر القماش واللون: بانتظار تأكيد المشتريات.';
  return `<div class="note ${s?(s.status==='ok'?'ok':'bad'):'warn'}">${t}${s&&s.note?' '+esc(s.note):''}</div>`}

/* ===== التقارير المطبوعة ===== */
const m2=n=>r2(n).toFixed(2);
const pHead=(t,sub)=>`<header><h1>${esc(CFG.company_name)}</h1><div><b>${t}</b><span>${sub}</span></div></header>`;
/* رقم القماش كما يعرفه المورد: الكود-اللون */
const fabNo=l=>!l.color||l.code.endsWith('-'+l.color)?l.code:l.code+'-'+l.color;
const supOf=(q,l)=>pSup(q,l).trim().replace(/\s+/g,' ');
function supGroups(q){const G=new Map();pLines(q).forEach(l=>{const s=supOf(q,l);if(!G.has(s))G.set(s,[]);G.get(s).push(l)});return[...G].sort((a,b)=>!a[0]-!b[0])}
const npOf=l=>l.cuts.reduce((a,c)=>a+(c.N?c.n:0),0);
/* التفصيل بالغرف: الغرفة عنوان، وستايرها تحت بعض. الترقيم 1-1، 1-2 واحد في كل التقارير */
function rooms(items){const m=new Map();items.forEach((it,i)=>{if(it.legacy)return;const r=(it.room||'').trim().replace(/\s+/g,' '),k=r||'#'+i;if(!m.has(k))m.set(k,{name:r||'بدون اسم غرفة',list:[]});const g=m.get(k).list;cuts(it).forEach(c=>g.push({it,i,c,key:c.code+'|'+c.color}))});
  return[...m.values()].map((r,n)=>({n:n+1,name:r.name,list:r.list.map((x,k)=>({...x,no:(n+1)+'-'+(k+1)}))}))}
const cutLn=c=>`${cutPic({...c,q:1,n:c.per})} <span class="nw">${c.N?fajat(c.per):qitaa(c.per)+' متصلة'} × ${m2(c.len)} م</span>${c.q>1?` <b class="hq">لكل وحدة، العدد ${c.q}</b>`:''}`;
const ln1=(no,title,sub,end,c)=>`<div class="l1 nb ${c||''}"><span class="no1" dir="ltr">${no}</span><div class="lm"><b>${title}</b><p>${sub}</p></div><div class="le">${end}</div></div>`;
const fT=c=>`<span dir="ltr">${esc(fabNo(c))}</span> <small>${esc(fabLabel(c.code))}</small>${c.color?'':' <span class="rd">✕ اللون غير محدد</span>'}`;
const pRef=(q,o)=>'مرجع '+(o?'أمر تشغيل '+o.no:'عرض '+q.no)+' · '+fmtF(day(0));
const lineBuy=(q,l)=>{const v=pVal(q,l),k=v.whole?packRolls(l,v.rolls):null;return k&&k.buy?k.buy:l.Q};
/* التكلفة: سطر لكل بند، والمسارات مجمّعة حسب نوعها */
function costHtml(q){const c=pCost(q),use=pLines(q).reduce((a,l)=>a+l.Q*pPrice(q,l),0),ex=r2(c.fab-use),T=new Map();let M=0;
  pSrc(q).items.forEach(it=>cuts(it).forEach(x=>{const m=x.w*x.q;M+=m;T.set(x.style,(T.get(x.style)||0)+m)}));
  const row=(n,d,v,g)=>`<div class="cr1 ${g||''}"><span>${n}${d?` <small>${d}</small>`:''}</span><b>${money(v)}</b></div>`;
  return `<section class="nb"><h2>3. التكلفة</h2>${row('القماش',ex>0.01?`منها ${money(ex)} باقي لفات كاملة`:'',c.fab)}${[...T].map(([n,m])=>row('مسار '+esc(n),`${m2(m)} م × ${num(trackCost(n))} ريال`,m*trackCost(n))).join('')}${row('الخياطة',`${m2(M)} م × ${num(PCFG.sew)} ريال`,c.sew)}${row('الإجمالي','ريال',c.cost,'tt1')}
   ${c.miss.length?`<p class="rd"><b>✕ الإجمالي ناقص: ${c.miss.length} قماش بدون سعر شراء</b></p>`:''}</section>`}
/* الداخلي: كل الموردين، والإجمالي المطلوب من كل مورد بأرقام الأقمشة */
function printInternal(q){const {o}=pSrc(q),G=supGroups(q);
  $('print').innerHTML=`${pHead('تقرير المشتريات الداخلي',pRef(q,o))}<p class="pc">${esc(cust(q.cid).name)} · المندوب ${esc(uname(q.by))} · <b>${o?'المقاسات فعلية':'المقاسات تقديرية، لا تشترِ قبل أمر التشغيل'}</b></p>
   <h2>1. المطلوب شراؤه</h2>${G.map(([s,ls])=>`<div class="nb"><h3 class="${s?'':'rd'}">${esc(s||'✕ لم يُحدد المورد')}</h3>${ls.map(l=>{const a=pAv(q,l);return `<div class="l1"><div class="lm"><b>${fT(l)}</b></div><div class="lc">${npOf(l)?fajat(npOf(l)):'بدون فجات'}</div><div class="la ${AVT[a][0]}">${AVT[a][1]}</div><div class="le">${m2(l.Q)} م</div></div>`}).join('')}</div>`).join('')}
   <h2>2. الغرف</h2>${rooms(pSrc(q).items).map(r=>`<section class="rm nb"><h3>${r.n}. ${esc(r.name)}</h3>${r.list.map(x=>ln1(x.no,fT(x.c),`${esc(x.c.style)} · ${m2(x.c.w)} × ${m2(x.c.h)} م · ${cutLn(x.c)}`,m2(x.c.Q)+' م')).join('')}</section>`).join('')}
   ${costHtml(q)}`;window.print()}
/* الخارجي: مورد واحد فقط، بلا اسم العميل وبلا أسعار وبلا أي ذكر لمورد آخر */
function printSupplier(q,s){const {o}=pSrc(q),g=supGroups(q).find(x=>x[0]===s);if(!s||!g)return;const R=rooms(pSrc(q).items).flatMap(r=>r.list);
  $('print').innerHTML=`${pHead(o?'طلب قماش':'استفسار عن توفر قماش',pRef(q,o))}<p class="pc">المورد: <b>${esc(s)}</b>${o?'':' · كميات تقديرية'}</p>
   ${g[1].map(l=>`<section class="sf nb"><header><b dir="ltr">${esc(fabNo(l).replace(/^[A-Z]{2}-(?=\d)/,''))}</b><span>${m2(l.Q)} م</span></header>${R.filter(x=>x.key===l.key).map(x=>`<div class="l1"><div class="lm">ستارة <span dir="ltr">${x.no}</span></div><div class="lc2">${cutLn(x.c)}</div><div class="le">${m2(x.c.Q)} م</div></div>`).join('')}</section>`).join('')}
   <p class="pc">كل فجة أو قطعة تكون متصلة من نفس اللفة.</p>`;window.print()}
/* رسم الستارة بمقاساتها */
function curtSvg(it,c,q){const w=+it.w,h=+it.h,k=Math.min(330/w,170/h),W=Math.max(70,w*k),H=Math.max(80,h*k),x0=250-W/2,y0=46,y1=y0+H,np=dirOf(it,c.k),x1=x0+W;
  const tx=(x,y,t,s,b,a)=>`<text x="${x}" y="${y}" font-size="${s||12}" text-anchor="${a||'middle'}" ${b?'font-weight="700"':''} direction="rtl">${t}</text>`,ln=(a,b,d,e,s)=>`<line x1="${a}" y1="${b}" x2="${d}" y2="${e}" stroke="#000" stroke-width="${s||1}"/>`;
  let g='';const gap=np===2?5:0,lw=(W-gap)/np,cl=y1-9;
  for(let i=0;i<np;i++){const a=x0+i*(lw+gap),n=Math.max(3,Math.round(lw/11)),p=lw/n;g+=`<path d="M${a} ${y0+8}H${a+lw}V${cl}${Array.from({length:n},()=>`q${-p/2} 5 ${-p} 0`).join('')}Z" fill="#e6eef0" stroke="#000"/>`;for(let j=1;j<n;j++)g+=`<line x1="${a+j*p}" y1="${y0+10}" x2="${a+j*p}" y2="${cl}" stroke="#8a979c" stroke-width=".7"/>`}
  if(c.N>1)for(let j=1;j<c.N;j++)g+=`<line x1="${x0+W*j/c.N}" y1="${y0+8}" x2="${x0+W*j/c.N}" y2="${cl}" stroke="#c00" stroke-width="2" stroke-dasharray="6 3"/>`;
  const ar=(a,b,y)=>`<line x1="${a}" y1="${y}" x2="${b}" y2="${y}" stroke="#000" stroke-width="2.2"/><path d="M${b} ${y}l${b>a?-9:9} -5v10z"/>`,my=(y0+cl)/2;
  g+=np===2?ar(250-gap-8,x0+14,my)+ar(250+gap+8,x1-14,my):'';
  g+=`<path d="M${x1+8} ${cl}h16M${x1+8} ${y1+3}h16" stroke="#c00" stroke-width="1.6"/>`+`<text x="${x1+30}" y="${y1-2}" font-size="13" font-weight="700" fill="#c00" text-anchor="end" direction="rtl">1 سم</text>`;
  return `<svg viewBox="0 0 500 ${H+100}"  width="100%">${ln(x0-34,y0,x1+34,y0,2)}${ln(x0-34,y1+4,x1+34,y1+4,2)}${tx(x1+44,y0+4,'السقف',12,0,'end')}${tx(x1+44,y1+19,'الأرض',12,0,'end')}
   <rect x="${x0}" y="${y0+1}" width="${W}" height="6" fill="#000"/>${g}${ln(x0,26,x1,26)}${ln(x0,21,x0,31)}${ln(x1,21,x1,31)}${tx((x0+x1)/2,17,'عرض المسار '+m2(w)+' م',13,1)}
   ${ln(x0-16,y0,x0-16,cl)}${ln(x0-21,y0,x0-11,y0)}${ln(x0-21,cl,x0-11,cl)}<text transform="translate(${x0-24} ${(y0+cl)/2}) rotate(-90)" font-size="13" font-weight="700" text-anchor="middle" direction="rtl">الارتفاع ${m2(h)} م</text>
   ${tx(250,y1+34,np===2?'فتحتين، كل جهة '+m2(w/2)+' م':'فتحة وحدة',12)}${c.N>1?tx(250,y1+49,'الخط الأحمر المتقطع: وصل الفجات، مكانه تقريبي',11):''}</svg>`}
function printTailor(o){
  $('print').innerHTML=pHead('تقرير الخياط · أمر تشغيل '+o.no,'التسليم '+fmtF(o.due))+
  `<div class="tw"><b>المندوب خصم 1 سم فقط من الارتفاع.</b><span>المسار مع الرنر والكلفة لم تُخصم، وخصمها على الخياط.</span></div>${o.note?`<p class="pc"><b>ملاحظة:</b> ${esc(o.note)}</p>`:''}`+
  rooms(o.items).map(r=>{const its=[...new Set(r.list.map(x=>x.it))];
   return its.map((it,n)=>{const X=r.list.filter(x=>x.it===it);
    return `<section class="tc nb"><h2>${r.n}. ${esc(r.name)}${its.length>1?` (${n+1})`:''}${+it.qty>1?` <b class="hq">العدد ${it.qty}</b>`:''}</h2>${(X.length>1&&dirOf(it,0)!==dirOf(it,1)?X:[X[0]]).map((x,j,a)=>`<div class="td">${a.length>1?`<p class="pc" style="text-align:center"><b>الطبقة ${j?'الثانية':'الأولى'}: ${dirN(dirOf(it,j))}</b></p>`:''}${curtSvg(it,x.c)}</div>`).join('')}
    <div class="hx"><span>من الأرض للسقف<b>${m2(+it.h+0.01)}</b></span><i>−</i><span class="rd">خصم المندوب<b>0.01</b></span><i>=</i><span class="hb">الارتفاع المكتوب<b>${m2(it.h)} م</b></span></div>
    ${X.map(x=>ln1(x.no,fT(x.c),`${esc(x.c.style)}، الكسرة ${num(x.c.F)} · ${dirN(dirOf(it,x.c.k))} · ${cutLn(x.c)}`,'<small>مقاس القص</small><u></u>','tl')).join('')}
    ${it.mount||it.note?`<p class="pc">${it.mount?'التركيب: '+esc(it.mount):''}${it.mount&&it.note?' · ':''}${it.note?'<b>ملاحظة:</b> '+esc(it.note):''}</p>`:''}</section>`}).join('')}).join('');window.print()}

const VIEWS={home:vHome,customers:vCustomers,tasks:vTasks,pipeline:vPipeline,quotes:vQuotes,orders:vOrders,purchases:vPurchases,settings:vSettings};
const HOMEOF={c:'customers',q:'quotes',o:'orders',p:'purchases'};let lastV='home';
function render(){
  const h=(location.hash||'#home').slice(1),m=/^([cqop])\/(\d+)$/.exec(h);
  if(m){const id=m[2],has={c:cust,q:quote,o:order,p:isMgr()?quote:()=>null}[m[1]](id);if(has&&(m[1]==='c'?mine(id):mine(has.cid)))sheet={t:m[1],id};else{sheet=null;history.replaceState(null,'','#'+(m[1]==='p'&&!isMgr()?'home':HOMEOF[m[1]]));return render()}}else sheet=null;
  const v=m?HOMEOF[m[1]]:VIEWS[h]&&((h!=='settings'&&h!=='purchases')||isMgr())?h:'home';if(!m)lastV=v;
  document.body.classList.toggle('sheet',!!sheet);
  $('navSet').hidden=$('navPur').hidden=!isMgr();if(!sheet||sheet.t!=='p')pd=null;
  document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+v));
  const ae=document.activeElement,keep=ae&&ae.id==='fq'?ae.selectionStart:null;
  $('view').innerHTML=sheet?'':VIEWS[v]();
  if(keep!==null&&$('fq')){const n=$('fq');n.focus();n.setSelectionRange(keep,keep)}
  const pn=pNeed();$('purN').textContent=pn.length||'';$('purN').hidden=!pn.length;pAlert(pn);document.title=(pn.length?'('+pn.length+') ':'')+'Secret ERP';
  const n=actions().length;$('bellN').textContent=n||'';$('bellN').hidden=!n;
  if(sheet)drawSheet();
}

/* ===== اللوحة الجانبية ===== */
const box=(t,h,x)=>`<section class="box"><header><h3>${t}</h3>${x||''}</header><div class="bx">${h}</div></section>`;
const kv=a=>`<dl class="kv">${a.filter(x=>x[1]).map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
function itemsHtml(items,order){return `<div class="ox"><table class="dt it"><thead><tr><th>#</th><th>الصنف</th><th>الغرفة</th><th>سعر المتر</th><th>العدد</th><th>العرض م</th><th>الارتفاع م</th>${order?'<th>التركيب</th><th>الفتح</th>':''}<th>الإجمالي</th></tr></thead><tbody>${items.map((it,i)=>{const c=calc(it),n=order?10:8;
  const more=[c.tier!=null?pill(tierName(c.tier),'info'):'',tallPill(it,c),c.both&&c.save>0?pill('عرض الطبقتين: وفّر '+money(c.saveShow),'ok'):'',order&&!it.legacy&&(it.estW!==+it.w||it.estH!==+it.h)?`<span class="muted">التقديري كان ${it.estW} × ${it.estH} م</span>`:'',qtyTxt(it,c)?`<span class="muted">القماش المطلوب: ${esc(qtyTxt(it,c))}${it.fx?' · '+dirTxt(it):''}</span>`:'',it.note?`<span class="nt">${esc(it.note)}</span>`:''].filter(Boolean).join(' ');
  return `<tr>${td('#',i+1,'num')}${td('الصنف',it.legacy?`<b>${esc(it.f1)}</b>`:`<b>${esc(fabLabel(it.f1))}${it.f2?' + '+esc(fabLabel(it.f2)):''}</b>${it.style?`<small>${esc(styleTxt(it))}</small>`:''}${it.color1||it.color2?`<small>اللون: ${esc([it.color1,it.f2&&it.color2].filter(Boolean).join(' + '))}</small>`:''}`,'tt')}${td('الغرفة',esc(it.room||'—'))}${td('سعر المتر',it.legacy?'—':c.tier!=null?money(c.perInc)+'<small>شامل الضريبة</small>':money(c.per),'num')}${td('العدد',it.qty,'num')}${td('العرض',it.legacy?'—':it.w,'num')}${td('الارتفاع',it.legacy?'—':it.h||'—','num')}${order?td('التركيب',esc(it.mount||'—'))+td('الفتح',esc(it.direction?(it.f2&&dirOf(it,1)!==dirOf(it,0)?dirTxt(it):it.direction):'—')):''}${td('الإجمالي',`<b>${money(c.total)}</b>`,'num')}</tr>${more?`<tr class="mr"><td colspan="${n}">${more}</td></tr>`:''}`}).join('')}</tbody></table></div>`}
function totHtml(items,disc){const t=totals(items,disc);return `<dl class="tot"><dt>الإجمالي</dt><dd>${money(t.sub)}</dd>${t.disc?`<dt>الخصم ${+disc}%</dt><dd>(${money(t.disc)})</dd>`:''}<dt>ضريبة القيمة المضافة ${r2(CFG.vat_rate*100)}%</dt><dd>${money(t.vat)}</dd><dt class="g">الإجمالي ر.س</dt><dd class="g">${money(t.total)}</dd></dl>`}
function drawSheet(){
  const b=$('shB');
  if(sheet.t==='p')return drawPurch(b);
  if(sheet.t==='c'){const c=cust(sheet.id);if(!c)return closeSheet();
    const fl=S.followups.filter(f=>f.cid===c.id),qs=S.quotes.filter(q=>q.cid===c.id),os=S.orders.filter(o=>o.cid===c.id),live=os.filter(o=>!['مسودة','بانتظار الموافقة','ملغي'].includes(o.status));
    const sold=live.reduce((a,o)=>a+oTot(o),0),paid=live.reduce((a,o)=>a+o.paid,0),f=openFU(c.id);
    const toDef=isMgr()?c.rep:(USERS.find(u=>u.active&&u.role==='manager')||{}).id||'';
    const keepNote=$('fuNote')?$('fuNote').value:'',keepR=$('fuRemind')?$('fuRemind').value:'';
    $('shB0').textContent='العملاء';$('shT').innerHTML=`${esc(c.name)} ${pill(c.status,SCLS[c.status])}`;
    b.innerHTML=`<div class="acts"><button class="btn gold" data-act="newQuote" data-id="${c.id}">${ic('plus')}إضافة عرض سعر</button><button class="btn" data-act="editCust" data-id="${c.id}">تعديل البيانات</button>
     ${c.status==='ملغي'?`<button class="btn" data-act="reopen" data-id="${c.id}">إعادة فتح</button>`:`<button class="btn danger" data-act="cancelCust" data-id="${c.id}">العميل كنسل</button>`}</div>
    ${c.status==='ملغي'?`<div class="note bad">ملغي: ${esc(c.reason)}</div>`:''}
    <div class="stats"><div><b class="num">${qs.length}</b><span>عروض أسعار</span></div><div><b class="num">${os.filter(o=>o.status!=='ملغي').length}</b><span>أوامر تشغيل</span></div><div><b class="num">${num(sold)}</b><span>إجمالي المبيعات</span></div><div><b class="num">${num(sold-paid)}</b><span>المتبقي عليه</span></div></div>
    <div class="two cu"><div>${box('بيانات العميل',kv([['اسم العميل',esc(c.name)],['رقم الجوال',`<a class="num" href="tel:${esc(c.phone)}">${esc(c.phone)}</a>`],['المدينة',esc(c.city)],['الحي',esc(c.district)],['الموقع',c.map?`<a href="${esc(c.map)}" target="_blank" rel="noopener">فتح الخريطة</a>`:''],['المصدر',esc(c.source)],['المندوب',esc(uname(c.rep))],['أضافه',esc(uname(c.by))],['تاريخ الإضافة',fmtF(iso(new Date(c.at)))]]))}</div>
    <div>${box('عروض الأسعار',dt(['الرقم التسلسلي','التاريخ','الإجمالي بعد الضريبة','الحالة'],qs.sort((a,z)=>z.no-a.no).map(q=>tr('q',q.id,[td('الرقم',lk(q.no,'q',q.id),'num'),td('التاريخ',fmtF(q.date),'num'),td('الإجمالي',money(qTot(q)),'num'),td('الحالة',qPill(q))])),'لا توجد عروض أسعار.'))}
     ${box('أوامر التشغيل',dt(['الرقم التسلسلي','التاريخ','الإجمالي بعد الضريبة','الحالة'],os.sort((a,z)=>z.no-a.no).map(o=>tr('o',o.id,[td('الرقم',lk(o.no,'o',o.id),'num'),td('التاريخ',fmtF(o.date),'num'),td('الإجمالي',money(oTot(o)),'num'),td('الحالة',pill(o.status,OCLS[o.status]))])),'لا توجد أوامر تشغيل.'))}</div></div>
    ${box('المتابعات'+(fl.length?` <span class="cn">${fl.length}</span>`:''),`${c.status==='ملغي'?'':`<form id="fFu" class="fuf"><label class="fn">متابعة جديدة<textarea id="fuNote" rows="2" placeholder="إيش صار مع العميل؟">${esc(keepNote)}</textarea></label>
     <label>إشارة إلى<select id="fuTo"><option value="">بدون</option>${USERS.filter(u=>u.active&&u.id!==ME.id).map(u=>`<option value="${u.id}" ${u.id===toDef?'selected':''}>${esc(u.name)}</option>`).join('')}</select></label>
     <label>تذكير<input id="fuRemind" type="datetime-local" value="${esc(keepR)}"></label>
     <button class="btn gold">حفظ المتابعة</button>
     <span class="chips"><span class="muted">تذكير سريع:</span>${[[1,'بكرة'],[3,'بعد 3 أيام'],[7,'بعد أسبوع']].map(([d,l])=>`<button type="button" class="chip" data-act="rq" data-d="${d}">${l}</button>`).join('')}</span><div class="err" id="fuErr"></div></form>`}
    ${fl.length?`<ol class="log">${fl.slice().reverse().map(x=>`<li><time>${fmtDT(x.at)}</time><div><b>${esc(uname(x.by))}</b>${x.to?`<small>إلى ${esc(uname(x.to))}</small>`:''}</div><p>${esc(x.note)}</p>${x.open&&x.remind?pill('تذكير '+fmtDT(x.remind),due(x)?'bad':'warn'):'<i></i>'}</li>`).join('')}</ol>`:'<p class="muted nofu">لا توجد متابعات بعد.</p>'}`)}`;
  }else if(sheet.t==='q'){const q=quote(sheet.id);if(!q)return closeSheet();const c=cust(q.cid),o=S.orders.find(x=>x.qid===q.id&&x.status!=='ملغي'),nk=needsOk(q),t=totals(q.items,q.disc);
    $('shB0').textContent='عروض الأسعار';$('shT').innerHTML=`عرض سعر <span class="num">${q.no}</span> ${pill(qExpired(q)?'منتهي الصلاحية':q.status,qExpired(q)?'mut':QCLS[q.status])}`;
    let a='';
    if(q.status==='مسودة')a=`<button class="btn" data-act="editQuote" data-id="${q.id}">تعديل</button>${nk&&isMgr()?`<button class="btn gold" data-act="okDisc" data-id="${q.id}">الموافقة على الخصم</button>`:''}<button class="btn gold" data-act="qSet" data-s="مرسل للعميل" data-id="${q.id}" ${nk?'disabled':''}>تم إرساله للعميل</button>`;
    else if(q.status==='مرسل للعميل')a=`<button class="btn gold" data-act="qSet" data-s="معتمد" data-id="${q.id}" ${!isMgr()&&!(STK[q.id]&&STK[q.id].status==='ok')&&pLines(q).length?'disabled title="بانتظار تأكيد توفر القماش"':''}>العميل وافق</button><button class="btn" data-act="qSet" data-s="مرفوض" data-id="${q.id}">العميل رفض</button><button class="btn" data-act="qSet" data-s="مسودة" data-id="${q.id}">إرجاع للتعديل</button>`;
    else if(q.status==='معتمد')a=o?`<button class="btn" data-act="open" data-t="o" data-id="${o.id}">أمر التشغيل ${o.no}</button>`:isMgr()?'<span class="muted">أمر التشغيل ينشئه المندوب لأنه صاحب المقاسات.</span>':`<button class="btn gold" data-act="toOrder" data-id="${q.id}">${ic('box')}إنشاء أمر التشغيل</button>`;
    b.innerHTML=`<div class="acts">${a}<button class="btn" data-act="print" data-id="${q.id}">${ic('print')}طباعة</button>${isMgr()&&pLines(q).length?`<button class="btn" data-act="open" data-t="p" data-id="${q.id}">${ic('cart')}المشتريات</button>`:''}</div>
    ${stkHtml(q)}${box('بيانات العرض',kv([['اسم العميل',lk(esc(c.name),'c',c.id)],['رقم الجوال',`<span class="num">${esc(c.phone)}</span>`],['تاريخ عرض السعر',fmtF(q.date)],['الصلاحية',q.valid+' يوم'],['المصدر',esc(c.source)],['تم الإنشاء بواسطة',esc(uname(q.by))],['الدفعة المقدمة '+(+CFG.deposit_pct)+'%',money(t.total*CFG.deposit_pct/100)],['أمر التشغيل',o?lk(o.no,'o',o.id):''],['الملاحظات',esc(q.notes)]]))}
    ${nk&&q.status==='مسودة'?`<div class="note warn">الخصم ${q.disc}% أعلى من صلاحية المندوب (${+CFG.rep_discount_limit}%). لا يُرسل قبل موافقة المدير.</div>`:''}
    ${box('الأصناف',itemsHtml(q.items)+totHtml(q.items,q.disc))}`;
  }else{const o=order(sheet.id);if(!o)return closeSheet();const c=cust(o.cid),q=quote(o.qid),i=OFLOW.indexOf(o.status),tot=oTot(o),qt=q?qTot(q):tot,df=r2(tot-qt),own=o.by===ME.id;
    $('shB0').textContent='أوامر التشغيل';$('shT').innerHTML=`أمر تشغيل <span class="num">${o.no}</span> ${pill(o.status,OCLS[o.status])}`;
    let a='';
    if(o.status==='مسودة'&&own)a=`<button class="btn gold" data-act="editOrder" data-id="${o.id}">${ic('box')}المقاسات الفعلية والتفاصيل</button>`;
    else if(o.status==='بانتظار الموافقة'&&isMgr())a=own?'<span class="muted">يحتاج موافقة مدير آخر.</span>':`<button class="btn gold" data-act="oApprove" data-id="${o.id}">${ic('check')}موافقة</button><button class="btn" data-act="oReturn" data-id="${o.id}">${ic('back')}إرجاع للمندوب</button>`;
    else if(i>=2&&i<5&&isMgr())a=`<button class="btn gold" data-act="oMove" data-s="${OFLOW[i+1]}" data-id="${o.id}">نقل إلى: ${OFLOW[i+1]}</button>${i>2?`<button class="btn" data-act="oMove" data-s="${OFLOW[i-1]}" data-id="${o.id}">رجوع خطوة</button>`:''}`;
    b.innerHTML=`${o.status==='ملغي'?'':`<div class="steps">${OFLOW.map((s,k)=>`<span class="${k<i?'d':k===i?'n':''}">${s}</span>`).join('')}</div>`}
    <div class="acts">${a}${isMgr()&&i>=1&&q?`<button class="btn" data-act="open" data-t="p" data-id="${q.id}">${ic('cart')}المشتريات</button>`:''}${isMgr()&&i>=2?`<button class="btn" data-act="pTail" data-id="${o.id}">${ic('print')}تقرير الخياط</button>`:''}${isMgr()&&o.status!=='ملغي'&&o.status!=='تم التركيب'?`<button class="btn danger" data-act="oCancel" data-id="${o.id}">إلغاء الأمر</button>`:''}</div>
    ${box('بيانات الأمر',kv([['اسم العميل',lk(esc(c.name),'c',c.id)],['رقم الجوال',`<a class="num" href="tel:${esc(c.phone)}">${esc(c.phone)}</a>`],['الموقع',c.map?`<a href="${esc(c.map)}" target="_blank" rel="noopener">فتح الخريطة</a>`:esc([c.district,c.city].filter(Boolean).join('، '))],['تاريخ الأمر',fmtF(o.date)],['تاريخ التسليم',fmtF(o.due)],['تم الإنشاء بواسطة',esc(uname(o.by))],['عرض السعر',q?lk(q.no,'q',q.id):''],['الملاحظات',esc(o.note)]]))}
    ${o.ret&&o.status==='مسودة'?`<div class="note bad">ملاحظة المدير: ${esc(o.ret)}</div>`:''}
    ${df?`<div class="note ${df>0?'warn':'ok'}">عرض السعر ${money(qt)} · بعد المقاسات الفعلية ${money(tot)} · الفرق ${df>0?'+':''}${money(df)}</div>`:''}
    ${box('الأصناف',itemsHtml(o.items,true)+totHtml(o.items,o.disc))}
    ${i>=2?`<div class="pay"><label>المدفوع من العميل ر.س<input id="oPaid" type="number" min="0" step="0.01" value="${o.paid}" data-f="paid" ${isMgr()?'':'disabled'}></label><div><span>المتبقي</span><b class="num">${money(tot-o.paid)}</b></div></div>`:''}`;
  }
}
function openSheet(t,id){id=String(id);const h='#'+t+'/'+id;if(location.hash!==h)location.hash=h;else render();
  if(t==='c'&&S.followups.some(f=>f.cid===id&&!f.seen&&(f.to===ME.id||f.cc===ME.id))){S.followups.forEach(f=>{if(f.cid===id&&(f.to===ME.id||f.cc===ME.id))f.seen=true});sb.rpc('mark_seen',{cid:+id}).then(()=>render())}}
function closeSheet(){if(!sheet)return;sheet=null;location.hash='#'+lastV}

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
const newItem=()=>{const it={room:'',style:(STYLES.find(s=>s.active)||{}).name||'',f1:'',f2:'',base1:0,base2:0,roll1:0,roll2:0,tall:0,bundle:0,w:'',h:'',qty:1,note:'',color1:'',color2:'',panels:2,panels2:2};const am=STYLES.find(s=>s.active&&s.full<3&&s.name!==it.style);it.style2=am?am.name:it.style;it.offer=null;it.fx=fxNow(it);return it};
function itemSum(it,i){const c=calc(it);return `${typeof it.offer==='number'&&it.f1&&c.tier!=null&&c.tier<it.offer?`<span class="warnt">السعر الآن على ${esc(tierName(c.tier))}، لين تضيف ${fab(it.f1)&&fab(it.f1).kind==='sheer'?'الطبقة الثانية':'شيفون'} من ${esc(tierName(it.offer))}.</span>`:''}${c.per?`${c.tier!=null?pill(tierName(c.tier),'info'):''}<span><span class="num">${money(it.fx&&it.fx.inc1!=null?c.perInc:c.per)}</span> للمتر${it.fx&&it.fx.inc1!=null?' شامل':''} × <span class="num">${+it.w||0}</span> م × <span class="num">${+it.qty||0}</span></span>`:`<span class="muted">${it.f1&&it.fx&&it.fx.inc1===0?'القماش غير مسعّر أو تسعيره خاص. راجع المدير.':it.offer==null?'اختر العرض أول':'اختر القماش واكتب المقاس'}</span>`}
  ${tallPill(it,c)}${c.both&&c.save>0?pill('عرض الطبقتين: وفّر '+money(c.saveShow),'ok'):''}<b class="num">${money(c.total)}${c.total?' <small class="muted">قبل الضريبة</small>':''}</b>${qtyTxt(it,c)?`<span class="muted" style="flex-basis:100%">القماش: ${esc(qtyTxt(it,c))}</span>`:''}${fitTxt(it,c)}`}
/* العرض: الفئة يختارها الموظف أول، وتتحدد الأقمشة عليها. «مكس» يفتح كل الأقمشة والسعر على أعلى فئة.
   لو الفئة ما فيها نوع معيّن (المميزة بلا بلاك أوت) يؤخذ من الفئة اللي تحتها. */
const priced=f=>f.tier!=null&&f.tier<tiers().length;
const offerTier=(T,kind)=>{for(let t=+T;t>=0;t--)if(FABRICS.some(f=>f.active&&f.kind===kind&&f.tier===t))return t;return+T};
const inOffer=(f,o)=>priced(f)&&(o==='mix'||f.tier===offerTier(o,f.kind));
function offerOf(it){const a=[fab(it.f1),fab(it.f2)].filter(Boolean);if(!a.length)return null;if(a.some(f=>!priced(f)))return'mix';const t=Math.max(...a.map(f=>f.tier));return a.every(f=>inOffer(f,t))&&(a.length<2||a[0].kind!==a[1].kind)?t:'mix'}
const enDig=v=>String(v||'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).trim();
/* أقمشة الخانة: حسب العرض، والطبقة الثانية من النوع الثاني عشان ينطبق سعر الطبقتين */
function fabFind(it,k,q){const other=fab(it[k==='f1'?'f2':'f1']),Q=enDig(q).toUpperCase(),dg=c=>c.replace(/^[A-Z]+-/,''),
    rank=f=>!Q?0:f.code===Q||dg(f.code)===Q?0:dg(f.code).startsWith(Q)||f.code.startsWith(Q)?1:f.code.includes(Q)||(f.name||'').includes(Q)?2:9;
  const pool=FABRICS.filter(f=>f.active&&inOffer(f,it.offer)&&!(other&&(f.code===other.code||(it.offer!=='mix'&&f.kind===other.kind))));
  return pool.map(f=>[rank(f),f]).filter(x=>x[0]<9).sort((a,b)=>a[0]-b[0]||a[1].tier-b[1].tier||a[1].code.localeCompare(b[1].code)).map(x=>x[1])}
let fbS={i:-1,k:'',sel:0,list:[]};
function fbDraw(){const{i,k,list,sel}=fbS,p=$('it'+i+k+'p'),it=draft&&draft.items[i],e=$('it'+i+k);if(!p||!it)return;const Q=enDig(e.value).toUpperCase(),h=+it.h||0;e.setAttribute('aria-expanded','true');
  let why='';if(!list.length){const f=FABRICS.find(x=>Q&&(x.code===Q||x.code.replace(/^[A-Z]+-/,'')===Q)),o=fab(it[k==='f1'?'f2':'f1']);
    why=!f?'ما فيه قماش بهذا الرقم.':!f.active||!priced(f)?f.code+' موقوف أو غير مسعّر. راجع المدير.':!inOffer(f,it.offer)?f.code+' من فئة '+tierName(f.tier)+'. غيّر العرض أو اختر مكس.':o?f.code+' نفس نوع الطبقة الأخرى. اختر مكس لو العميل يبغاه.':''}
  p.innerHTML=list.length?list.map((f,n)=>`<button type="button" tabindex="-1" role="option" aria-selected="${n===sel}" class="opt ${n===sel?'on':''}" data-fbpick="${esc(f.code)}"><b class="num">${esc(f.code)}</b><span>${esc(f.name||(f.kind==='sheer'?'شيفون':'أساسي'))}</span>${it.offer==='mix'?`<small>${esc(tierName(f.tier))}</small>`:''}<small class="${h&&h>maxH(f)+1e-9?'hi':''}">${h&&h>maxH(f)+1e-9?'زيادة ارتفاع، حده '+maxH(f):'حتى '+maxH(f)+' م'}</small></button>`).join(''):`<p class="muted">${esc(why)}</p>`;
  const on=p.querySelector('.on');if(on)on.scrollIntoView({block:'nearest'})}
function fbOpen(e,all){const i=+e.dataset.i,k=e.dataset.fb;fbClose();fbS={i,k,sel:0,list:fabFind(draft.items[i],k,all?'':e.value)};fbDraw()}
function fbClose(){document.querySelectorAll('#qItems .fbp').forEach(p=>p.innerHTML='');document.querySelectorAll('#qItems [data-fb]').forEach(e=>e.setAttribute('aria-expanded','false'))}
const fbVal=c=>{const f=fab(c);return c?c+(f&&f.name?' · '+f.name:''):''};
function fbSet(i,k,code){const it=draft.items[i],ch=it[k]!==code;it[k]=code;if(ch&&code)it[k==='f1'?'color1':'color2']='';reprice(it);fbClose();const e=$('it'+i+k);e.value=fbVal(code);e.classList.remove('bad');if(ch){const c=$('it'+i+(k==='f1'?'color1':'color2'));if(c&&code)c.value=''}drawQTot()}
/* الخروج من الخانة: الرقم المطابق أو الخيار الوحيد يُعتمد، وغيره يرجع للمختار قبل */
function fbLeave(e){const i=+e.dataset.i,k=e.dataset.fb,it=draft&&draft.items[i];if(!it)return;const v=e.value.trim();if(!v){if(it[k])fbSet(i,k,'');else fbClose();return}if(v===fbVal(it[k]))return fbClose();
  const Q=enDig(v).toUpperCase(),L=fabFind(it,k,v),x=L.filter(f=>f.code===Q||f.code.replace(/^[A-Z]+-/,'')===Q),f=x.length===1?x[0]:L.length===1?L[0]:null;
  if(f)fbSet(i,k,f.code);else{fbClose();e.value=fbVal(it[k]);toast('ما انحفظ «'+v+'». اختر القماش من القائمة.',true)}}
function setOffer(i,v){const it=draft.items[i];it.offer=v==='mix'?'mix':+v;for(const k of['f1','f2']){const f=fab(it[k]);if(f&&!inOffer(f,it.offer)){it[k]='';it[k==='f1'?'color1':'color2']=''}}
  const a=fab(it.f1),b=fab(it.f2);if(it.offer!=='mix'&&a&&b&&a.kind===b.kind){it.f2='';it.color2=''}reprice(it);drawItems()}
$('qItems').addEventListener('focusin',e=>{const t=e.target;if(t.dataset.fb){t.select();fbOpen(t,true)}});
$('qItems').addEventListener('focusout',e=>{if(e.target.dataset.fb)fbLeave(e.target)});
$('qItems').addEventListener('input',e=>{if(e.target.dataset.fb)fbOpen(e.target)});
$('qItems').addEventListener('mousedown',e=>{if(e.target.closest('.fbp'))e.preventDefault()});
$('qItems').addEventListener('click',e=>{const b=e.target.closest('[data-fbpick]');if(b){const{i,k}=fbS;fbSet(i,k,b.dataset.fbpick);$('it'+i+(k==='f1'?'color1':'color2')).focus()}});
$('qItems').addEventListener('keydown',e=>{const t=e.target;if(!t.dataset.fb)return;const open=!!$(t.id+'p').innerHTML,n=fbS.list.length;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!open)return fbOpen(t);if(n){fbS.sel=(fbS.sel+(e.key==='ArrowDown'?1:n-1))%n;fbDraw()}}
  else if(e.key==='Enter'){e.preventDefault();if(open&&n){const{i,k}=fbS;fbSet(i,k,fbS.list[fbS.sel].code);$('it'+i+(k==='f1'?'color1':'color2')).focus()}}
  else if(e.key==='Escape'&&open){e.preventDefault();e.stopPropagation();t.value=fbVal(draft.items[+t.dataset.i][t.dataset.fb]);fbClose()}});
function layRow(it,i,n){const k='f'+n,off=it.offer==null,ck='color'+n,sk=n===1?'style':'style2',pk=n===1?'panels':'panels2',dis=off?'disabled':'';
  return `<div class="ly"><b class="ln">${n===1?'الطبقة الأولى':'الطبقة الثانية<small>اختياري</small>'}</b>
   <label class="fx">الصنف<span class="fbw"><input id="it${i}${k}" data-i="${i}" data-fb="${k}" role="combobox" aria-expanded="false" aria-controls="it${i}${k}p" autocomplete="off" ${dis} placeholder="${off?'اختر العرض أول':'اكتب رقم القماش'}" value="${esc(fbVal(it[k]))}"><span class="fbp" id="it${i}${k}p" role="listbox"></span></span></label>
   <label>اللون<input id="it${i}${ck}" data-i="${i}" data-k="${ck}" value="${esc(it[ck])}" placeholder="رقم اللون" autocomplete="off" ${dis}></label>
   <label>التفصيل<select id="it${i}${sk}" data-i="${i}" data-k="${sk}" ${dis}>${STYLES.filter(s=>s.active||s.name===it[sk]).map(s=>`<option ${s.name===it[sk]?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>
   <label>الفتح<select id="it${i}${pk}" data-i="${i}" data-k="${pk}" ${dis}>${opts([['2','اتجاهين'],['1','اتجاه واحد']],String(dirOf(it,n-1)))}</select></label></div>`}
function drawItems(){
  $('qItems').innerHTML=draft.items.map((it,i)=>{if(it.offer===undefined)it.offer=offerOf(it);return `<article class="ed"><header><b>ستارة ${i+1}</b><button type="button" class="lnk" data-act="delItem" data-i="${i}">حذف</button></header>
   <div class="ofr" role="group" aria-label="العرض">${tiers().map((t,n)=>`<button type="button" class="of ${it.offer===n?'on':''}" aria-pressed="${it.offer===n}" data-act="offer" data-i="${i}" data-v="${n}"><b>${esc(t.name)}</b><small>طبقتين ${num(t.two)} للمتر</small></button>`).join('')}<button type="button" class="of ${it.offer==='mix'?'on':''}" aria-pressed="${it.offer==='mix'}" data-act="offer" data-i="${i}" data-v="mix"><b>مكس</b><small>من كل الفئات</small></button></div>
   <div class="ly sz"><b class="ln">المقاس</b><label class="fx">الغرفة<input id="it${i}room" data-i="${i}" data-k="room" value="${esc(it.room)}" placeholder="المجلس" autocomplete="off"></label>
   <label>العرض م<input id="it${i}w" type="number" min="0" step="0.01" inputmode="decimal" data-i="${i}" data-k="w" value="${it.w}"></label>
   <label>الارتفاع م<input id="it${i}h" type="number" min="0" step="0.01" inputmode="decimal" data-i="${i}" data-k="h" value="${it.h}"></label>
   <label>العدد<input id="it${i}qty" type="number" min="1" step="1" inputmode="numeric" data-i="${i}" data-k="qty" value="${it.qty}"></label></div>
   ${layRow(it,i,1)}${layRow(it,i,2)}
   <div class="ly nt1"><b class="ln">ملاحظة</b><label><input id="it${i}note" data-i="${i}" data-k="note" value="${esc(it.note)}" aria-label="ملاحظة الستارة" autocomplete="off"></label></div>
   <footer class="sum" id="sum${i}">${itemSum(it,i)}</footer></article>`}).join('');drawQTot()}
function drawQTot(){draft.items.forEach((it,i)=>{const s=$('sum'+i);if(s)s.innerHTML=itemSum(it,i)});$('qTot').innerHTML=totHtml(draft.items,draft.disc);
  $('qWarn').innerHTML=!isMgr()&&(+draft.disc||0)>+CFG.rep_discount_limit?`<div class="note warn">خصم أعلى من ${+CFG.rep_discount_limit}% يحتاج موافقة المدير قبل الإرسال.</div>`:''}
function openQuote(){$('quoteT').textContent=draft.id?'تعديل عرض سعر '+draft.no:'عرض سعر جديد';$('qErr').textContent='';$('qDisc').value=draft.disc;$('qNotes').value=draft.notes;drawQCust();drawItems();if(!$('dQuote').open)$('dQuote').showModal()}
function startQuote(cid){if(!STYLES.some(s=>s.active)||!FABRICS.some(f=>f.active&&f.tier!=null&&f.tier<tiers().length))return toast(isMgr()?'أضف طرق التفصيل والأقمشة وسعر شرائها من الإعدادات أولاً.':'لا توجد أقمشة مسعّرة بعد. اطلب من المدير إضافتها.',true);
  draft={cid:cid||'',disc:0,notes:'',items:[newItem()]};openQuote()}

/* أمر التشغيل: المقاسات الفعلية */
function oSum(it,i){const c=calc(it),ch=it.estW!==+it.w||it.estH!==+it.h;return `<span class="muted">التقديري: العرض ${it.estW} × الارتفاع ${it.estH} م</span>${ch?pill('تغيّر المقاس','warn'):''}${tallPill(it,c)}<b class="num">${money(c.total)}</b>${qtyTxt(it,c)?`<span class="muted" style="flex-basis:100%">القماش: ${esc(qtyTxt(it,c))}</span>`:''}`}
function drawOrder(){const o=odraft,q=quote(o.qid);$('orderT').textContent='أمر تشغيل '+o.no+' · '+cust(o.cid).name;
  $('oItems').innerHTML=o.items.map((it,i)=>`<article class="ed"><header><b>${i+1}. ${esc(it.room||'ستارة')}</b><span class="muted">${esc(fabLabel(it.f1))}${it.f2?' + '+esc(fabLabel(it.f2)):''} · ${esc(styleTxt(it))} · العدد ${it.qty}</span></header><div class="eg">
   <label>العرض الفعلي م<input id="oi${i}w" type="number" min="0" step="0.01" inputmode="decimal" data-i="${i}" data-k="w" value="${it.w}"></label>
   <label>الارتفاع من الأرض للسقف ناقص 1 سم، م<input id="oi${i}h" type="number" min="0" step="0.01" inputmode="decimal" data-i="${i}" data-k="h" value="${it.h}"></label>
   <label>التركيب<select id="oi${i}mount" data-i="${i}" data-k="mount">${opts([['','—'],['سقف','سقف'],['جدار','جدار']],it.mount)}</select></label>
   <label>${it.f2?'فتح الطبقة الأولى':'الفتح'}<select id="oi${i}direction" data-i="${i}" data-k="direction">${opts([['','—'],['اتجاه واحد','اتجاه واحد'],['اتجاهين','اتجاهين']],it.direction)}</select></label>${it.f2?`
   <label>فتح الطبقة الثانية<select id="oi${i}panels2" data-i="${i}" data-k="panels2">${opts([['2','اتجاهين'],['1','اتجاه واحد']],String(dirOf(it,1)))}</select></label>`:''}
   <label class="w">تفاصيل وملاحظات للمصنع والفني<input id="oi${i}note" data-i="${i}" data-k="note" value="${esc(it.note)}" autocomplete="off"></label></div>
   <footer class="sum" id="osum${i}">${oSum(it,i)}</footer></article>`).join('');
  $('oNote').value=o.note;$('oDue').value=o.due;drawOTot()}
function drawOTot(){const o=odraft,q=quote(o.qid),t=oTot(o),qt=q?qTot(q):t,df=r2(t-qt);o.items.forEach((it,i)=>{const s=$('osum'+i);if(s)s.innerHTML=oSum(it,i)});
  $('oTot').innerHTML=totHtml(o.items,o.disc)+(df?`<div class="note ${df>0?'warn':'ok'}">عرض السعر ${money(qt)} · الفرق ${df>0?'+':''}${money(df)}</div>`:'')}
async function saveOrder(send){const o=odraft,E=$('oErr');const bad=o.items.findIndex(it=>!(+it.w>0&&+it.h>0));
  if(bad>=0)return E.textContent='الستارة '+(bad+1)+': اكتب العرض والارتفاع الفعليين.';
  if(await run(async()=>{for(const it of o.items)ok(await T('order_items').update({width:+it.w,height:+it.h,mount:it.mount,direction:it.direction,note:it.note,panels:dirOf(it,0),panels2:it.f2?dirOf(it,1):null}).eq('id',it.id));
    ok(await T('orders').update({note:$('oNote').value.trim(),due:$('oDue').value||o.due}).eq('id',o.id));
    if(send)ok(await T('orders').update({status:'بانتظار الموافقة'}).eq('id',o.id))},E)){$('dOrder').close();odraft=null;openSheet('o',o.id);toast(send?'تم الإرسال للمدير.':'تم الحفظ.')}}

/* شعار الجهة في عرض السعر: مربع أبيض وأسود */
const LOGO='<svg viewBox="52 52 1134 618" class="lgo" role="img" aria-label="EKMAL"><path fill="#000" fill-rule="evenodd" d="M130 232L130 62L298 160L298 418L262 418L262 182L166 126L166 204ZM62 660L62 334L226 214L226 660L190 660L190 284L98 352L98 660ZM126 660L126 372L162 346L162 660ZM262 440L382 440L382 482L308 482L308 528L372 528L372 570L308 570L308 618L382 618L382 660L262 660ZM406 440L452 440L452 532L510 440L564 440L494 545L566 660L511 660L464 583L452 601L452 660L406 660ZM590 660L590 440L636 440L690 550L744 440L790 440L790 660L744 660L744 536L704 618L676 618L636 536L636 660ZM806 660L888 440L934 440L1016 660L966 660L951 618L871 618L856 660ZM1038 440L1084 440L1084 618L1176 618L1176 660L1038 660ZM886 576L936 576L911 504Z"/></svg>';
/* التحقق من رقم الآيبان (mod 97): يمنع حفظ رقم فيه خطأ كتابة */
const ibanClean=v=>String(v||'').replace(/[\s-]/g,'').toUpperCase();
function ibanOk(v){if(!/^SA\d{22}$/.test(v))return false;const r=(v.slice(4)+v.slice(0,4)).replace(/[A-Z]/g,c=>c.charCodeAt(0)-55);let m=0;for(const c of r)m=(m*10+ +c)%97;return m===1}
function printQuote(q){const c=cust(q.cid),t=totals(q.items,q.disc),terms=(CFG.terms||'').split('\n').map(s=>s.trim()).filter(Boolean),nm=CFG.issuer_name||CFG.company_name,ib=ibanClean(CFG.issuer_iban),dt=x=>x.split('-').reverse().join('/');
  const e=new Date(q.date+'T12:00');e.setDate(e.getDate()+ +q.valid);
  const ids=[CFG.issuer_cr&&'السجل التجاري '+esc(CFG.issuer_cr),CFG.issuer_vat&&'الرقم الضريبي '+esc(CFG.issuer_vat)].filter(Boolean).join(' · ');
  $('print').innerHTML=`<div class="qdoc"><div class="qh"><div class="qn">${LOGO}<b>${esc(nm)}</b></div><div class="qm"><span>رقم <strong>${q.no}</strong></span><span>التاريخ ${dt(q.date)}</span><span>صالح حتى ${dt(iso(e))}</span></div><h1>عرض سعر</h1></div>
  <div class="qc"><div><i>العميل</i><b>${esc(c.name)}</b></div><div><i>الجوال</i><b dir="ltr">${esc(c.phone)}</b></div>${c.district?`<div><i>الحي</i><b>${esc(c.district)}</b></div>`:''}</div>
  <table class="qt"><thead><tr><th>#</th><th>الغرفة</th><th>الوصف</th><th>العرض × الارتفاع م</th><th>العدد</th><th>سعر المتر</th><th>الإجمالي</th></tr></thead><tbody>
  ${q.items.map((it,i)=>{const k=calc(it);return `<tr><td>${i+1}</td><td>${esc(it.room||'—')}</td><td><b>${esc(k.tier!=null?tierName(k.tier):[it.f1,it.f2].filter(Boolean).map(fabLabel).join(' + '))}</b>${[[it.f1,it.style,it.color1],[it.f2,it.style2||it.style,it.color2]].filter(x=>x[0]).map(([f,st,cl])=>`<br>${st?esc(st)+' · ':''}<bdi dir="ltr">${esc(f)}</bdi>${cl?' · لون '+esc(cl):''}`).join('')}${k.tall&&k.up>0?`<br><small>السعر يشمل زيادة ارتفاع ${+it.h} م</small>`:''}</td><td>${it.legacy?'—':it.w+' × '+it.h}</td><td>${it.qty}</td><td>${money(k.per)}</td><td><b>${money(k.total)}</b></td></tr>`}).join('')}</tbody></table>
  <div class="qb"><div class="qp"><p>السعر شامل المسار والتركيب.</p><p>الدفعة المقدمة ${+CFG.deposit_pct}%: <b>${money(t.total*CFG.deposit_pct/100)} ر.س</b></p>${q.notes?`<p>${esc(q.notes)}</p>`:''}</div>${totHtml(q.items,q.disc).replace('<dt>الإجمالي</dt>','<dt>الإجمالي قبل الضريبة</dt>')}</div>
  <div class="qf">${terms.length?`<div class="qr"><h3>الشروط والأحكام</h3><ol>${terms.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div>`:''}${ib||ids?`<div class="qi">${ib?`<span>التحويل البنكي باسم</span>`:''}<b>${esc(nm)}</b>${ib?`<strong dir="ltr">${ib}</strong>`:''}${ids?`<span>${ids}</span>`:''}</div>`:''}</div></div>`;
  /* الخط يُحمّل قبل الطباعة، وإلا تطلع بخط بديل */
  const go=()=>window.print();document.fonts&&document.fonts.load?Promise.race([Promise.all([400,700].map(w=>document.fonts.load(w+' 14px Almarai','عرض 1'))),new Promise(r=>setTimeout(r,2500))]).then(go,go):go()}

/* ===== الأحداث ===== */
const closePops=()=>{$('gsRes').innerHTML='';$('bellPop').innerHTML=''};
document.addEventListener('click',async e=>{
  const cl=e.target.closest('[data-close]');if(cl){const d=cl.closest('dialog');d.close();if(d.id==='dAsk'&&askRes){askRes(null);askRes=null}return}
  const b=e.target.closest('[data-act]');if(!b){if(!e.target.closest('.gs,.bellw'))closePops();return}
  if(b.disabled)return;const a=b.dataset.act,id=b.dataset.id;
  if(a==='open'){closePops();for(const d of document.querySelectorAll('dialog[open]'))d.close();if($('gs'))$('gs').value='';openSheet(b.dataset.t,id)}
  else if(a==='shClose')closeSheet();
  else if(a==='bell'){const l=actions();$('gsRes').innerHTML='';$('bellPop').innerHTML=$('bellPop').innerHTML?'':`<h4>يحتاج إجراء منك</h4>${l.map(actRow).join('')||empty('كل شيء تمام.')}`}
  else if(a==='lclr'){LS[b.dataset.k]=newL();render()}
  else if(a==='lp'){LS[b.dataset.k].p+=+b.dataset.d;render();scrollTo(0,0)}
  else if(a==='menu'){const m=document.body.classList.toggle('mini');try{localStorage.setItem('mini',m?'1':'')}catch(x){}}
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
  else if(a==='addItem'){draft.items.push(newItem());drawItems();const n=draft.items.length-1,x=$('qItems').querySelector(`[data-act=offer][data-i="${n}"]`);x.focus();x.closest('.ed').scrollIntoView({block:'nearest'})}
  else if(a==='offer'){const i=+b.dataset.i;setOffer(i,b.dataset.v);const it=draft.items[i],x=$('it'+i+(!it.room?'room':!it.f1?'f1':'f2'));if(x)x.focus()}
  else if(a==='delItem'){draft.items.splice(+b.dataset.i,1);if(!draft.items.length)draft.items.push(newItem());drawItems()}
  else if(a==='okDisc')run(async()=>ok(await T('quotes').update({disc_approved:true}).eq('id',id)));
  else if(a==='qSet')run(async()=>ok(await T('quotes').update({status:b.dataset.s}).eq('id',id)));
  else if(a==='print')printQuote(quote(id));
  else if(a==='pSupp')printSupplier(quote(id),b.dataset.s);
  else if(a==='pAlX'){pNeed().forEach(q=>pSeen.add(q.id));$('pAlert').hidden=true}
  else if(a==='pAlGo'){pNeed().forEach(q=>pSeen.add(q.id));$('pAlert').hidden=true;location.hash='#purchases'}
  else if(a==='pInt')printInternal(quote(id));
  else if(a==='pTail')printTailor(order(id));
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
  else if(t.id==='fq'){const l=LS[t.dataset.k];l.q=t.value;l.p=1;render()}
  else if(t.id==='qCustQ'){const q=t.value.trim();$('qCustRes').innerHTML=q?pickHtml(findCust(q),q,true):''}
  else if(t.id==='cPhone')dupCheck();
  else if(t.id==='qDisc'){draft.disc=t.value;drawQTot()}
  else if(t.id==='pNote')pd.note=t.value;
  else if(t.dataset.pl!=null&&pd){const q=quote(pd.qid),L=pLines(q),l=L[+t.dataset.pl],k=t.dataset.k,v=pd.lines[l.key]||(pd.lines[l.key]={});v[k]=k==='whole'?!!t.value:t.value;if(k==='av')pd.touched[l.key]=1;$('pc'+t.dataset.pl).innerHTML=pCalc(q,l);$('pTot').innerHTML=pTotHtml(q);if(k==='sup')$('pRep').innerHTML=pRepHtml(q)}
  else if(t.closest('#qItems')&&t.dataset.k){const it=draft.items[+t.dataset.i],k=t.dataset.k;it[k]=t.value;if(k==='style'||k==='style2'||k==='f1'||k==='f2')reprice(it);drawQTot()}
  else if(t.closest('#oItems')&&t.dataset.k){const it=odraft.items[+t.dataset.i],k=t.dataset.k;it[k]=t.value;if(k==='direction'&&t.value)it.panels=t.value==='اتجاه واحد'?1:2;drawOTot()}});
$('view').addEventListener('change',e=>{const t=e.target,f=t.dataset.f,id=t.dataset.id;if(t.dataset.lf){const l=LS[t.dataset.k];l[t.dataset.lf]=t.value;l.p=1;return render()}if(!f)return;
  if(f==='role')run(async()=>ok(await T('profiles').update({role:t.value}).eq('id',id)));
  else if(f==='full')run(async()=>ok(await T('styles').update({fullness:Math.min(6,Math.max(1,+t.value||3))}).eq('id',id)));
  else if(f==='roll')run(async()=>ok(await T('fabrics').update({roll_width:Math.max(0,+t.value||0)}).eq('id',id)));
  else if(f==='kind'){const fb=FABRICS.find(k=>k.id===id);run(async()=>ok(await T('fabrics').update(Object.assign({kind:t.value},fb.lock?{}:{tier:tierOf(t.value,COSTS[id])})).eq('id',id)))}
  else if(f==='tier'){const fb=FABRICS.find(k=>k.id===id);run(async()=>ok(await T('fabrics').update(t.value===''?{tier_lock:false,tier:tierOf(fb.kind,COSTS[id])}:{tier_lock:true,tier:+t.value}).eq('id',id)))}
  else if(f==='sup'){const c=COSTS[id]||0;run(async()=>ok(await T('fabric_costs').upsert({fabric_id:+id,cost:c,supplier:t.value.trim()})))}
  else if(f==='cost'){const fb=FABRICS.find(k=>k.id===id),c=Math.max(0,r2(t.value));run(async()=>{ok(await T('fabric_costs').upsert({fabric_id:+id,cost:c}));if(!fb.lock)ok(await T('fabrics').update({tier:tierOf(fb.kind,c)}).eq('id',id))})}});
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
      if(it.offer==null)return E.textContent=n+'اختر العرض.';if(!it.f1)return E.textContent=n+'اختر قماش الطبقة الأولى.';if(!(+it.w>0&&+it.h>0))return E.textContent=n+'اكتب العرض والارتفاع.';
      if(!String(it.color1||'').trim()||(it.f2&&!String(it.color2||'').trim()))return E.textContent=n+'اكتب اللون لكل طبقة عشان نتأكد من توفره.';
      if(it.f2&&it.f2===it.f1)return E.textContent=n+'الطبقتان نفس القماش.';
      if(!(calc(it).total>0)||(it.f2&&!(+it.base2>0)))return E.textContent=n+'القماش غير مسعّر أو تسعيره خاص. راجع المدير.'}
    const head={customer_id:+d.cid,valid_days:+CFG.valid_days||10,discount:d.disc,notes:d.notes};let qid=d.id;
    if(await run(async()=>{if(qid){ok(await T('quotes').update(head).eq('id',qid));ok(await T('quote_items').delete().eq('quote_id',qid))}
      else qid=String(ok(await T('quotes').insert(head).select().single()).id);
      ok(await T('quote_items').insert(d.items.map((it,i)=>Object.assign(itemRow(it,i),{quote_id:+qid,product:it.f1,price:calc(it).per}))))},E)){draft=null;$('dQuote').close();openSheet('q',qid)}}
  else if(f==='fPur')savePurch();
  else if(f==='fPcfg'){const d={sew:Math.max(0,+$('pcSew').value||0),add:Math.min(60,Math.max(0,+$('pcAdd').value||0)),track:{}};STYLES.forEach(s=>{const e=$('pcT'+s.id);if(e)d.track[s.id]=Math.max(0,+e.value||0)});run(async()=>ok(await T('purchase_settings').upsert({id:1,data:d}))).then(k=>k&&toast('تم الحفظ.'))}
  else if(f==='fStyle'){const name=$('sName').value.trim();if(name)run(async()=>ok(await T('styles').insert({name})))}
  else if(f==='fFab'){const code=$('bCode').value.trim();if(!code)return toast('اكتب كود القماش.',true);const kind=$('bKind').value,c=Math.max(0,r2($('bCost').value));run(async()=>{const nf=ok(await T('fabrics').insert({code,name:$('bName').value.trim(),roll_width:+$('bRoll').value||280,kind,tier:tierOf(kind,c)}).select().single());if(c>0)ok(await T('fabric_costs').upsert({fabric_id:nf.id,cost:c}))})}
  else if(f==='fTier'){const old=tiers(),nt=old.map((t,i)=>{const o={name:$('tg'+i+'name').value.trim()||t.name};['main','sheer','single','alone','two','wv'].forEach(k=>o[k]=Math.max(0,+$('tg'+i+k).value||0));return o});
    for(let i=1;i<nt.length;i++)if(nt[i].main<=nt[i-1].main||nt[i].sheer<=nt[i-1].sheer)return toast('حدود الشراء لازم تتصاعد من فئة للي بعدها.',true);
    run(async()=>{ok(await T('settings').update({tiers:nt}).eq('id',1));CFG.tiers=nt;for(const fb of FABRICS){const nw=tierOf(fb.kind,COSTS[fb.id]);if(!fb.lock&&nw!==fb.tier)ok(await T('fabrics').update({tier:nw}).eq('id',fb.id))}}).then(k=>k&&toast('تم حفظ الفئات وإعادة تصنيف الأقمشة.'))}
  else if(f==='fCfg'){const ib=ibanClean($('gIban').value),vn=$('gVatNo').value.trim();if(ib&&!ibanOk(ib))return toast('رقم الآيبان فيه خطأ. راجعه رقم رقم.',true);if(vn&&!/^3\d{13}3$/.test(vn))return toast('الرقم الضريبي 15 رقم، يبدأ وينتهي بـ 3.',true);const pc=(id,mx)=>Math.min(mx||100,Math.max(0,+$(id).value||0));
    run(async()=>ok(await T('settings').update({issuer_name:$('gIss').value.trim(),issuer_iban:ib,issuer_vat:vn,issuer_cr:$('gCr').value.trim(),company_name:$('gName').value.trim()||'Secret',fabric_share:pc('gShare'),rep_discount_limit:pc('gDisc'),valid_days:Math.max(1,Math.round(+$('gValid').value||10)),deposit_pct:pc('gDep'),vat_rate:pc('gVat')/100,terms:$('gTerms').value.trim()}).eq('id',1))).then(k=>k&&toast('تم الحفظ.'))}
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
try{if(localStorage.getItem('mini'))document.body.classList.add('mini')}catch(e){}
sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'){ME=null;sheet=null;document.body.classList.remove('sheet');for(const d of document.querySelectorAll('dialog[open]'))d.close();screen('auth')}});
enter();
