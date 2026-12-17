const $=s=>document.querySelector(s),scr=$('#scr'),KEY='ithbat';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const money=n=>Number(n).toLocaleString('en-US')+' ج.س';
let db=[];try{db=JSON.parse(localStorage.getItem(KEY))||[]}catch(e){}
const save=list=>{try{localStorage.setItem(KEY,JSON.stringify(list));db=list;return true}catch(e){alert('ما قدرنا نحفظ: الذاكرة ممتلئة أو التخزين مقفول. نزّل نسخة احتياطية.');return false}};
const field=(n,l,t='text',req=true,v='')=>`<label>${l}<input name="${n}" type="${t}" value="${esc(v)}" ${req?'required':''}></label>`;
const row=()=>`<div class="row"><input class="d" placeholder="الصنف" required><input class="q" type="number" min="0.01" step="any" placeholder="الكمية" required><input class="p" type="number" min="0" step="any" placeholder="سعر الوحدة" required></div>`;
let signed=false,proof='';
const views={
new(){signed=false;proof='';const last=db[0]||{};
scr.innerHTML=`<form id="f">${field('shop','اسم المحل','text',true,last.shop)}${field('place','المكان','text',true,last.place)}
${field('buyer','اسم المشتري المستلم')}${field('nid','الرقم الوطني للمشتري')}${field('phone','هاتف المشتري','tel')}${field('sender','اسم صاحب الحساب المحوِّل')}
<label>وسيلة التحويل<select name="bank"><option>بنكك (بنك الخرطوم)</option><option>فوري</option><option>أوكاش</option><option>أخرى</option></select></label>
${field('ref','رقم العملية')}${field('date','تاريخ العملية','date')}
<label>البضاعة</label><div id="items">${row()}</div><button type="button" class="btn" id="add">إضافة صنف</button>
<h2 id="total">الإجمالي: 0 ج.س</h2>
<label>صورة إشعار التحويل<input type="file" accept="image/*" id="img"></label>
<label>توقيع المستلم</label><canvas width="600" height="220"></canvas><button type="button" class="btn" id="clr">مسح التوقيع</button>
<button class="btn main">حفظ الفاتورة</button></form>`;
const f=$('#f'),c=f.querySelector('canvas'),x=c.getContext('2d');let down=false;
const pt=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*600/r.width,(e.clientY-r.top)*220/r.height]};
x.lineWidth=3;x.lineCap='round';x.strokeStyle='#1d2a57';
c.onpointerdown=e=>{down=true;c.setPointerCapture(e.pointerId);x.beginPath();x.moveTo(...pt(e))};
c.onpointermove=e=>{if(down){x.lineTo(...pt(e));x.stroke();signed=true}};c.onpointerup=c.onpointercancel=()=>down=false;
$('#clr').onclick=()=>{x.clearRect(0,0,600,220);signed=false};
$('#add').onclick=()=>$('#items').insertAdjacentHTML('beforeend',row());
const items=()=>[...f.querySelectorAll('.row')].map(r=>({d:r.querySelector('.d').value,q:+r.querySelector('.q').value,p:+r.querySelector('.p').value}));
const sum=a=>a.reduce((s,i)=>s+i.q*i.p,0);
f.oninput=()=>$('#total').textContent='الإجمالي: '+money(sum(items()));
$('#img').onchange=e=>{const file=e.target.files[0];proof='';if(!file)return;const im=new Image();im.onload=()=>{const k=Math.min(1,900/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=im.width*k;cv.height=im.height*k;cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);proof=cv.toDataURL('image/jpeg',.7);URL.revokeObjectURL(im.src)};im.src=URL.createObjectURL(file)};
f.onsubmit=e=>{e.preventDefault();if(!signed)return alert('خلي المشتري يوقّع أول');
const d=Object.fromEntries(new FormData(f));
if(db.some(v=>v.ref===d.ref.trim()&&v.bank===d.bank))return alert('رقم العملية دا مسجّل قبل كدا. راجع الإشعار، ممكن يكون مكرر.');
d.ref=d.ref.trim();d.items=items();d.total=sum(d.items);d.sign=c.toDataURL();d.proof=proof;d.no='INV-'+Date.now();
if(save([d,...db]))show(d)}},
list(){scr.innerHTML=`<input id="q" placeholder="ابحث بالاسم أو رقم العملية"><div id="res"></div><button class="btn" id="exp">نزّل نسخة احتياطية</button>`;
const draw=()=>{const q=$('#q').value.trim();$('#res').innerHTML=db.filter(v=>(v.buyer+v.ref).includes(q)).map(v=>`<div class="item" data-no="${v.no}"><span>${esc(v.buyer)}<br><small>عملية ${esc(v.ref)}</small></span><b>${money(v.total)}</b></div>`).join('')||'<p>ما في فواتير هنا. ابدأ من «فاتورة جديدة».</p>'};
$('#q').oninput=draw;draw();$('#res').onclick=e=>{const i=e.target.closest('.item');if(i)show(db.find(v=>v.no===i.dataset.no))};
$('#exp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download='ithbat-backup.json';a.click()}},
help(){scr.innerHTML=`<h2>لو لقيت قروشك محجوزة</h2><ol><li>اسأل البنك عن سبب الحجز والجهة الطلبته وتفاصيل البلاغ.</li><li>امشي النيابة المفتوح فيها البلاغ.</li><li>قدّم الفاتورة الموقعة وصورة الإشعار وأي شهود أو رسائل.</li><li>تابع قرار النيابة برد المبلغ أو فك الحجز.</li></ol><p><small>دي معلومات عامة ما اتأكدنا منها من مصدر قانوني سوداني، وما بتغني عن محامي. الفاتورة بتدعم موقفك لكنها ما بتضمن النتيجة.</small></p>`}};
function invoice(v,copy){return `<div class="inv"><h3>${esc(v.shop)} — فاتورة مبيعات وإقرار استلام (${copy})</h3><p>${esc(v.place)} | ${v.no}<br>المشتري: ${esc(v.buyer)} | الرقم الوطني: ${esc(v.nid)} | هاتف: ${esc(v.phone)}<br>المحوِّل: ${esc(v.sender)} | ${esc(v.bank)} | رقم العملية: ${esc(v.ref)} | التاريخ: ${esc(v.date)}</p>
<table><tr><th>الصنف</th><th>الكمية</th><th>سعر الوحدة</th><th>الإجمالي</th></tr>${v.items.map(i=>`<tr><td>${esc(i.d)}</td><td>${i.q}</td><td>${money(i.p)}</td><td>${money(i.q*i.p)}</td></tr>`).join('')}</table>
<h3>المجموع: ${money(v.total)}</h3><p>أقر أنا المشتري أني استلمت البضاعة أعلاه كاملة، وأن التحويل المذكور ثمنٌ لها.</p><p>توقيع المستلم:</p><img src="${esc(v.sign)}" alt="التوقيع"> <span class="stamp">${esc(v.shop)}<br>تم التسليم</span></div>`}
function show(v){const proofImg=v.proof?`<img class="proof" style="width:100%" src="${esc(v.proof)}" alt="إشعار التحويل">`:'';
scr.innerHTML=invoice(v,'نسخة المحل')+proofImg+`<button class="btn main" id="pr">طباعة أو حفظ PDF</button>`;
$('#print').innerHTML=invoice(v,'نسخة المحل')+invoice(v,'نسخة المشتري')+proofImg;$('#pr').onclick=()=>print()}
const tab=t=>{document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));views[t]()};
$('nav').onclick=e=>{if(e.target.dataset.t)tab(e.target.dataset.t)};tab('new');
