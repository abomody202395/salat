(function(){
'use strict';
var VER='1.2.4';
var KAABA={lat:21.4225,lon:39.8262};
var PR=['fajr','sunrise','dhuhr','asr','maghrib','isha'];
var NAMES={fajr:'الفجر',sunrise:'الشروق',dhuhr:'الظهر',asr:'العصر',maghrib:'المغرب',isha:'العشاء'};
var METHODS=[['Egyptian','الهيئة المصرية للمساحة (مصر)'],['MuslimWorldLeague','رابطة العالم الإسلامي'],['UmmAlQura','أم القرى (مكة)'],['Karachi','جامعة العلوم الإسلامية بكراتشي'],['NorthAmerica','أمريكا الشمالية (ISNA)'],['Dubai','دبي'],['Kuwait','الكويت'],['Qatar','قطر'],['Singapore','سنغافورة'],['Turkey','تركيا (ديانت)'],['Tehran','طهران'],['MoonsightingCommittee','لجنة رؤية الهلال']];
var CITIES=[
['القاهرة',30.0444,31.2357,'Africa/Cairo'],['الجيزة',30.0131,31.2089,'Africa/Cairo'],['شبين القناطر',30.1906,31.3094,'Africa/Cairo'],['بنها',30.4660,31.1848,'Africa/Cairo'],['الإسكندرية',31.2001,29.9187,'Africa/Cairo'],['بورسعيد',31.2653,32.3019,'Africa/Cairo'],['السويس',29.9668,32.5498,'Africa/Cairo'],['الإسماعيلية',30.5965,32.2715,'Africa/Cairo'],['طنطا',30.7865,31.0004,'Africa/Cairo'],['المنصورة',31.0409,31.3785,'Africa/Cairo'],['الزقازيق',30.5877,31.5020,'Africa/Cairo'],['دمياط',31.4165,31.8133,'Africa/Cairo'],['شبين الكوم',30.5972,30.9876,'Africa/Cairo'],['كفر الشيخ',31.1107,30.9388,'Africa/Cairo'],['دمنهور',31.0341,30.4682,'Africa/Cairo'],['الفيوم',29.3084,30.8428,'Africa/Cairo'],['بني سويف',29.0661,31.0994,'Africa/Cairo'],['المنيا',28.1099,30.7503,'Africa/Cairo'],['أسيوط',27.1783,31.1859,'Africa/Cairo'],['سوهاج',26.5591,31.6948,'Africa/Cairo'],['قنا',26.1551,32.7160,'Africa/Cairo'],['الأقصر',25.6872,32.6396,'Africa/Cairo'],['أسوان',24.0889,32.8998,'Africa/Cairo'],['الغردقة',27.2579,33.8116,'Africa/Cairo'],['شرم الشيخ',27.9158,34.3300,'Africa/Cairo'],['العريش',31.1316,33.7984,'Africa/Cairo'],['مرسى مطروح',31.3543,27.2373,'Africa/Cairo'],['الخارجة',25.4390,30.5586,'Africa/Cairo'],
['مكة المكرمة',21.4225,39.8262,'Asia/Riyadh'],['المدينة المنورة',24.4672,39.6111,'Asia/Riyadh'],['الرياض',24.7136,46.6753,'Asia/Riyadh'],['جدة',21.4858,39.1925,'Asia/Riyadh'],['دبي',25.2048,55.2708,'Asia/Dubai'],['الكويت',29.3759,47.9774,'Asia/Kuwait'],['الدوحة',25.2854,51.5310,'Asia/Qatar'],['عمّان',31.9454,35.9284,'Asia/Amman'],['القدس',31.7683,35.2137,'Asia/Jerusalem'],['بيروت',33.8938,35.5018,'Asia/Beirut'],['بغداد',33.3152,44.3661,'Asia/Baghdad'],['الخرطوم',15.5007,32.5599,'Africa/Khartoum'],['طرابلس',32.8872,13.1913,'Africa/Tripoli'],['تونس',36.8065,10.1815,'Africa/Tunis'],['الجزائر',36.7538,3.0588,'Africa/Algiers'],['الدار البيضاء',33.5731,-7.5898,'Africa/Casablanca']];
var $=function(id){return document.getElementById(id)};
var NATIVE=!!window.NativeBridge;
var KEY='prayer-app-v1';
var S={loc:null,method:'Egyptian',madhab:'Shafi',adj:{fajr:0,sunrise:0,dhuhr:0,asr:0,maghrib:0,isha:0},h24:false,hj:0,rem:false,snd:{fajr:true,dhuhr:true,asr:true,maghrib:true,isha:true},sndOn:false,preOn:false,pre:10,lastKey:''};
try{var raw=localStorage.getItem(KEY);if(raw){var o=JSON.parse(raw);for(var k in o)S[k]=o[k]}}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(typeof syncNative==='function')syncNative()}
// ask the browser to keep stored settings (survives restarts); harmless if refused
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}

function pad(n){return n<10?'0'+n:''+n}
function tparts(x){var a=(''+x).split(' ');return '<span class="num">'+a[0]+'</span>'+(a[1]?'<em>'+a[1]+'</em>':'')}
function tzDate(d,tz){var p=new Intl.DateTimeFormat('en-US',{timeZone:tz,year:'numeric',month:'numeric',day:'numeric'}).formatToParts(d),r={};p.forEach(function(x){r[x.type]=+x.value});return {y:r.year,m:r.month,d:r.day}}
function fmtTime(d,tz){
  var p=new Intl.DateTimeFormat('en-US',{timeZone:tz,hour:'numeric',minute:'2-digit',hourCycle:'h23'}).formatToParts(d),h,mi;
  p.forEach(function(x){if(x.type==='hour')h=+x.value%24;if(x.type==='minute')mi=x.value});
  if(S.h24)return pad(h)+':'+mi;
  var s=h<12?'ص':'م';var h12=h%12||12;return h12+':'+mi+' '+s;
}
function calc(y,m,d){
  var c=new adhan.Coordinates(S.loc.lat,S.loc.lon);
  var p=adhan.CalculationMethod[S.method]();
  p.madhab=S.madhab==='Hanafi'?adhan.Madhab.Hanafi:adhan.Madhab.Shafi;
  PR.forEach(function(k){p.adjustments[k]=+S.adj[k]||0});
  var t=new adhan.PrayerTimes(c,new Date(y,m-1,d,12,0,0),p);
  var o={};PR.forEach(function(k){o[k]=t[k]});return o;
}
var HM=['','محرم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة','رجب','شعبان','رمضان','شوال','ذو القعدة','ذو الحجة'];
// Egyptian month starts announced by Dar al-Ifta al-Misriyyah: [hijriYear, hijriMonth, gregY, gregM, gregD]
// 1 Muharram 1448 = 16 Jun 2026 | 1 Rabi I 1448 = 14 Aug 2026 (Mawlid 12 Rabi I = 25 Aug)
// 1 Jumada I 1448 = 12 Oct 2026 | 1 Jumada II 1448 = 11 Nov 2026
var EG=[[1448,1,2026,6,16],[1448,3,2026,8,14],[1448,5,2026,10,12],[1448,6,2026,11,11]];
function jdn(y,m,d){var a=Math.floor((14-m)/12),yy=y+4800-a,mm=m+12*a-3;return d+Math.floor((153*mm+2)/5)+365*yy+Math.floor(yy/4)-Math.floor(yy/100)+Math.floor(yy/400)-32045}
function fromJdn(j){var a=j+32044,b=Math.floor((4*a+3)/146097),c=a-Math.floor(146097*b/4),dd=Math.floor((4*c+3)/1461),e=c-Math.floor(1461*dd/4),m=Math.floor((5*e+2)/153);return{y:100*b+dd-4800+Math.floor(m/10),m:m+3-12*Math.floor(m/10),d:e-Math.floor((153*m+2)/5)+1}}
function umalq(y,m,d){try{var p=new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura-nu-latn',{timeZone:'UTC',day:'numeric',month:'numeric',year:'numeric'}).formatToParts(new Date(Date.UTC(y,m-1,d,12))),r={};p.forEach(function(x){r[x.type]=x.value});return{y:+r.year,m:+r.month,d:+r.day}}catch(e){return{y:0,m:0,d:0}}}
// Egypt first: an announced Egyptian month start wins. Months Egypt has not announced yet use the standard calendar.
function hijEg(y,m,d,off){
  var j=jdn(y,m,d)+(+off||0),best=null,i,a,aj;
  for(i=0;i<EG.length;i++){a=EG[i];aj=jdn(a[2],a[3],a[4]);if(aj<=j&&(!best||aj>best.j))best={j:aj,a:a}}
  if(best){var k=j-best.j;if(k>=0&&k<=29)return{y:best.a[0],m:best.a[1],d:k+1}}
  return umalq(y,m,d+(+off||0));
}
function hijri(y,m,d,off){var h=hijEg(y,m,d,off);if(!h.y)return '';return h.d+' '+HM[h.m]+' '+h.y+' هـ'}
function greg(y,m,d){return new Intl.DateTimeFormat('ar-EG-u-nu-latn',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date(Date.UTC(y,m-1,d,12)))}
function wd(y,m,d){return new Date(Date.UTC(y,m-1,d,12)).getUTCDay()}

// ---------- tabs
var view='home';
function show(v){
  view=v;
  document.querySelectorAll('.view').forEach(function(e){e.classList.toggle('on',e.id==='v_'+v)});
  document.querySelectorAll('.tab').forEach(function(e){e.classList.toggle('on',e.dataset.v===v)});
  window.scrollTo(0,0);
  if(v==='month')renderMonth();
  if(v==='qibla'){renderQibla();autoStartCompass()}else stopCompass();
  if(window.__render)window.__render(v);
}
document.querySelectorAll('.tab').forEach(function(b){b.onclick=function(){show(b.dataset.v)}});

// ---------- location (GPS asked once, then cached forever)
function setLoc(lat,lon,tz,name){S.loc={lat:lat,lon:lon,tz:tz,name:name};save();afterLoc()}
function useGps(errEl,btn){
  errEl.textContent='';
  if(!navigator.geolocation){errEl.textContent='الموقع غير متاح في هذا المتصفح. اختر مدينتك من القائمة.';return}
  btn.disabled=true;btn.textContent='جارٍ تحديد الموقع…';
  if(NATIVE&&window.NativeBridge.requestLocation){
    window.__onNativeLoc=function(lat,lon,err){
      btn.disabled=false;btn.textContent='استخدم موقعي';
      if(err){errEl.textContent=err==='denied'?'تم رفض إذن الموقع. اختر مدينتك من القائمة، أو فعّل الإذن من إعدادات الهاتف.':'تعذر تحديد الموقع. اختر مدينتك من القائمة.';return}
      var tz='Africa/Cairo';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||tz}catch(e){}
      setLoc(+(+lat).toFixed(4),+(+lon).toFixed(4),tz,'موقعي الحالي');
    };
    window.NativeBridge.requestLocation();return;
  }
  navigator.geolocation.getCurrentPosition(function(p){
    btn.disabled=false;btn.textContent='استخدم موقعي';
    var tz='Africa/Cairo';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||tz}catch(e){}
    setLoc(+p.coords.latitude.toFixed(4),+p.coords.longitude.toFixed(4),tz,'موقعي الحالي');
  },function(e){
    btn.disabled=false;btn.textContent='استخدم موقعي';
    errEl.textContent=(e&&e.code===1)?'تم رفض إذن الموقع. اختر مدينتك من القائمة، أو فعّل الإذن من إعدادات المتصفح.':'تعذر تحديد الموقع. اختر مدينتك من القائمة.';
  },{enableHighAccuracy:false,timeout:20000,maximumAge:86400000});
}
function fillCities(sel){
  sel.innerHTML='<option value="">اختر مدينة…</option>'+CITIES.map(function(c,i){return '<option value="'+i+'">'+c[0]+'</option>'}).join('');
  sel.onchange=function(){if(sel.value==='')return;var c=CITIES[+sel.value];setLoc(c[1],c[2],c[3],c[0]);sel.value=''};
}
fillCities($('ob_city'));fillCities($('s_city'));
$('ob_gps').onclick=function(){useGps($('ob_err'),$('ob_gps'))};
$('s_gps').onclick=function(){useGps($('s_err'),$('s_gps'))};
function afterLoc(){lastDay='';renderAll();startTick()}

// ---------- settings UI
$('s_method').innerHTML=METHODS.map(function(m){return '<option value="'+m[0]+'">'+m[1]+'</option>'}).join('');
$('s_method').value=S.method;
$('s_method').onchange=function(){S.method=this.value;save();renderAll()};
function segSync(){document.querySelectorAll('#s_madhab button').forEach(function(b){b.classList.toggle('on',b.dataset.v===S.madhab)})}
document.querySelectorAll('#s_madhab button').forEach(function(b){b.onclick=function(){S.madhab=b.dataset.v;save();segSync();renderAll()}});
function methodName(){var m=METHODS.filter(function(x){return x[0]===S.method})[0];return m?m[1]:S.method}
function madhabName(){return S.madhab==='Hanafi'?'الحنفي':'الجمهور (قياسي)'}
function basisUI(){
  var mn=$('s_mnow');if(mn)mn.textContent='المواقيت محسوبة الآن بـ: '+methodName();
  var md=$('s_madnote');if(md)md.textContent='العصر محسوب على مذهب '+madhabName()+'.';
  var hb=$('h_basis');if(hb)hb.textContent=methodName()+' · العصر: '+madhabName();
}
function adjUI(){
  $('s_adj').innerHTML=PR.map(function(k){var v=+S.adj[k]||0;return '<div class="step"><span>'+NAMES[k]+'</span><span class="c"><button data-k="'+k+'" data-d="-1">−</button><b>'+(v>0?'+':'')+v+' د</b><button data-k="'+k+'" data-d="1">+</button></span></div>'}).join('');
  $('s_adj').querySelectorAll('button').forEach(function(b){b.onclick=function(){var k=b.dataset.k;S.adj[k]=Math.max(-30,Math.min(30,(+S.adj[k]||0)+ +b.dataset.d));save();adjUI();renderAll()}});
}
function hjUI(){$('s_hj').textContent=(S.hj>0?'+':'')+S.hj}
document.querySelectorAll('[data-hj]').forEach(function(b){b.onclick=function(){S.hj=Math.max(-2,Math.min(2,S.hj+ +b.dataset.hj));save();hjUI();renderAll()}});
$('s_24').checked=!!S.h24;$('s_24').onchange=function(){S.h24=this.checked;save();renderAll()};
$('s_rem').checked=!!S.rem;$('s_rem').onchange=function(){S.rem=this.checked;save()};
var PRE_OPTS=[5,10,15,20,30];
function preNote(){
  var n=$('s_prenote');if(!n)return;
  n.textContent=NATIVE?('بيوصل كمنبّه على الهاتف قبل الموعد بـ'+S.pre+' دقيقة، حتى والتطبيق مقفول. الجدول بيتجدد كل ما تفتح التطبيق.')
    :('بيوصل تنبيه جوه التطبيق قبل الموعد بـ'+S.pre+' دقيقة، والتطبيق مفتوح بس. التطبيق على أندرويد بيوصّل التنبيه والهاتف مقفول.');
}
function preUI(){
  $('s_preon').checked=!!S.preOn;
  $('s_prep').innerHTML=PRE_OPTS.map(function(m){return '<button data-m="'+m+'" class="'+(+S.pre===m?'on':'')+'">'+m+'</button>'}).join('');
  $('s_prep').querySelectorAll('button').forEach(function(b){b.onclick=function(){S.pre=+b.dataset.m;save();preUI()}});
  $('s_prep').style.opacity=S.preOn?'1':'.45';
  preNote();
}
$('s_preon').onchange=function(){S.preOn=this.checked;save();preUI()};
preUI();
$('ver').textContent=VER;
segSync();adjUI();hjUI();

// ---------- render
var lastDay='',today=null,times=null;
function ensureDay(){
  var n=new Date(),td=tzDate(n,S.loc.tz),key=td.y+'-'+td.m+'-'+td.d;
  if(key!==lastDay||!times){lastDay=key;today=td;times=calc(td.y,td.m,td.d)}
}
function nextPrayer(now){
  for(var i=0;i<PR.length;i++){if(times[PR[i]]>now)return {k:PR[i],t:times[PR[i]],tomorrow:false}}
  var d=new Date(Date.UTC(today.y,today.m-1,today.d+1,12)),t=calc(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate());
  return {k:'fajr',t:t.fajr,tomorrow:true};
}
function cd(ms){
  var mins=Math.ceil(ms/60000);if(mins<=1)return 'باقي أقل من دقيقة';
  var h=Math.floor(mins/60),m=mins%60;
  return 'باقي '+(h?h+' س ':'')+m+' د';
}
function renderAll(){
  $('onboard').style.display=S.loc?'none':'block';
  $('homebody').style.display=S.loc?'block':'none';
  $('place').textContent=S.loc?(S.loc.name+' · '+S.loc.lat.toFixed(2)+'، '+S.loc.lon.toFixed(2)):'اختر موقعك للبدء';
  $('s_loc').textContent=S.loc?('الموقع المحفوظ: '+S.loc.name+' ('+S.loc.lat+', '+S.loc.lon+') · المنطقة الزمنية '+S.loc.tz+'. لا نعيد طلب الموقع. التواريخ والمواقيت تتحدث تلقائياً كل يوم.'):'لم يتم تحديد موقع بعد.';
  $('s_method').value=S.method;basisUI();sndTimes();
  if(!S.loc){return}
  lastDay='';ensureDay();renderHome();sndTimes();if(view==='month')renderMonth();if(view==='qibla')renderQibla();
}
function renderHome(){
  var now=new Date(),nx=nextPrayer(now),tz=S.loc.tz;
  $('h_nm').textContent=NAMES[nx.k];
  $('h_tm').innerHTML=tparts(fmtTime(nx.t,tz));
  $('h_lbl').textContent=nx.tomorrow?'الصلاة القادمة (غداً)':'الصلاة القادمة';
  $('h_cd').textContent=cd(nx.t-now);
  $('d_greg').innerHTML='<b>'+greg(today.y,today.m,today.d)+'</b>';
  $('d_hij').innerHTML='<b>'+hijri(today.y,today.m,today.d,S.hj)+'</b>';
  $('plist').innerHTML=PR.map(function(k){
    var cls='prow'+((!nx.tomorrow&&nx.k===k)?' next':(times[k]<=now?' past':''));
    return '<div class="'+cls+'"><span>'+NAMES[k]+'</span><span class="t">'+tparts(fmtTime(times[k],tz))+'</span></div>';
  }).join('');
  var prevT=null;for(var i=PR.length-1;i>=0;i--){if(times[PR[i]]<=now){prevT=times[PR[i]];break}}
  if(!prevT){var y=new Date(Date.UTC(today.y,today.m-1,today.d-1,12));try{prevT=calc(y.getUTCFullYear(),y.getUTCMonth()+1,y.getUTCDate()).isha}catch(e){}}
  var bar=$('h_bar');
  if(bar){var f=(prevT&&nx.t>prevT)?(now-prevT)/(nx.t-prevT):0;bar.style.width=(Math.max(2,Math.min(100,f*100))).toFixed(1)+'%'}
  var qd=$('h_qdeg');
  if(qd){try{qd.textContent=adhan.Qibla(new adhan.Coordinates(S.loc.lat,S.loc.lon)).toFixed(0)+'°'}catch(e){qd.textContent='—'}}
}
function renderMonth(){
  if(!S.loc)return;
  if(!monthSel)monthSel={y:today.y,m:today.m};
  var y=monthSel.y,m=monthSel.m,n=new Date(y,m,0).getDate(),tz=S.loc.tz,rows='';
  $('m_lbl').textContent=new Intl.DateTimeFormat('ar-EG-u-nu-latn',{timeZone:'UTC',month:'long',year:'numeric'}).format(new Date(Date.UTC(y,m-1,15)));
  for(var d=1;d<=n;d++){
    var t=calc(y,m,d),isT=(y===today.y&&m===today.m&&d===today.d);
    var hj=hijri(y,m,d,S.hj).split(' ')[0];
    var w=new Intl.DateTimeFormat('ar-EG',{timeZone:'UTC',weekday:'short'}).format(new Date(Date.UTC(y,m-1,d,12)));
    rows+='<tr class="'+(isT?'today':'')+(wd(y,m,d)===5?' fri':'')+'"><td>'+d+' '+w+'<small>'+hj+' هـ</small></td>'+PR.map(function(k){return '<td>'+fmtTime(t[k],tz).replace(' ص','<small>ص</small>').replace(' م','<small>م</small>')+'</td>'}).join('')+'</tr>';
  }
  $('m_body').innerHTML=rows;
  var ml=METHODS.filter(function(x){return x[0]===S.method})[0][1];
  $('m_info').textContent=ml+' · '+(S.madhab==='Hanafi'?'العصر حنفي':'العصر قياسي')+' · '+S.loc.name;
}
var monthSel=null;
function mon(dm){if(!monthSel)monthSel={y:today.y,m:today.m};var d=new Date(monthSel.y,monthSel.m-1+dm,1);monthSel={y:d.getFullYear(),m:d.getMonth()+1};renderMonth()}
$('m_prev').onclick=function(){mon(-1)};$('m_next').onclick=function(){mon(1)};
// ---------- qibla
var bearing=null;
function qiblaBearing(){return adhan.Qibla(new adhan.Coordinates(S.loc.lat,S.loc.lon))}
function dist(){var R=6371,r=Math.PI/180,a=S.loc.lat*r,b=KAABA.lat*r,dl=(KAABA.lon-S.loc.lon)*r,dp=b-a;var h=Math.sin(dp/2)*Math.sin(dp/2)+Math.cos(a)*Math.cos(b)*Math.sin(dl/2)*Math.sin(dl/2);return 2*R*Math.asin(Math.sqrt(h))}
function buildDial(){
  var s='<circle class="dial-ring" cx="150" cy="150" r="140"/>';
  for(var a=0;a<360;a+=5){var big=a%90===0,mid=a%15===0,l=big?16:(mid?11:6),r1=140,r2=140-l,rad=a*Math.PI/180;
    s+='<line class="tick'+(big?' big':'')+'" x1="'+(150+r1*Math.sin(rad)).toFixed(1)+'" y1="'+(150-r1*Math.cos(rad)).toFixed(1)+'" x2="'+(150+r2*Math.sin(rad)).toFixed(1)+'" y2="'+(150-r2*Math.cos(rad)).toFixed(1)+'"/>'}
  var lb=[['شمال',0,1],['شرق',90],['جنوب',180],['غرب',270]];
  lb.forEach(function(x){var rad=x[1]*Math.PI/180,r=106;s+='<text class="dial-t'+(x[2]?' dial-n':'')+'" x="'+(150+r*Math.sin(rad)).toFixed(1)+'" y="'+(150-r*Math.cos(rad)+4).toFixed(1)+'" text-anchor="middle">'+x[0]+'</text>'});
  s+='<g id="kaaba"><line x1="150" y1="150" x2="150" y2="62" stroke="var(--b)" stroke-width="3" stroke-linecap="round"/><rect x="138" y="36" width="24" height="24" rx="3" fill="var(--t)"/><rect x="138" y="42" width="24" height="5" fill="#d4a017"/><circle cx="156" cy="53" r="1.6" fill="#d4a017"/></g>';
  $('ring').innerHTML=s;
}
buildDial();
var heading=null,rot=0;
function norm(a){a%=360;return a<0?a+360:a}
function setRot(h){
  // ring turns opposite to the phone heading; kaaba sits at its bearing on the ring
  var r=h==null?0:-h;
  $('ring').setAttribute('transform','rotate('+r.toFixed(1)+' 150 150)');
  var kb=$('kaaba');if(kb&&bearing!=null)kb.setAttribute('transform','rotate('+bearing.toFixed(1)+' 150 150)');
  var msg='';var al=false;
  if(h!=null&&bearing!=null){var d=((bearing-h+540)%360)-180;al=Math.abs(d)<3;
    msg=al?'أنت في اتجاه القبلة':('أدر الهاتف '+(d>0?'يميناً ':'يساراً ')+Math.round(Math.abs(d))+'°')}
  else if(bearing!=null){msg='البوصلة غير مفعلة. اتجه بالزاوية المكتوبة من الشمال.'}
  $('qcard').classList.toggle('aligned',al);$('q_msg').textContent=msg;
}
function renderQibla(){
  if(!S.loc){$('q_deg').textContent='اختر موقعك أولاً';return}
  bearing=qiblaBearing();
  $('q_deg').textContent=bearing.toFixed(1)+'°';
  $('q_dist').textContent='المسافة إلى الكعبة: '+Math.round(dist()).toLocaleString('en-US')+' كم';
  setRot(heading);
}
var compassOn=false,lastUp=0,gotEvt=false,evtName='',evTimer=null;
function onOri(e){
  var h=null;
  if(typeof e.webkitCompassHeading==='number'&&!isNaN(e.webkitCompassHeading))h=e.webkitCompassHeading;
  else if(e.alpha!=null){
    if(evtName==='deviceorientation'&&e.absolute!==true&&!/iPhone|iPad/.test(navigator.userAgent))return;
    var r=Math.PI/180,a=e.alpha*r,b=(e.beta||0)*r,g=(e.gamma||0)*r;
    var cA=Math.cos(a),sA=Math.sin(a),cB=Math.cos(b),sB=Math.sin(b),cG=Math.cos(g),sG=Math.sin(g);
    var rA=-cA*sG-sA*sB*cG,rB=-sA*sG+cA*sB*cG;
    h=Math.atan2(rA,rB)/r;
  }
  if(h==null)return;
  var ang=(screen.orientation&&screen.orientation.angle)||0;h=norm(h+ang);
  gotEvt=true;var now=Date.now();if(now-lastUp<80)return;lastUp=now;
  if(heading==null)heading=h;else{var dd=((h-heading+540)%360)-180;heading=norm(heading+dd*0.35)}
  setRot(heading);
}
function startCompass(){
  if(compassOn)return;compassOn=true;gotEvt=false;
  evtName='ondeviceorientationabsolute' in window?'deviceorientationabsolute':'deviceorientation';
  window.addEventListener(evtName,onOri,true);
  $('q_start').textContent='إيقاف البوصلة';
  clearTimeout(evTimer);evTimer=setTimeout(function(){if(!gotEvt&&compassOn){$('q_msg').textContent='لم يصل أي قراءة من حساس الاتجاه. استخدم الزاوية المكتوبة بالأرقام.'}},2500);
}
function stopCompass(){
  if(!compassOn)return;compassOn=false;
  window.removeEventListener('deviceorientationabsolute',onOri,true);window.removeEventListener('deviceorientation',onOri,true);
  clearTimeout(evTimer);heading=null;$('q_start').textContent='تفعيل البوصلة';
  if(view==='qibla')setRot(null);
}
function isIOS(){return /iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)}
function needsPerm(){return isIOS()&&typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'}
function autoStartCompass(){if(!needsPerm()&&window.DeviceOrientationEvent&&!document.hidden)startCompass()}
$('q_start').onclick=function(){
  if(compassOn){stopCompass();return}
  if(needsPerm()){
    DeviceOrientationEvent.requestPermission().then(function(r){if(r==='granted')startCompass();else $('q_msg').textContent='تم رفض إذن البوصلة. فعّله من إعدادات سفاري ثم أعد المحاولة، أو استخدم الزاوية بالأرقام.'}).catch(function(){$('q_msg').textContent='تعذر طلب إذن البوصلة. استخدم الزاوية بالأرقام.'});
  }else if(window.DeviceOrientationEvent){startCompass()}
  else $('q_msg').textContent='جهازك لا يدعم حساس الاتجاه. استخدم الزاوية بالأرقام.';
};

// ---------- single minute tick (only while screen is on)
var tickT=null;
// ---------- follow the phone clock: if the device timezone changes, re-render and re-arm
function deviceTz(){try{var z=Intl.DateTimeFormat().resolvedOptions().timeZone;return z||''}catch(e){return ''}}
function syncTz(){
  if(!S.loc)return false;
  var z=deviceTz();
  if(!z||z===S.loc.tz)return false;
  S.loc.tz=z;save();renderAll();syncNative();return true;
}
function tick(){
  tickT=null;if(document.hidden||!S.loc)return;
  syncTz();
  ensureDay();renderHome();checkReminder();if(window.__ramadanTick)window.__ramadanTick();
  tickT=setTimeout(tick,60000-(Date.now()%60000)+100);
}
function startTick(){if(tickT)clearTimeout(tickT);tickT=null;if(!document.hidden&&S.loc)tick()}
document.addEventListener('visibilitychange',function(){
  if(document.hidden){if(tickT)clearTimeout(tickT);tickT=null;stopCompass()}
  else{syncTz();startTick();if(view==='qibla')autoStartCompass()}
});
window.addEventListener('pageshow',function(){syncTz();startTick()});

// ---------- in-app reminder
function checkReminder(){
  if((!S.rem&&!S.sndOn&&!S.preOn)||!times)return;
  var now=Date.now();
  ['fajr','dhuhr','asr','maghrib','isha'].forEach(function(k){
    var t=times[k].getTime(),key=today.y+'-'+today.m+'-'+today.d+k;
    if(S.preOn&&S.pre>0){
      var pt=t-S.pre*60000,pk='p'+key;
      if(now>=pt&&now-pt<120000&&S.lastKey.indexOf(pk)<0){
        S.lastKey=(S.lastKey+'|'+pk).split('|').slice(-8).join('|');save();
        $('toastmsg').textContent='باقي '+S.pre+' دقيقة على صلاة '+NAMES[k];$('toast').style.display='flex';
        try{if(navigator.vibrate)navigator.vibrate([120,80,120])}catch(e){}
      }
    }
    if(now>=t&&now-t<120000&&S.lastKey.indexOf(key)<0){
      S.lastKey=(S.lastKey+'|'+key).split('|').slice(-8).join('|');save();
      if(S.rem){$('toastmsg').textContent='حان الآن موعد صلاة '+NAMES[k];$('toast').style.display='flex';
      try{if(navigator.vibrate)navigator.vibrate([200,100,200])}catch(e){}}
      if(S.sndOn&&S.snd[k]&&!NATIVE)playSound();
    }
  });
}

var AUD=null;
function aud(){if(!AUD){AUD=new Audio('takbir.mp3');AUD.preload='auto'}return AUD}
function playSound(){try{var a=aud();a.currentTime=0;var p=a.play();if(p&&p.catch)p.catch(function(){$('s_sndnote').textContent='المتصفح منع تشغيل الصوت. افتح التطبيق واضغط تجربة الصوت مرة.'})}catch(e){}}
var SP=['fajr','dhuhr','asr','maghrib','isha'];
function sndUI(){
 var tz=S.loc?S.loc.tz:'Africa/Cairo';
 $('s_sndp').innerHTML=SP.map(function(k){
   var tm=times?fmtTime(times[k],tz):'';
   return '<div class="sw'+(S.sndOn?'':' off')+'"><label for="sp_'+k+'" style="margin:0;color:var(--ink);font-size:15px">'+NAMES[k]+' <small id="spt_'+k+'" style="color:var(--muted);font-size:12.5px">'+tm+'</small></label><input type="checkbox" id="sp_'+k+'" data-k="'+k+'"'+(S.snd[k]?' checked':'')+'>'+'</div>'}).join('');
 $('s_sndp').querySelectorAll('input').forEach(function(i){i.onchange=function(){S.snd[i.dataset.k]=i.checked;save()}});
}
function sndTimes(){
 var tz=S.loc?S.loc.tz:'Africa/Cairo';
 SP.forEach(function(k){var e=$('spt_'+k);if(e)e.textContent=times?fmtTime(times[k],tz):''});
 var w=$('s_sndp');if(w)Array.prototype.forEach.call(w.querySelectorAll('.sw'),function(d){d.classList.toggle('off',!S.sndOn)});
}
$('s_snd').checked=!!S.sndOn;
$('s_snd').onchange=function(){S.sndOn=this.checked;save();sndUI();if(this.checked){var a=aud();a.muted=true;var p=a.play();if(p&&p.then)p.then(function(){a.pause();a.muted=false;a.currentTime=0}).catch(function(){a.muted=false})}};
$('s_test').onclick=playSound;sndUI();
$('toastx').onclick=function(){$('toast').style.display='none'};

// ---------- native Android alarms (APK only): hand the next 60 days of times to the app, which sets phone alarms
var syncT=null;
// next 1 Ramadan, cached per day and per manual +/- adjustment
var _re={key:'',left:-1,g:null};
function ramadanEve(td){
  var key=td.y+'-'+td.m+'-'+td.d+'|'+(+S.hj||0);
  if(_re.key===key)return _re;
  _re={key:key,left:-1,g:null};
  var j0=jdn(td.y,td.m,td.d),i,g,h;
  for(i=0;i<430;i++){g=fromJdn(j0+i);h=hijEg(g.y,g.m,g.d,+S.hj||0);if(h.m===9&&h.d===1){_re={key:key,left:i,g:g};break}}
  return _re;
}
function syncNative(){
  if(!NATIVE||!S.loc)return;
  clearTimeout(syncT);syncT=setTimeout(function(){
    try{
      var n=new Date(),td=tzDate(n,S.loc.tz),out=[],i,k;
      var ev=ramadanEve(td),evLeft=ev.left;
      for(i=0;i<60;i++){
        var d=new Date(Date.UTC(td.y,td.m-1,td.d+i,12)),t=calc(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate());
        for(var j=0;j<SP.length;j++){k=SP[j];
          if(S.sndOn&&S.snd[k])out.push([t[k].getTime(),NAMES[k],'',0,k]);
          if(S.preOn&&S.pre>0){var pt=t[k].getTime()-S.pre*60000;if(pt>Date.now())out.push([pt,NAMES[k],'pre',+S.pre,k])}
        }
        if(evLeft>0&&i===evLeft-1&&t.maghrib)out.push([t.maghrib.getTime(),'بكرة رمضان','eve',0,'eve']);
      }
      if(evLeft-1>=60&&ev.g){var et=calc(ev.g.y,ev.g.m,ev.g.d);if(et&&et.maghrib)out.push([et.maghrib.getTime(),'بكرة رمضان','eve',0,'eve']);}
      window.NativeBridge.schedule(JSON.stringify(out));
    }catch(e){}
  },400);
}
// ---------- boot
if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})})}
if(NATIVE){
  var w=document.getElementById('s_sndw');if(w)w.innerHTML='في تطبيق الأندرويد يُضبط الأذان كمنبّه على الهاتف لمدة 60 يوماً قادمة، ويعمل والتطبيق مغلق. يتجدد الجدول كلما فتحت التطبيق، فافتحه مرة كل شهر على الأقل. بعض الهواتف (شاومي وسامسونج وغيرها) توقف المنبهات لتوفير البطارية، فاسمح للتطبيق من إعدادات البطارية.';
  var hn=document.getElementById('homenote');if(hn)hn.innerHTML='<b>تنبيه:</b> الأذان يعمل كمنبّه على الهاتف حتى والتطبيق مغلق، بشرط تفعيل «تشغيل الصوت عند الموعد» من الإعدادات وإعطاء الصلاحيات. بعض الهواتف توقف المنبهات لتوفير البطارية. لا تعتمد عليه وحده في أمر مهم.';
  var rw=document.getElementById('s_remw');if(rw)rw.innerHTML='<b>تنبيه:</b> التنبيه داخل التطبيق يظهر والتطبيق مفتوح. والأذان يعمل كمنبّه على الهاتف حتى والتطبيق مغلق، بشرط تفعيل «تشغيل الصوت عند الموعد» والسماح بالعمل في الخلفية.';
  var bb=document.getElementById('s_batt');if(bb){bb.style.display='block';bb.onclick=function(){window.NativeBridge.openBatterySettings&&window.NativeBridge.openBatterySettings()}}
}

// ---------- theme: follows the phone until he taps the sun/moon, then remembers his choice
var THEME_KEY='salat-theme';
function storedTheme(){try{var t=localStorage.getItem(THEME_KEY);return (t==='dark'||t==='light')?t:''}catch(e){return ''}}
function phoneDark(){try{return !!(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches)}catch(e){return false}}
function themeNow(){var t=storedTheme();return t?t:(phoneDark()?'dark':'light')}
var SUN='<svg class="th" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4L17 7M7 17l-1.6 1.6"/></svg>';
var MOON='<svg class="th" viewBox="0 0 24 24"><path d="M20.4 14.6A8.4 8.4 0 019.4 3.6 8.4 8.4 0 1020.4 14.6z"/></svg>';
function applyTheme(){
  var t=storedTheme(),root=document.documentElement;
  if(t)root.setAttribute('data-theme',t);else root.removeAttribute('data-theme');
  var dark=themeNow()==='dark';
  var b=$('h_theme');if(b)b.innerHTML=dark?MOON:SUN;
  var metas=document.querySelectorAll('meta[name="theme-color"]');
  if(metas.length){for(var i=1;i<metas.length;i++)metas[i].parentNode.removeChild(metas[i]);
    metas[0].removeAttribute('media');metas[0].setAttribute('content',dark?'#0A1211':'#0F6059')}
}
var tb=$('h_theme');if(tb)tb.onclick=function(){var next=themeNow()==='dark'?'light':'dark';try{localStorage.setItem(THEME_KEY,next)}catch(e){}applyTheme()};
applyTheme();
try{if(window.matchMedia)window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',function(){if(!storedTheme())applyTheme()})}catch(e){}

var gg=document.getElementById('h_gear');if(gg)gg.onclick=function(){show('set')};
var qb=document.getElementById('h_qibla');if(qb)qb.onclick=function(){show('qibla')};
// ---------- back gesture / hardware back: one level at a time, close only from home
window.__back=function(){
  try{if(window.__navBack&&window.__navBack())return true}catch(e){}
  var t=$('toast');if(t&&t.style.display==='flex'){t.style.display='none';return true}
  if(view!=='home'){show('home');return true}
  return false;
};
syncTz();renderAll();startTick();syncNative();
window.__pq={calc:calc,S:S,fmtTime:fmtTime,hijri:hijri,hijEg:hijEg,HM:HM,jdn:jdn,fromJdn:fromJdn,tzDate:tzDate,get today(){return today},get times(){return times}};
})();
