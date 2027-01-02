/* QRLKM Revenue Control · interfaz 2027. Solo dibuja: todas las cifras llegan ya calculadas de la app (dkModelH / dkModelF). Es el diseño por defecto; ?ui=0 vuelve al clásico en ese dispositivo y ?ui=27 lo recupera. */
(function(root){
'use strict';
const KEY='fbUi27',TK='fbUi27Theme',doc=document;
const q=new URLSearchParams(location.search).get('ui');let on=false;
try{if(q==='27')localStorage.removeItem(KEY);if(q==='0')localStorage.setItem(KEY,'0');on=localStorage.getItem(KEY)!=='0'}catch(e){on=q!=='0'}
if(root.UI27_FORCE)on=true;
const RED=!!(root.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
/* luz automática: día entre el amanecer y la puesta de sol de Marbella, según la hora a la que entra cada usuario. El botón manda hasta que se cierra la pestaña. */
function sol(now){const d=new Date(now),J=Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(d.getFullYear(),0,0))/864e5),g=2*Math.PI/365*(J-1+.5),eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g)),de=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g),la=36.51*Math.PI/180,ha=Math.acos(Math.cos(90.833*Math.PI/180)/(Math.cos(la)*Math.cos(de))-Math.tan(la)*Math.tan(de))*180/Math.PI,z=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()),n=720-4*-4.88-eq;return[z+(n-4*ha)*6e4,z+(n+4*ha)*6e4]}
const auto=now=>{const t=now||Date.now(),[a,b]=sol(t);return t>=a&&t<b?'dia':'noche'};
let man=null;try{man=sessionStorage.getItem(TK)}catch(e){}let th=man||auto();
const VER=(((doc.currentScript||{}).src||'').match(/[?&]v=(\w+)/)||[])[1]||'1';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nf=(v,d)=>Number(v||0).toLocaleString('de-DE',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});
const E=v=>v==null||!isFinite(v)?'—':nf(Math.round(v))+' €',K=v=>Math.abs(v)>=1e6?nf(v/1e6,2)+' M€':Math.abs(v)>=1000?nf(v/1000,Math.abs(v)<10000?1:0)+'k':nf(v);
const Pc=v=>v==null||!isFinite(v)?'':(v>=0?'+':'−')+nf(Math.abs(v)*100,1)+' %',rat=(a,b)=>b&&Math.abs(b)>.5?a/b-1:null;
const SER=['#FFC531','#3FD0C9','#FF8A66','#A99BFF','#7CC4FF','#B5E36B','#F7A8D0','#D9D3C3'];
const DN=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],MN=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const st={M:null,x:null,sea:null,cv:null,f:-1,day:-1,pin:-1,open:-1,hide:{},drag:null,ob:[0,0],three:null,sig:'',lastV:{}};
const $=(s,r)=>(r||doc).querySelector(s),$$=(s,r)=>[...(r||doc).querySelectorAll(s)];

/* ---------- arranque ---------- */
function base(){const s=doc.currentScript||$('script[src*="ui27.js"]');return s&&s.src?s.src.replace(/ui27\.js.*$/,''):''}
const B=base();
function load(src){return new Promise((ok,ko)=>{const s=doc.createElement('script');s.src=src;s.onload=ok;s.onerror=ko;doc.head.appendChild(s)})}
function boot(){if(!root.UI27_INLINE){const l=doc.createElement('link');l.rel='stylesheet';l.href=B+'ui27.css?v='+VER;doc.head.appendChild(l)}
  const go=()=>{applyTheme();if(!$('.u-sky')){const s=doc.createElement('div');s.className='u-sky';s.innerHTML='<i></i><i></i><i></i>';doc.body.prepend(s)}};
  doc.body?go():doc.addEventListener('DOMContentLoaded',go);
  if(!root.UI27_INLINE)setTimeout(()=>load(B+'ui27-vistas.js?v='+VER),0);
  st.three=root.Sea27&&root.THREE?Promise.resolve():load(B+'three.min.js?v=160').then(()=>load(B+'ui27-sea.js?v='+VER))}
function applyTheme(){const b=doc.body;if(!b)return;b.classList.add('ui27');b.dataset.luz=th;const d=th==='noche';b.classList.toggle('mode-dark',d);b.classList.toggle('mode-light',!d);if(st.sea)st.sea.theme(!d)}
function setTheme(t){th=t;man=t;try{sessionStorage.setItem(TK,t)}catch(e){}paintTheme()}

function paintTheme(){applyTheme();if(st.M&&st.host)render(st.host,st.M,st.x);if(root.UI27&&root.UI27.onTheme)root.UI27.onTheme()}
function recheck(){if(man)return;const t=auto();if(t!==th){th=t;paintTheme()}}
/* ---------- utilidades de movimiento ---------- */
function tween(ms,fn,done){if(RED){fn(1);done&&done();return}const t0=performance.now();(function f(t){const k=Math.min(1,Math.max(0,(t-t0)/ms)),e=1-Math.pow(1-k,4);fn(e);k<1?requestAnimationFrame(f):done&&done()})(t0)}
function count(el){ // cuenta desde la cifra anterior hasta la nueva, respetando el formato original del texto
  const txt=el.dataset.v,m=txt.match(/[\d.]+(?:,\d+)?/);if(!m){el.textContent=txt;return}
  const to=parseFloat(m[0].replace(/\./g,'').replace(',','.')),dec=(m[0].split(',')[1]||'').length,k=el.dataset.k,from=st.lastV[k]||0;st.lastV[k]=to;
  tween(1100,e=>{el.textContent=e===1?txt:txt.replace(m[0],nf(from+(to-from)*e,dec))})}
function spot(rt){rt.addEventListener('pointermove',e=>{const g=e.target.closest&&e.target.closest('.g');if(!g)return;const r=g.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;g.style.setProperty('--mx',(x*100).toFixed(1)+'%');g.style.setProperty('--my',(y*100).toFixed(1)+'%');
  if(g.classList.contains('tilt')&&!RED&&e.pointerType==='mouse'){g.style.setProperty('--ry',((x-.5)*9).toFixed(2)+'deg');g.style.setProperty('--rx',((.5-y)*9).toFixed(2)+'deg')}},{passive:true});
  rt.addEventListener('pointerout',e=>{const g=e.target.closest&&e.target.closest('.tilt');if(g&&!g.contains(e.relatedTarget)){g.style.setProperty('--ry','0deg');g.style.setProperty('--rx','0deg')}})}

/* ---------- datos para la escena ---------- */
function seaData(){
  const M=st.M,c=M.cum,x=st.x;
  if(c.kind==='year'){const n=12,real=c.ms.map(m=>m.real||0),gh=c.ms.map(m=>m.proj!=null&&m.real!=null?Math.max(0,m.proj-m.real):0),bud=c.ms.map(m=>m.bud||0);
    return{key:'y'+M.area,n,kind:'year',stacks:[{n:'Real',c:SER[0],v:real}],ghostAbs:c.ms.map(m=>m.proj!=null?m.proj:0),ghost:c.ms.map((m,i)=>m.proj!=null&&gh[i]>0?m.proj:0),plates:bud,level:null,max:Math.max(...real,...bud,...c.ms.map(m=>m.proj||0))}}
  const dim=c.dim,f=st.f,stk=M.daily.stacks.map((s,i)=>{const v=Array(dim).fill(0);M.daily.labels.forEach((d,j)=>{v[d-1]=f<0||f===i?s.v[j]:0});return{n:s.n,c:SER[i%SER.length],v}});
  const gh=Array(dim).fill(0);if(M.pj!=null)for(let d=c.today+1;d<=dim;d++){const a=c.proj[d-1],b=c.proj[d-2];if(a!=null&&b!=null)gh[d-1]=f<0?Math.max(0,a-b):(x.futPart?x.futPart(d,M.daily.stacks[f].n):0)}
  let level=M.daily.line;if(f>=0)level=x.partDay?x.partDay(M.daily.stacks[f].n):0;
  const tot=i=>stk.reduce((s,k)=>s+Math.max(0,k.v[i]),0);let mx=level*1.15;for(let i=0;i<dim;i++)mx=Math.max(mx,tot(i),gh[i]);
  const lo=M.per==='hoy'?c.today:M.per==='sem'?c.today-6:1;
  return{key:'m'+M.area+dim,n:dim,kind:'month',stacks:stk,ghost:gh,ghostC:f>=0?SER[f]:'#ffe9b8',level,max:mx,dim:M.per==='mes'?null:i=>i+1<lo||i+1>c.today,tot}}

/* ---------- piezas ---------- */
function ring(k,i){const R=27,C=2*Math.PI*R*.75,v=k.bar==null?null:Math.min(1,Math.max(0,k.bar)),a=k.mk==null?null:135+270*Math.min(1,Math.max(0,k.mk)),t=a==null?'':`<line x1="36" y1="3" x2="36" y2="15" transform="rotate(${a+90} 36 36)" class="u-mk"/>`;
  return v==null?'':`<svg viewBox="0 0 72 72" class="u-ring" aria-hidden="true"><circle cx="36" cy="36" r="${R}" class="tr" stroke-dasharray="${C} 999" transform="rotate(135 36 36)"/><circle cx="36" cy="36" r="${R}" class="va" style="--c:${C};--o:${C*(1-v)};--d:${i*.07+.25}s" stroke-dasharray="${C} 999" transform="rotate(135 36 36)"/>${t}</svg>`}
function chip(v){return v==null||!isFinite(v)?'':`<span class="u-chip ${v>=0?'up':'dn'}"><svg viewBox="0 0 10 10"><path d="${v>=0?'M5 1.5 9 8H1z':'M5 8.5 1 2h8z'}"/></svg>${Pc(v)}</span>`}
function parts(){const M=st.M,can=st.canF;
  return M.parts.map((p,i)=>{const w=p.full>0?Math.min(100,Math.max(0,p.real/p.full*100)):0,b=p.full>0&&p.sh>0?Math.min(100,p.sh/p.full*100):0,fq=p.full>0&&p.fc!=null&&isFinite(p.fc)?Math.min(100,Math.max(0,(p.real-p.fc)/p.full*100)):0,si=M.daily.stacks.findIndex(s=>s.n===p.n),col=SER[(si<0?i:si)%SER.length];
    return `<div class="u-part${st.open===i?' open':''}" style="--c:${col};--i:${i}"><button class="u-ph" data-part="${i}" aria-expanded="${st.open===i}"><i></i><span>${esc(p.n)}</span><b>${p.f(p.real)}</b><em class="${p.dev==null?'':p.dev>=0?'up':'dn'}">${p.dev==null?'':Pc(p.dev)}</em></button>
    <div class="u-bar"><u style="width:${w}%"></u>${b?`<s style="left:${b}%" title="Budget a la fecha"></s>`:''}${fq?`<s class="f" style="left:${fq}%" title="Forecast a la fecha"></s>`:''}</div>
    <div class="u-more"><div><dl><div><dt>Deberíamos llevar</dt><dd>${p.f(p.sh)}</dd></div><div><dt>vs Forecast</dt><dd class="${p.fc==null||!isFinite(p.fc)?'':p.fc>=0?'up':'dn'}">${p.fc==null||!isFinite(p.fc)?'—':p.fd(p.fc)}</dd></div><div><dt>${esc(p.nl||'Hay que hacer al día')}</dt><dd>${p.need==null?'—':p.f(p.need)}</dd></div>${p.fn!=null?`<div><dt>Al día para Forecast</dt><dd>${p.f(p.fn)}</dd></div>`:''}</dl></div></div></div>`}).join('')}
const split=s=>{const i=String(s).indexOf(' · ');return i<0?[s,'']:[s.slice(0,i),s.slice(i+3)]};

/* ---------- pintado ---------- */
function render(host,M,x){
  st.host=host;st.M=M;st.x=x;const sig=M.area;if(sig!==st.sig){st.f=-1;st.open=0;st.day=st.pin=-1;st.sig=sig}
  const P=x.periods.map(([k,l])=>`<button data-per="${k}" class="${x.per===k?'on':''}" aria-pressed="${x.per===k}">${l}</button>`).join(''),k0=M.kpis[0],yr=M.cum.kind==='year';
  st.canF=!yr&&M.parts.some(p=>M.daily.stacks.length>1&&M.daily.stacks.some(s=>s.n===p.n));
  const old=$('.u27',host),y=host.scrollTop||0;
  const hi=Math.max(0,x.periods.findIndex(p=>p[0]===x.per));
  const html=`<div class="u27${old?' again':''}">
  <section class="u-hero"><div class="u-stage"></div><div class="u-floor" aria-hidden="true"></div>
    <header class="u-top"><div class="u-hi"><strong>${esc(x.greet||M.title)}</strong><span>${esc(M.title)}, ${esc(M.label.replace(' · ',', '))}</span></div>
      <div class="u-ctl"><div class="u-seg g" style="--n:${x.periods.length};--p:${hi}"><span class="u-thumb"></span>${P}</div>
      <button class="u-ic g" data-do="luz" title="${th==='noche'?'Pasar a modo día':'Pasar a modo noche'}" aria-label="${th==='noche'?'Modo día':'Modo noche'}">${th==='noche'?'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg>':'<svg viewBox="0 0 24 24"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/></svg>'}</button>
      <button class="u-btn g" data-do="share">Compartir tarjeta</button></div></header>
    <div class="u-big"><p>${esc(k0.l)}</p><div class="u-num" data-k="hero" data-v="${esc(k0.v)}">${esc(k0.v)}</div><div class="u-sub">${chip(k0.chip)}<span>${esc(k0.s)}</span></div></div>
    <aside class="u-side g"><h2>Por partida</h2><div class="u-parts">${parts()}</div><p class="u-key"><i class="b"></i>Budget <i class="f"></i>Forecast</p></aside>
    <div class="u-wl" aria-hidden="true"><span></span></div><div class="u-tip g" role="status"></div><div class="u-days" aria-hidden="true"></div>
  </section>
  <section class="u-kpis">${M.kpis.slice(1).map((k,i)=>`<article class="g tilt u-k" style="--i:${i}"><div><h3>${esc(k.l)}</h3><div class="u-kv" data-k="k${i}" data-v="${esc(k.v)}">${esc(k.v)}</div></div>${ring(k,i)}<p>${k.chip!=null?chip(k.chip)+' ':''}${String(k.s).split(' · ').map(esc).join('<br>')}</p></article>`).join('')}</section>
  <section class="u-row a"><article class="g u-c"><header><h2>${yr?'El año por meses':'Ritmo acumulado del mes'}</h2><div class="u-leg" data-leg></div></header><div class="u-ch" data-c="cum"></div></article>
    <article class="g u-c"><header><h2>Cada día frente al Budget</h2></header>${calHtml(M.cal)}</article></section>
  <section class="u-row b"><article class="g u-c"><header><h2>Ocupación en libros</h2><small>${M.otb?'próximos 30 días, media '+nf(M.otb.avg*100)+' %':''}</small></header><div class="u-ch" data-c="otb"></div></article>
    ${M.mix?`<article class="g u-c"><header><h2>Reparto de ingresos</h2></header><div class="u-mix" data-c="mix"></div></article>`:`<article class="g u-c"><header><h2>Ocupación diaria</h2></header><div class="u-ch" data-c="occ"></div></article>`}
    <article class="g u-c"><header><h2>Tiempo en Marbella</h2><small>7 días</small></header>${wxHtml(x)}</article></section>
  <section class="u-ins g"><h2>Lectura rápida</h2><ol>${M.insights.map((t,i)=>`<li style="--i:${i}">${t}</li>`).join('')}</ol></section></div>`;
  if(st.cv&&st.cv.parentNode)st.cv.remove();
  host.innerHTML=html;host.scrollTop=y;const u=$('.u27',host);spot(u);bind(u);
  $$('[data-v]',u).forEach(count);charts(true);stage(u);
  if(!old&&!RED)requestAnimationFrame(()=>u.classList.add('in'));else u.classList.add('in');
}
function calHtml(C){let s=['L','M','X','J','V','S','D'].map(d=>`<span class="h">${d}</span>`).join('')+'<span></span>'.repeat(C.first);
  C.days.forEach(d=>{const r=d.r,a=r==null?0:Math.min(1,.28+Math.abs(r)*.9);s+=`<button data-day="${d.d}" class="${r==null?'no':r>=0?'up':'dn'}" style="--a:${a.toFixed(2)};--i:${d.d}" aria-label="Día ${d.d}${r==null?'':', '+Pc(r)+' vs Budget'}"><b>${d.d}</b>${r==null?'':`<small>${r>=0?'+':'−'}${nf(Math.min(999,Math.abs(r)*100))}</small>`}</button>`});
  return `<div class="u-cal">${s}</div><p class="u-note">Porcentaje sobre el Budget del día. Cuanto más intenso el color, más lejos.</p>`}
function wxHtml(x){const f=(x.wx||[]).slice(0,7);if(!f.length)return `<div class="u-empty">${x.wxErr?'Previsión no disponible ahora':'Cargando previsión…'}</div>`;
  const lo=Math.min(...f.map(r=>r.tn)),hi=Math.max(...f.map(r=>r.tx)),sp=(hi-lo)||1;
  return `<div class="u-wx">${f.map((r,i)=>{const d=new Date(r.k+'T12:00:00');return `<div style="--i:${i}"><b>${i?DN[d.getDay()].slice(0,3)+' '+d.getDate():'hoy'}</b><span class="ic">${x.wxIcon(r.wc)}</span><strong>${Math.round(r.tx)}°</strong><div class="t"><u style="top:${((hi-r.tx)/sp*100).toFixed(1)}%;bottom:${((r.tn-lo)/sp*100).toFixed(1)}%"></u></div><em>${Math.round(r.tn)}°</em><small>${r.pr>=.5?nf(r.pr,1)+' mm':'seco'}</small></div>`}).join('')}</div>`}

/* ---------- gráficos ---------- */
const sz=e=>({W:Math.max(260,e.clientWidth),H:Math.max(190,e.clientHeight)});
const nice=v=>{const r=v/4,p=Math.pow(10,Math.floor(Math.log10(r))),f=r/p;return 4*p*(f<=1?1:f<=1.5?1.5:f<=2?2:f<=2.5?2.5:f<=3?3:f<=4?4:f<=5?5:f<=6?6:f<=8?8:10)};
function grid(mx,n,L,R,T,B,W,H,f){let s='';for(let i=0;i<=n;i++){const y=T+(H-T-B)*(1-i/n);s+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" class="gr"/><text x="${L-10}" y="${y+4}" class="ax" text-anchor="end">${f(mx*i/n)}</text>`}return s}
function smooth(p){if(p.length<3)return p.map((a,i)=>(i?'L':'M')+a[0].toFixed(1)+' '+a[1].toFixed(1)).join('');let s='M'+p[0].map(v=>v.toFixed(1)).join(' ');
  const n=p.length,dx=[],m=[],t=[];for(let i=0;i<n-1;i++){dx[i]=p[i+1][0]-p[i][0];m[i]=(p[i+1][1]-p[i][1])/dx[i]}t[0]=m[0];for(let i=1;i<n-1;i++)t[i]=m[i-1]*m[i]<=0?0:2/(1/m[i-1]+1/m[i]);t[n-1]=m[n-2];
  for(let i=0;i<n-1;i++)s+=`C${(p[i][0]+dx[i]/3).toFixed(1)} ${(p[i][1]+t[i]*dx[i]/3).toFixed(1)} ${(p[i+1][0]-dx[i]/3).toFixed(1)} ${(p[i+1][1]-t[i+1]*dx[i]/3).toFixed(1)} ${p[i+1][0].toFixed(1)} ${p[i+1][1].toFixed(1)}`;return s}
const LN=[['real','Real'],['proj','Proyección'],['bud','Budget'],['fc','Forecast']];
function charts(anim){const M=st.M,h=st.host;if(!M||!h)return;
  const lg=$('[data-leg]',h);if(lg){const c=M.cum,has=k=>c.kind==='year'?c.ms.some(m=>m[k]>0):c[k]&&c[k].filter(v=>v!=null).length>1;lg.innerHTML=LN.filter(l=>has(l[0])).map(l=>`<button data-line="${l[0]}" class="${l[0]}${st.hide[l[0]]?' off':''}" aria-pressed="${!st.hide[l[0]]}"><i></i>${l[1]}</button>`).join('')}
  $$('[data-c]',h).forEach(e=>{const k=e.dataset.c;if(k==='cum')cum(e,anim);if(k==='otb')otb(e,anim);if(k==='occ')occ(e,anim);if(k==='mix')mix(e,anim)})}
function cum(e,anim){const c=st.M.cum,{W,H}=sz(e),L=54,R=16,T=18,B=30,sh=k=>!st.hide[k];let s='',mx;
  if(c.kind==='year'){mx=nice(Math.max(1,...c.ms.map(m=>Math.max(m.real||0,m.bud||0,m.fc||0,m.proj||0))));const bw=(W-L-R)/12,Y=v=>T+(H-T-B)*(1-v/mx);s=grid(mx,4,L,R,T,B,W,H,K);
    c.ms.forEach((m,i)=>{const x=L+i*bw,bar=(v,cl,o)=>v>0?`<rect class="${cl} ba" style="--i:${i}" x="${x+bw*.2}" y="${Y(v)}" width="${bw*.6}" height="${H-B-Y(v)}" rx="5"/>`:'';if(sh('proj'))s+=bar(m.proj,'pj');if(sh('real'))s+=bar(m.real,'re');if(sh('bud'))s+=`<line class="l bud" x1="${x+bw*.1}" x2="${x+bw*.9}" y1="${Y(m.bud)}" y2="${Y(m.bud)}"/>`;if(sh('fc')&&m.fc>0)s+=`<line class="l fc" x1="${x+bw*.1}" x2="${x+bw*.9}" y1="${Y(m.fc)}" y2="${Y(m.fc)}"/>`;s+=`<text class="ax" text-anchor="middle" x="${x+bw/2}" y="${H-8}">${MN[i].slice(0,3)}</text><rect class="hit" data-m="${i}" x="${x}" y="0" width="${bw}" height="${H}"/>`});
    e.innerHTML=svg(W,H,s,'Ingresos por mes frente a Budget y Forecast',anim)+'<div class="u-pop g"></div>';
    const pop=$('.u-pop',e);$$('.hit',e).forEach(r=>{r.onpointerenter=()=>{const i=+r.dataset.m,m=c.ms[i];pop.innerHTML=`<b>${MN[i]}</b>${row('real','Real',m.real==null?null:E(m.real))}${row('proj','Proyección',m.proj!=null?E(m.proj):null)}${row('bud','Budget',E(m.bud))}${row('fc','Forecast',m.fc>0?E(m.fc):null)}${m.real!=null?`<p>${Pc(rat(m.real,m.bud))} vs Budget</p>`:''}`;popAt(pop,L+(i+.5)*bw,W)}});e.onpointerleave=()=>pop.classList.remove('on');return}
  const all=['real','bud','fc','proj'].filter(sh).flatMap(k=>c[k]).filter(v=>v!=null);mx=nice(Math.max(1,...all));const X=d=>L+(W-L-R)*(d-1)/(c.dim-1),Y=v=>T+(H-T-B)*(1-v/mx),pts=k=>c[k].map((v,i)=>v==null?null:[X(i+1),Y(v)]).filter(Boolean);
  s=grid(mx,4,L,R,T,B,W,H,K);[1,5,10,15,20,25,c.dim].forEach(d=>s+=`<text class="ax" text-anchor="middle" x="${X(d)}" y="${H-8}">${d}</text>`);
  const re=pts('real');s+='<defs><linearGradient id="u-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC531" stop-opacity=".42"/><stop offset="1" stop-color="#FFC531" stop-opacity="0"/></linearGradient></defs>';
  if(sh('bud')){const b=pts('bud');s+=`<path class="l bud" d="${smooth(b)}"/>`}if(sh('fc')&&pts('fc').length)s+=`<path class="l fc" d="${smooth(pts('fc'))}"/>`;if(sh('proj')&&pts('proj').length>1)s+=`<path class="l proj" d="${smooth(pts('proj'))}"/>`;
  if(sh('real')&&re.length){const d=smooth(re);s+=`<path class="ar" d="${d}L${re[re.length-1][0]} ${H-B}L${re[0][0]} ${H-B}Z" fill="url(#u-a)"/><path class="l gl" pathLength="1" d="${d}"/><path class="l real" pathLength="1" d="${d}"/><circle class="pulse" cx="${re[re.length-1][0]}" cy="${re[re.length-1][1]}" r="5"/><circle class="dot" cx="${re[re.length-1][0]}" cy="${re[re.length-1][1]}" r="5"/>`}
  s+=`<g class="cross"><line y1="${T}" y2="${H-B}"/>${LN.map(l=>`<circle r="4.5" class="c-${l[0]}"/>`).join('')}</g>`;
  e.innerHTML=svg(W,H,s,'Ingresos acumulados del mes frente a Budget y Forecast',anim)+'<div class="u-pop g"></div>';
  st.cross=d=>{const g=$('.cross',e),pop=$('.u-pop',e);if(!g)return;if(d<1||d>c.dim){g.classList.remove('on');pop.classList.remove('on');return}
    g.classList.add('on');g.firstChild.setAttribute('x1',X(d));g.firstChild.setAttribute('x2',X(d));LN.forEach(l=>{const v=c[l[0]][d-1],o=$('.c-'+l[0],g);o.style.display=v==null||st.hide[l[0]]?'none':'';if(v!=null){o.setAttribute('cx',X(d));o.setAttribute('cy',Y(v))}});
    const r=c.real[d-1],p=c.proj[d-1],b=c.bud[d-1],v=r!=null?r:p;pop.innerHTML=`<b>Hasta el día ${d}</b>${row('real','Real',r==null?null:E(r))}${row('proj','Proyección',r==null&&p!=null?E(p):null)}${row('bud','Budget',E(b))}${row('fc','Forecast',c.fc[d-1]!=null?E(c.fc[d-1]):null)}${v!=null?`<p class="${v>=b?'up':'dn'}">${v>=b?'+':'−'}${E(Math.abs(v-b))} vs Budget</p>`:''}`;popAt(pop,X(d),W)};
  e.onpointermove=ev=>{const r=e.getBoundingClientRect(),d=Math.round(1+(ev.clientX-r.left-L)/(W-L-R)*(c.dim-1));setDay(Math.max(1,Math.min(c.dim,d)),'cum')};e.onpointerleave=()=>setDay(-1,'cum')}
const svg=(W,H,s,t,a)=>`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${t}" class="${a?'an':''}">${s}</svg>`;
const row=(k,l,v)=>v==null?'':`<div><i class="${k}"></i><span>${l}</span><em>${v}</em></div>`;
function popAt(p,x,W){p.classList.add('on');const w=p.offsetWidth;p.style.transform=`translate(${Math.round(x+18+w>W?x-18-w:x+18)}px,0)`}
function otb(e,anim){const O=st.M.otb;if(!O){e.innerHTML='<div class="u-empty">Sin ocupación en libros cargada</div>';return}
  const {W,H}=sz(e),L=44,R=6,T=14,B=30,n=O.rows.length,bw=(W-L-R)/n,Y=v=>T+(H-T-B)*(1-Math.min(1,v));let s=grid(1,4,L,R,T,B,W,H,v=>nf(v*100)+'%');
  s+='<defs><linearGradient id="u-o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FF0E6"/><stop offset="1" stop-color="#1E8F98"/></linearGradient><linearGradient id="u-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE08A"/><stop offset="1" stop-color="#E08A1E"/></linearGradient></defs>';
  O.rows.forEach((r,i)=>{const we=r.dow===5||r.dow===6,x=L+i*bw;s+=`<rect class="ba" style="--i:${i}" x="${x+bw*.16}" y="${Y(r.occ)}" width="${bw*.68}" height="${H-B-Y(r.occ)}" rx="${Math.min(6,bw*.3)}" fill="url(#${we?'u-w':'u-o'})"/>${i%5===0?`<text class="ax" text-anchor="middle" x="${x+bw/2}" y="${H-8}">${r.d}</text>`:''}<rect class="hit" data-i="${i}" x="${x}" y="0" width="${bw}" height="${H}"/>`});
  e.innerHTML=svg(W,H,s,'Ocupación en libros de los próximos 30 días',anim)+'<div class="u-pop g"></div>';const pop=$('.u-pop',e);
  $$('.hit',e).forEach(h=>h.onpointerenter=()=>{const r=O.rows[+h.dataset.i],d=new Date(r.k+'T12:00:00');pop.innerHTML=`<b>${DN[d.getDay()]} ${d.getDate()} de ${MN[d.getMonth()]}</b><div><span>Ocupación</span><em>${nf(r.occ*100,1)} %</em></div>${r.dow===5||r.dow===6?'<p>Fin de semana</p>':''}`;popAt(pop,L+(+h.dataset.i+.5)*bw,W)});e.onpointerleave=()=>pop.classList.remove('on')}
function occ(e,anim){const O=st.M.occ;if(!O||!O.pts.length){e.innerHTML='<div class="u-empty">Sin datos</div>';return}const {W,H}=sz(e),L=44,R=10,T=14,B=30,n=O.pts.length,X=i=>L+(W-L-R)*i/Math.max(1,n-1),Y=v=>T+(H-T-B)*(1-Math.min(1,v)),p=O.pts.map((a,i)=>[X(i),Y(a.v)]),d=smooth(p);
  let s=grid(1,4,L,R,T,B,W,H,v=>nf(v*100)+'%')+`<defs><linearGradient id="u-oc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3FD0C9" stop-opacity=".45"/><stop offset="1" stop-color="#3FD0C9" stop-opacity="0"/></linearGradient></defs><path class="ar" d="${d}L${X(n-1)} ${H-B}L${L} ${H-B}Z" fill="url(#u-oc)"/><path class="l occ" pathLength="1" d="${d}"/>${O.bud?`<line class="l bud" x1="${L}" x2="${W-R}" y1="${Y(O.bud)}" y2="${Y(O.bud)}"/><text class="ax" x="${W-R}" y="${Y(O.bud)-7}" text-anchor="end">Budget ${nf(O.bud*100)} %</text>`:''}`;
  O.pts.forEach((a,i)=>{if(i%5===0)s+=`<text class="ax" text-anchor="middle" x="${X(i)}" y="${H-8}">${a.d}</text>`});e.innerHTML=svg(W,H,s+'<g class="cross"><circle r="5" class="c-proj"/></g>','Ocupación diaria del mes',anim)+'<div class="u-pop g"></div>';const pop=$('.u-pop',e),c=$('.cross',e);
  e.onpointermove=ev=>{const r=e.getBoundingClientRect(),i=Math.max(0,Math.min(n-1,Math.round((ev.clientX-r.left-L)/(W-L-R)*(n-1))));c.classList.add('on');c.firstChild.setAttribute('cx',X(i));c.firstChild.setAttribute('cy',Y(O.pts[i].v));pop.innerHTML=`<b>Día ${O.pts[i].d}</b><div><span>Ocupación</span><em>${nf(O.pts[i].v*100,1)} %</em></div>`;popAt(pop,X(i),W)};e.onpointerleave=()=>{pop.classList.remove('on');c.classList.remove('on')}}
function mix(e,anim){const m=st.M.mix,tot=m.reduce((s,x)=>s+x.v,0);if(!(tot>0)){e.innerHTML='<div class="u-empty">Sin datos</div>';return}
  const R=76,C=2*Math.PI*R,sc=st.M.daily.stacks;let a=0,s='';const col=(x,i)=>SER[Math.max(0,sc.findIndex(k=>k.n===x.n))%SER.length];
  m.forEach((x,i)=>{const f=x.v/tot,g=m.length>1?Math.min(4,f*C*.3):0;s+=`<circle data-s="${i}" cx="100" cy="100" r="${R}" stroke="${col(x,i)}" stroke-dasharray="${Math.max(.5,f*C-g)} ${C}" style="--o:${-a*C};--i:${i}" stroke-dashoffset="${-a*C}"/>`;a+=f});
  e.innerHTML=`<div class="do"><svg viewBox="0 0 200 200" class="${anim?'an':''}" role="img" aria-label="Reparto de ingresos"><g transform="rotate(-90 100 100)">${s}</g></svg><div class="ce"><b></b><span></span></div></div><ul>${m.map((x,i)=>`<li data-s="${i}" style="--c:${col(x,i)}"><i></i><span>${esc(x.n)}</span><em>${E(x.v)}</em><b>${nf(x.v/tot*100)} %</b></li>`).join('')}</ul>`;
  const ce=$('.ce',e),show=i=>{ce.innerHTML=i<0?`<b>${K(tot)}</b><span>Total</span>`:`<b>${nf(m[i].v/tot*100,1)} %</b><span>${esc(m[i].n)}</span>`;$$('[data-s]',e).forEach(n=>n.classList.toggle('fade',i>=0&&+n.dataset.s!==i))};show(-1);
  $$('[data-s]',e).forEach(n=>{n.onpointerenter=()=>show(+n.dataset.s);n.onpointerleave=()=>show(-1)})}

/* ---------- día activo: escena, curva y calendario a la vez ---------- */
function setDay(d,from){if(st.pin>0&&d<0)d=st.pin;if(d===st.day&&from!=='force')return;st.day=d;const yr=st.M.cum.kind==='year';
  if(st.sea&&!yr||from==='sea'||from==='force'){st.sea&&st.sea.hover(d>0?d-1:-1)}
  if(!yr&&st.cross)st.cross(d);
  $$('.u-cal [data-day]',st.host).forEach(b=>b.classList.toggle('on',+b.dataset.day===d));tip(d);$$('.u-days span',st.host).forEach((s,i)=>s.classList.toggle('on',i+1===d))}
function tip(d){const t=$('.u-tip',st.host);if(!t)return;const D=st.sd;if(!(d>0)||!D||!st.sea){t.classList.remove('on');return}
  const M=st.M,i=d-1;let h;
  if(D.kind==='year'){const m=M.cum.ms[i];h=`<b>${MN[i]}</b><strong>${E(m.real!=null?m.real:m.fc||m.bud)}</strong><p>${m.real!=null?Pc(rat(m.real,m.bud))+' vs Budget':'Mes sin empezar: '+(m.fc>0?'Forecast':'Budget')}</p>`}
  else{const L=st.x.ymd||{},dt=new Date(L.y,L.m-1,d),r=M.cal.days[i]&&M.cal.days[i].r,past=i<M.cum.today,f=st.f,tot=past?D.stacks.reduce((s,k)=>s+k.v[i],0):D.ghost[i],rr=f<0?r:(past?rat(tot,D.level):null);
    h=`<b>${DN[dt.getDay()]} ${d}</b><strong>${E(tot)}</strong>${past?(f<0?D.stacks.filter(k=>Math.abs(k.v[i])>.5).map(k=>`<div><i style="background:${k.c}"></i><span>${esc(k.n)}</span><em>${E(k.v[i])}</em></div>`).join(''):`<div><i style="background:${SER[f]}"></i><span>${esc(D.stacks[f].n)}</span></div>`):'<div><span>Previsto por el motor</span></div>'}${rr!=null?`<p class="${rr>=0?'up':'dn'}">${Pc(rr)} vs Budget del día</p>`:''}`}
  t.innerHTML=h;t.classList.add('on');tipPos()}
function tipPos(){const t=$('.u-tip',st.host);if(!t||!t.classList.contains('on')||!(st.day>0)||!st.sea)return;const p=st.sea.top(st.day-1),w=t.offsetWidth,h=t.offsetHeight,W=st.sea.S.w,mxX=W-st.padR-w-10;let x=p.x+20;if(x>mxX)x=p.x-w-20;const y=Math.max(st.narrow?8:96,Math.min(p.y-h*.35,st.sea.S.h-h-46));t.style.transform=`translate(${Math.round(Math.max(8,x))}px,${Math.round(y)}px)`}
function onFrame(s){const h=st.host;if(!h)return;const wl=$('.u-wl',h);if(wl){const D=st.sd,l=s.level();if(D&&D.level!=null&&D.level>0){wl.style.opacity=1;wl.style.transform=`translate(0,${Math.round(l.y)}px)`}else wl.style.opacity=0}
  const ds=$('.u-days',h);if(ds)for(let i=0;i<ds.children.length;i++){const p=s.base(i);ds.children[i].style.transform=`translate(-50%,0) translate(${p.x.toFixed(1)}px,${(p.y+10).toFixed(1)}px)`}tipPos()}

/* ---------- escena ---------- */
function stage(u){const sg=$('.u-stage',u);
  const go=()=>{if(!sg.isConnected)return;if(!st.cv){st.cv=doc.createElement('canvas');st.cv.setAttribute('aria-label','Ingresos de cada día en columnas; el nivel del agua es el Budget diario');st.cv.setAttribute('role','img');sg.appendChild(st.cv);
      try{st.sea=root.Sea27(st.cv,{reduced:RED,onFrame});st.sea.theme(th!=='noche')}catch(e){console.warn('ui27 3D',e);st.cv.remove();st.cv=null;st.sea=null;u.classList.add('no3d');flat(u);return}}
    else sg.appendChild(st.cv);
    feed(u);if(st.io)st.io.disconnect();if(root.IntersectionObserver){st.io=new IntersectionObserver(a=>st.sea&&st.sea.visible(a[a.length-1].isIntersecting));st.io.observe(sg)}};
  (st.three||Promise.reject()).then(go).catch(e=>{console.warn('ui27',e);u.classList.add('no3d');flat(u)})}
function lay(){const u=$('.u27',st.host);if(!u||!st.sea)return;const W=$('.u-stage',u).clientWidth,sd=$('.u-side',u);st.narrow=W<900;st.padR=st.narrow?0:sd.offsetWidth+34;const fr=(W-st.padR)/W;st.sea.S.portrait=st.narrow;u.style.setProperty('--pr',st.padR+'px');const sy=$('.u-stage',u).offsetTop+'px';['.u-wl','.u-days','.u-tip'].forEach(k=>{$(k,u).style.top=sy});st.sea.layout(fr*(st.narrow?.98:.985),-(1-fr),st.narrow?.1:.19,st.narrow?9:20)}
function feed(u){st.sd=seaData();const ds=$('.u-days',u),yr=st.sd.kind==='year';ds.innerHTML=Array.from({length:st.sd.n},(_,i)=>`<span class="${!yr&&i%5!==0&&i!==st.sd.n-1?'mi':''}">${yr?MN[i].slice(0,3):i+1}</span>`).join('');
  const wl=$('.u-wl span',u);if(wl&&st.sd.level)wl.innerHTML=`Budget al día <b>${E(st.sd.level)}</b>`;lay();st.sea.set(st.sd)}
function flat(u){st.sd=seaData();const D=st.sd,e=$('.u-stage',u),W=e.clientWidth,H=e.clientHeight,pr=W<900?0:380,bw=(W-pr-40)/D.n,Y=v=>H-50-(H-230)*v/D.max;let s='';for(let i=0;i<D.n;i++){let a=0;D.stacks.forEach(k=>{const v=Math.max(0,k.v[i]);s+=`<rect x="${20+i*bw+bw*.15}" y="${Y(a+v)}" width="${bw*.7}" height="${Y(a)-Y(a+v)}" rx="3" fill="${k.c}"/>`;a+=v})}if(D.level)s+=`<rect x="0" y="${Y(D.level)}" width="${W}" height="${H-Y(D.level)}" fill="#2b8996" opacity=".4"/>`;e.innerHTML=svg(W,H,s,'Ingresos diarios',false)}

/* ---------- interacción ---------- */
function bind(u){
  u.addEventListener('click',e=>{const t=e.target.closest('[data-per],[data-do],[data-part],[data-line],[data-day]');if(!t)return;const d=t.dataset;
    if(d.per){const sg=$('.u-seg',u);sg.style.setProperty('--p',[...sg.querySelectorAll('button')].indexOf(t));setTimeout(()=>st.x.setPer(d.per),RED?0:140)}
    else if(d.do==='share')st.x.share();else if(d.do==='luz')setTheme(th==='noche'?'dia':'noche');
    else if(d.line){st.hide[d.line]=!st.hide[d.line];charts(false)}
    else if(d.day){const n=+d.day;st.pin=st.pin===n?-1:n;st.sea&&st.sea.pin(st.pin-1);setDay(n,'force')}
    else if(d.part){const i=+d.part,M=st.M,si=M.daily.stacks.findIndex(s=>s.n===M.parts[i].n);
      if(st.canF&&si>=0){if(st.f===si){st.f=-1}else{st.f=si;st.open=i}}else st.open=st.open===i?-1:i;
      $$('.u-part',u).forEach((p,j)=>{p.classList.toggle('open',j===st.open);p.classList.toggle('sel',st.f>=0&&M.daily.stacks[st.f].n===M.parts[j].n);p.classList.toggle('fade',st.f>=0&&M.daily.stacks[st.f].n!==M.parts[j].n);p.firstElementChild.setAttribute('aria-expanded',j===st.open)});
      if(st.canF&&st.sea)feed(u)}});
  $$('.u-cal [data-day]',u).forEach(b=>{b.onpointerenter=()=>setDay(+b.dataset.day,'cal')});const cal=$('.u-cal',u);if(cal)cal.onpointerleave=()=>setDay(-1,'cal');
  const h=$('.u-hero',u),inS=e=>!e.target.closest('.u-side,.u-top,.u-tip');
  h.addEventListener('pointermove',e=>{if(!st.sea)return;const r=h.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    if(st.drag){st.ob=[st.drag.o[0]-(e.clientX-st.drag.x)/r.width*1.9,st.drag.o[1]+(st.narrow?0:(e.clientY-st.drag.y)/r.height*1.6)];if(Math.abs(e.clientX-st.drag.x)>5)st.drag.mv=1;st.sea.orbit(...st.ob);return}
    if(e.pointerType==='mouse'&&!RED)st.sea.orbit(st.ob[0]+(x/r.width-.5)*-.16,st.ob[1]+(y/r.height-.5)*.14);
    if(!inS(e)){setDay(-1,'sea');return}const sr=$('.u-stage',u).getBoundingClientRect(),i=e.clientY>sr.top+sr.height*.2&&e.clientY<sr.bottom?st.sea.pick(x):-1;setDay(i<0?-1:i+1,'sea')});
  h.addEventListener('pointerdown',e=>{if(!st.sea||!inS(e)||e.target.closest('button'))return;st.drag={x:e.clientX,y:e.clientY,o:st.ob.slice(),mv:0}});
  const up=e=>{if(!st.drag)return;const m=st.drag.mv;st.drag=null;if(!m&&e.type==='pointerup'&&inS(e)){const r=h.getBoundingClientRect(),i=st.sea.pick(e.clientX-r.left);st.pin=i<0||st.pin===i+1?-1:i+1;st.sea.pin(st.pin-1);setDay(i<0?-1:i+1,'force')}};
  h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up);h.addEventListener('pointerleave',e=>{up(e);setDay(-1,'sea');st.sea&&st.sea.orbit(...st.ob)});h.addEventListener('dblclick',e=>{if(inS(e)){st.ob=[0,0];st.sea&&st.sea.orbit(0,0)}});
}
doc.addEventListener('keydown',e=>{if(!on||!st.M||!st.host||!$('.u27',st.host)||!st.host.offsetParent||/INPUT|SELECT|TEXTAREA/.test((e.target||{}).tagName))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){const n=st.sd?st.sd.n:31,c=st.day>0?st.day:st.M.cum.today||1,d=Math.max(1,Math.min(n,c+(e.key==='ArrowRight'?1:-1)));st.pin=d;st.sea&&st.sea.pin(d-1);setDay(d,'force');e.preventDefault()}else if(e.key==='Escape'&&st.pin>0){st.pin=-1;st.sea&&st.sea.pin(-1);setDay(-1,'force')}});
doc.addEventListener('visibilitychange',()=>{if(!doc.hidden){recheck();st.sea&&st.sea.wake()}});
let rz;root.addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(on&&st.M&&st.host&&$('.u27',st.host)&&st.host.offsetParent){charts(false);lay()}},140)});
if(on){boot();setInterval(recheck,6e4)}
/* acceso a la prueba: de momento, solo para el propietario */
(function w(n){const X=root.__GX,t=$('.sbTools');if(X&&t){if(X.IS_OWNER&&!$('#ui27Sw')){const b=doc.createElement('button');b.id='ui27Sw';b.className='sbBtn';b.textContent=on?'Volver al diseño clásico':'Usar diseño 2027';b.onclick=()=>{try{on?localStorage.setItem(KEY,'0'):localStorage.removeItem(KEY)}catch(e){}location.href=location.pathname+(on?'?ui=0':'?ui=27')};t.appendChild(b)}}else if(n<400)setTimeout(()=>w(n+1),500)})(0);
root.UI27={k:{nf,E,K,Pc,esc,rat,smooth,nice,chip,count,spot,RED,SER},auto,sol,on,render,applyTheme,setTheme,SER,get theme(){return th},_st:st};
})(window);
