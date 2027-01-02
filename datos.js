/* Estado de datos · QRLKM Revenue Control
   Cuadro semanal: qué archivos están cargados, cuándo, y cuáles faltan o están caducados.
   Solo lee window.__HOT (datos del hotel ya descifrados); no escribe nada. */
(function(){
'use strict';
const DAY=864e5,esc=s=>String(s==null?'':s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const pd=s=>{if(!s)return null;const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s));return m?Date.UTC(+m[1],+m[2]-1,+m[3],12):null};
const today=()=>{const n=new Date();return Date.UTC(n.getFullYear(),n.getMonth(),n.getDate(),12)};
const age=s=>{const t=pd(s);return t==null?null:Math.round((today()-t)/DAY)};
const fd=s=>{const t=pd(s);if(t==null)return '—';const d=new Date(t);return String(d.getUTCDate()).padStart(2,'0')+'/'+String(d.getUTCMonth()+1).padStart(2,'0')+'/'+d.getUTCFullYear()};
const hh=s=>{const d=new Date(s);return isNaN(d)?'':String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const MN=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const H=()=>window.__HOT||null;
const lastLoad=re=>{const L=(H()&&H().loads)||[];for(let i=L.length-1;i>=0;i--)if(re.test(L[i].what||''))return L[i];return null};
// regla: ok si edad<=ok, aviso si <=warn, falta/caducado si mas
const rate=(a,ok,warn)=>a==null?'ko':a<=ok?'ok':a<=warn?'warn':'ko';
let histUpd=null,histTried=false;
async function histInfo(){
  if(histTried)return histUpd;histTried=true;
  try{const r=await fetch('hist.enc.json?t='+Date.now(),{cache:'no-store'});if(r.ok){const j=await r.json();histUpd=j.updated||null}}catch(e){}
  return histUpd;
}
function sources(){
  const h=H(),R=(h&&h.ref)||{},out=[];
  if(!h)return out;
  // 1 Revenue Flash (diario)
  let lf=null;Object.keys(h.days||{}).forEach(k=>{const d=h.days[k];if(d&&!d.est&&d.rr>0&&(!lf||k>lf))lf=k});
  let a=age(lf);const ll=lastLoad(/^Flash/);
  out.push({n:'Revenue Flash (PDF)',q:'Ocupación y facturación diaria de habitaciones y F&B',cad:'Diario',last:lf,a,st:rate(a,1,3),ll,
    hint:a!=null&&a>1?'Falta cargar desde el '+fd(new Date(pd(lf)+DAY).toISOString()):''});
  // 2 OTB Opera
  const o=h.otb&&h.otb.length?h.otb[h.otb.length-1].asof:null;a=age(o);
  out.push({n:'Ocupación Opera · OTB (PDF)',q:'Foto de reservas en libros por noche de estancia',cad:'Semanal',last:o,a,st:rate(a,7,10),ll:lastLoad(/^OTB/),hint:h.otb?h.otb.length+' fotos guardadas':''});
  // 3 PickUp
  const pu=h.pu&&h.pu.asof||null;a=age(pu);
  out.push({n:'PickUp de Revenue (Excel)',q:'Evolución de reservas por mes y año para medir pickup',cad:'Semanal',last:pu,a,st:rate(a,7,10),ll:lastLoad(/^PickUp/),hint:h.pu&&h.pu.years?'Años: '+Object.keys(h.pu.years).join(', '):''});
  // 4 Group Pace
  const G=R.gp,gl=G&&(G.upd||G.asof)||null;a=age(gl);
  out.push({n:'Group Pace (Excel)',q:'Grupos en libros por mes: habitaciones, banqueting, salas',cad:'Cuando cambie (aviso a los 14 días)',last:G?(G.upd||G.asof):null,a,st:G?rate(a,14,21):'ko',ll:lastLoad(/Group Pace/),
    hint:G?'Group Pace '+G.year+(G.asof?' · fecha de control '+fd(G.asof):''):'No hay Group Pace cargado: los banquetes parten solo del histórico'});
  // 5 Calendario de eventos
  const E=R.ev;a=age(E&&E.upd);let st=E?rate(a,7,10):'ko',hint='No hay calendario de eventos cargado';
  if(E){hint='Cubre '+fd(E.from)+' → '+fd(E.to);const ahead=Math.round((pd(E.to)-today())/DAY);if(ahead<0){hint+=' · ya terminó: no cubre los próximos días';st='ko'}else if(ahead<45){hint+=' · termina en '+ahead+' días';if(st==='ok')st='warn'}}
  out.push({n:'Calendario de eventos (Excel)',q:'Eventos con estado Definite/Tentative/Prospect, pax y sala',cad:'Semanal',last:E?E.upd:null,a,st,ll:lastLoad(/Eventos/),hint});
  // GRC Opera (grupos de habitaciones, bruto: lo fiable es el pipeline en Prospect)
  const GR=h.grc;a=age(GR&&GR.asof);let pr=0;if(GR)GR.groups.forEach(x=>{if(x.s==='P')pr+=x.rn});
  out.push({n:'GRC de Opera (Excel)',q:'Grupos de habitaciones por día. Definite/Tentative son brutos: para eso, PickUp',cad:'Semanal',last:GR?GR.asof:null,a,st:GR?rate(a,7,10):'ko',ll:lastLoad(/^GRC/),hint:GR?GR.groups.length+' grupos · pipeline en Prospect: '+Math.round(pr).toLocaleString('es-ES')+' noches':'No hay GRC cargado'});
  // Rooms Flash (diario): revenue de habitaciones por segmento de mercado
  const RF=h.rf&&h.rf.last,rfd=RF?RF.d:null;a=age(rfd);
  out.push({n:'Rooms Flash (PDF)',q:'Revenue de habitaciones por segmento de mercado, hoy y acumulado, frente a Budget y año anterior',cad:'Diario',last:rfd,a,st:rate(a,1,3),ll:lastLoad(/^Rooms Flash/),
    hint:RF?(h.rf.days?Object.keys(h.rf.days).length+' días guardados':''):'Sin cargar todavía',cuadre:true});
  // Weekly Revenue Report (Excel semanal de Revenue): cierre del mes anterior y forecast del mes en curso por segmento
  const WKH=h.wk&&h.wk.asof?h.wk:null;a=age(WKH&&WKH.asof);
  out.push({n:'Weekly Revenue Report (Excel)',q:'Por segmento de mercado: cierre del mes anterior frente a su Locked Forecast, y del OTB al Locked FC del mes en curso, con año pasado',cad:'Semanal (una hoja nueva cada semana)',last:WKH?WKH.asof:null,a,st:WKH?rate(a,8,12):'ko',ll:lastLoad(/^Weekly/),
    hint:WKH?('Hoja '+WKH.sheet+(WKH.hist?' · '+WKH.hist.length+' semanas guardadas':'')):'Sin cargar todavía'});
  // Reservation Summary: noches futuras con adultos y niños
  const RS=h.rs&&h.rs.asof?h.rs:null;a=age(RS&&RS.asof);
  out.push({n:'Reservation Summary (PDF)',q:'Noche a noche hasta fin del año siguiente: ocupación, adultos y niños, revenue',cad:'Cada 2-3 días (semanal como máximo)',last:RS?RS.asof:null,a,st:RS?rate(a,3,7):'ko',ll:lastLoad(/^Reservation Summary/),
    hint:RS?(RS.snaps?RS.snaps.length+' fotos guardadas':''):'Sin cargar todavía'});
  // Monthly STAR: se carga una vez al mes, entre el día 20 y el 25
  const SR=h.star&&h.star.last?h.star:null,nw=new Date(),dm=nw.getDate(),mk=(y,m)=>y+'-'+String(m).padStart(2,'0'),pv=new Date(nw.getFullYear(),nw.getMonth()-1,1),pv2=new Date(nw.getFullYear(),nw.getMonth()-2,1);
  const needK=mk(pv.getFullYear(),pv.getMonth()+1),prevK=mk(pv2.getFullYear(),pv2.getMonth()+1);let stS='ko',hintS='Sin cargar todavía';
  if(SR){const L=SR.last;stS=L>=needK?'ok':L===prevK?(dm>=26?'ko':dm>=20?'warn':'ok'):'ko';
    hintS='Informe de '+MN[+L.slice(5)-1]+' '+L.slice(0,4)+(L<needK?(' · falta el de '+MN[pv.getMonth()]+(dm<20?' (disponible hacia el 20-25)':'')):'')}
  const sm=SR&&SR.months[SR.last];
  out.push({n:'Monthly STAR (Excel)',q:'Performance Set y 5* nuevos (y Group y PGI): ocupación, ADR y RevPAR por día de la semana y segmento',cad:'Mensual (entre el 20 y el 25)',last:sm?sm.upd:null,a:sm?age(sm.upd):null,st:stS,ll:lastLoad(/^STAR/),hint:hintS});
  // 6 Budget
  const B=R.b27;
  out.push({n:'Budget'+(B?' '+B.year:'')+' (Excel)',q:'Referencia presupuestaria por mes',cad:'Una vez al año',last:B?B.upd:null,a:age(B&&B.upd),st:B?'ok':'warn',ll:lastLoad(/^Budget/),hint:B?'':'Sin cargar'});
  // 7 Forecast
  const FC=R.fc26;
  out.push({n:'Forecast'+(FC&&FC.label?' ('+FC.label+')':'')+' (Excel P&L)',q:'Forecast oficial de IHG por mes: Rooms, F&B y venues; única referencia de forecast en la app',cad:'Mensual (cada vez que Revenue lo actualice)',last:FC?FC.upd:null,a:age(FC&&FC.upd),st:FC?'ok':'warn',ll:lastLoad(/^Forecast/),hint:FC?('Meses: '+Object.keys(FC.months||{}).map(Number).sort((a,b)=>a-b).map(m=>MN[m-1].slice(0,3)).join(', ')):'Sin cargar'});
  return out;
}
function glRow(){
  // cierre mensual GL INCOME + Micros: el histórico se regenera fuera de la app
  const n=new Date(),dayOfMonth=n.getDate(),prev=new Date(n.getFullYear(),n.getMonth()-1,1);
  let st='ok',hint='';const upd=histUpd,a=age(upd);
  const need=new Date(n.getFullYear(),n.getMonth(),1); // debe haberse actualizado ya este mes (con el cierre del anterior)
  const upT=pd(upd);
  if(upT==null){st='ko';hint='No se ha podido leer hist.enc.json'}
  else if(upT<Date.UTC(need.getFullYear(),need.getMonth(),1)){
    if(dayOfMonth>=10){st='ko';hint='Falta el cierre de '+MN[prev.getMonth()]+' '+prev.getFullYear()+' (GL INCOME + informe diario de Micros)'}
    else{st='warn';hint='Toca cargar el cierre de '+MN[prev.getMonth()]+' cuando Contabilidad lo publique (hacia el día 10)'}
  }
  return{n:'Histórico GL INCOME + Micros',q:'Cierre mensual contable y ventas diarias por venue (alimenta el motor v2)',cad:'Mensual (hacia el día 10)',last:upd,a,st,ll:null,hint,manual:true};
}

// ---- Control de cifras: coherencia entre fuentes (no solo frescura) ----
// crit = bloquea «Publicar para todos»; warn = solo avisa
function audit(){
  const out=[],h=H(),R=h&&h.ref,F=R&&R.fc26,add=(lv,t,d,ok)=>out.push({lv,t,d,ok});
  if(!h)return out;
  const f0=m=>F&&F.months&&F.months[m]&&F.months[m].f;
  const ms=F?Object.keys(F.months||{}).map(Number).sort((a,b)=>a-b):[];
  if(!F){add('warn','Forecast único','No hay Excel de forecast cargado: se usa la referencia anterior.',false);return out}
  add('warn','Forecast único',"Fuente: Excel P&L '"+esc(F.label||'')+"' · meses "+ms.map(m=>MN[m-1].slice(0,3)).join(', '),true);
  // 1 coherencia interna del Excel
  const bad=(F.chk&&F.chk.fbv||[]).filter(x=>!x.ok);
  add('crit','F&B del forecast = suma de venues',bad.length?'No cuadra en '+bad.map(x=>MN[x.m-1]+' ('+Math.round(x.fb)+' vs '+Math.round(x.sv)+')').join(', '):'Cuadra en todos los meses del archivo',!bad.length);
  if(F.chk&&F.chk.tp!=null)add('warn','Suma de meses = Total Period',F.chk.tp?'Cuadra':'La suma de los meses no coincide con el bloque Total Period',!!F.chk.tp);
  // 2 el forecast que usa el hotel es el del Excel
  const fa=R.forecast26,dif=[];
  if(fa)ms.forEach(m=>{const f=f0(m),i=m-1;if(!f||!fa.rooms)return;
    [['rooms','rev'],['fb','fb'],['total','tot']].forEach(([a,b])=>{if(fa[a]&&f[b]!=null&&Math.abs((fa[a][i]||0)-f[b])>=2)dif.push(MN[m-1].slice(0,3)+' '+a)})});
  add('crit','Hotel usa el forecast del Excel',dif.length?'Difieren: '+dif.join(', '):'Habitaciones, F&B y total coinciden con el archivo',!dif.length);
  let lab='';try{lab=HCMP.forecast26}catch(e){}
  if(lab)add('warn','Etiqueta del forecast',lab.indexOf(F.label||'~')>=0?'Coincide: '+esc(lab):'Dice «'+esc(lab)+"» y el archivo es '"+esc(F.label||'')+"'",lab.indexOf(F.label||'~')>=0);
  // 3 Budget distinto de Forecast
  const bu=R.budget26,same=[];
  if(bu&&bu.total&&fa&&fa.total)ms.forEach(m=>{const i=m-1;if(Math.abs((bu.total[i]||0)-(fa.total[i]||0))<1&&(bu.total[i]||0)>0)same.push(MN[m-1].slice(0,3))});
  add('warn','Budget ≠ Forecast',same.length?'Idénticos en '+same.join(', ')+': revisa que el Budget no se haya pisado':'Son cifras distintas en todos los meses',!same.length);
  // 4 Minibar fuera de F&B y venues vs forecast del mes
  try{
    const X=window.__GX||{},D=window.DATA||{},vs=X.getVenues(),mini=vs.filter(v=>/mini\s*-?\s*bar/i.test(v));
    add('warn','Minibar fuera de F&B',mini.length?'Aparece como venue: '+esc(mini.join(', ')):'No está entre los venues de F&B',!mini.length);
    const M=Number(D.config.month),f=f0(M);
    if(f&&D.config.year===(F.year||2026)){const o=X.monthObjectives(M);let sum=0,sc='';
      vs.forEach(v=>{const x=o[v]||{};const k=Object.keys(x).find(n=>/^Forecast/i.test(n));if(k){sum+=Number(x[k])||0;sc=k}});
      const d=Math.round(sum-f.fb);
      add('warn','F&B por venues = F&B del hotel ('+MN[M-1]+')',Math.abs(d)<2?'Suma '+Math.round(sum).toLocaleString('es-ES')+' € = forecast hotel':'Venues suman '+Math.round(sum).toLocaleString('es-ES')+' € frente a '+Math.round(f.fb).toLocaleString('es-ES')+' € del hotel ('+(d>0?'+':'')+d.toLocaleString('es-ES')+' €). Comprueba venues sin mapear',Math.abs(d)<2)}
  }catch(e){add('warn','Venues de F&B','No se pudo comprobar: '+esc(e.message),false)}
  // 5 venues F&B = Revenue Flash, día a día. Diferencia pequeña = aviso aprobable; grande = bloquea
  try{const I=window.__INS,c=I&&I.fbCheck&&I.fbCheck();if(c){const t='Venues F&B = Revenue Flash ('+MN[c.M-1]+')',eur=v=>Math.round(v).toLocaleString('es-ES')+' €';
    if(!c.bad.length)add('crit',t,'Cuadran todos los días del mes ('+eur(c.fl)+')',true);
    else if(!c.open.length)add('warn',t,'Diferencias aprobadas por '+esc(c.ap.by)+' el '+fd(c.ap.at)+I.fbDetail(c)+I.fbActions(c),true);
    else add(c.small?'warn':'crit',t,(c.small?'Diferencia pequeña (no bloquea)':'No cuadran')+' los días '+c.open.map(b=>b.d).join(', ')+': venues '+eur(c.vn)+' frente a '+eur(c.fl)+' del Flash en el mes'+(c.small?'':'. Vuelve a subir el Revenue Flash de esos días')+I.fbDetail(c)+I.fbActions(c),false)}}catch(e){console.warn('fbCheck',e)}
  return out;
}
function auditHtml(){
  let A=[];try{A=audit()}catch(e){A=[{lv:'warn',t:'Control de cifras',d:'Error al calcular: '+esc(e.message),ok:false}]}
  try{const cv=window.__GX&&window.__GX.computeValidations;if(typeof cv==='function'){const V=cv()||[];V.forEach(v=>{const ok=v.level==='ok';A.push({lv:'warn',t:'F&B del mes',d:esc(v.text),ok})})}}catch(e){}
  if(!A.length)return'';
  const ko=A.filter(a=>!a.ok),crit=ko.filter(a=>a.lv==='crit').length;
  const col=a=>a.ok?ST.ok[1]:a.lv==='crit'?ST.ko[1]:ST.warn[1];
  const head=!ko.length?`<b style="color:${ST.ok[1]}">Las cifras cuadran.</b>`:`<b style="color:${crit?ST.ko[1]:ST.warn[1]}">${ko.length} comprobación(es) con diferencias${crit?' · '+crit+' bloquea(n) la publicación':''}</b>`;
  const rows=A.map(a=>`<tr><td style="padding:.35rem .6rem;border-bottom:1px solid var(--line);font-size:.82rem;white-space:nowrap"><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${col(a)};margin-right:.5rem"></span><b>${esc(a.t)}</b>${a.lv==='crit'?' <span style="color:var(--muted);font-size:.68rem">(crítica)</span>':''}</td><td style="padding:.35rem .6rem;border-bottom:1px solid var(--line);font-size:.8rem;color:${a.ok?'var(--muted)':col(a)}">${a.d}</td></tr>`).join('');
  return`<section style="background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:1rem 1.2rem;margin:0 0 1rem"><h3 style="margin:0 0 .5rem;font-size:.8rem;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">Control de cifras</h3><div style="margin:0 0 .6rem;font-size:.92rem">${head}</div><table style="border-collapse:collapse;width:100%">${rows}</table><p class="hnote" style="color:var(--muted);font-size:.72rem;margin:.6rem 0 0">Verde: cuadra. Ámbar: aviso. Rojo (crítica): no deja usar «Publicar para todos» hasta corregirlo.</p></section>`;
}
const PENDING=[
  ['Reservas de Navidad y Nochevieja (Excel compartido)','Existe, pero la app aún no tiene cargador: hoy no alimenta la previsión de diciembre.'],
  ['Calendario escolar y festivos locales por mercado','Pendiente de construir: se necesita para vacaciones UK/ES/DE/NL y el puente de cada año.'],
  ['Cierre real de banquetes con detalle por evento','Hoy solo llega agregado en el GL; sin detalle no se puede medir bien qué banquetes se cumplieron.']
];
const ST={ok:['Al día','#1F8A4C'],warn:['Toca ya','#C98A00'],ko:['Falta','#C0392B']};
function summary(rows){const c={ok:0,warn:0,ko:0};rows.forEach(r=>c[r.st]++);return c}
async function html(){
  await histInfo();
  const rows=sources();rows.push(glRow());const c=summary(rows);
  const th='style="text-align:left;padding:.4rem .6rem;font-size:.7rem;color:var(--muted);font-weight:700;border-bottom:1px solid var(--line)"',td='style="padding:.5rem .6rem;border-bottom:1px solid var(--line);vertical-align:top;font-size:.82rem"';
  const pill=s=>`<span style="display:inline-block;padding:.12rem .55rem;border-radius:999px;font-size:.7rem;font-weight:700;color:#fff;background:${ST[s][1]}">${ST[s][0]}</span>`;
  const head=c.ko+c.warn===0?`<b style="color:${ST.ok[1]}">Todo al día.</b> ${rows.length} fuentes revisadas.`:
    `<b style="color:${c.ko?ST.ko[1]:ST.warn[1]}">${c.ko} sin cargar o caducadas · ${c.warn} por cargar esta semana</b> de ${rows.length} fuentes.`;
  const body=rows.map(r=>{
    const lastTxt=r.last?fd(r.last):'—',ageTxt=r.a==null?'—':(r.a===0?'hoy':'hace '+r.a+' d');
    const who=r.ll?`<div style="color:var(--muted);font-size:.72rem">Subido por <b>${esc(r.ll.by||'—')}</b> · ${fd(r.ll.at)} ${esc(hh(r.ll.at))}</div>`:'';
    return`<tr><td ${td}><b>${esc(r.n)}</b><div style="color:var(--muted);font-size:.72rem">${esc(r.q)}</div></td><td ${td}>${esc(r.cad)}</td><td ${td}>${lastTxt}<div style="color:var(--muted);font-size:.72rem">${ageTxt}</div>${who}</td><td ${td}>${pill(r.st)}${r.hint?`<div style="color:var(--muted);font-size:.72rem;margin-top:.25rem">${esc(r.hint)}</div>`:''}</td></tr>`}).join('');
  const pend=PENDING.map(p=>`<li style="margin:.25rem 0"><b>${esc(p[0])}</b> · <span style="color:var(--muted)">${esc(p[1])}</span></li>`).join('');
  return`<div class="hwrap" style="padding:1.4rem 1.6rem;max-width:1100px"><div class="eyebrow">DATOS · REVISIÓN SEMANAL</div>
  <h2 style="margin:.2rem 0 .3rem">Estado de datos</h2>
  <p class="hnote" style="margin:0 0 1rem;color:var(--muted)">Qué hay cargado en la app, de cuándo es y qué falta. Revísalo cada lunes: el motor de previsión es tan bueno como el último archivo que le das.</p>
  ${auditHtml()}<section style="background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:1rem 1.2rem;margin:0 0 1rem"><div style="margin:0 0 .7rem;font-size:.95rem">${head} <button class="btn primary" style="margin-left:.8rem" onclick="dataOpen()">Cargar datos</button></div>
  <table style="border-collapse:collapse;width:100%"><tr><th ${th}>Fuente</th><th ${th}>Frecuencia</th><th ${th}>Último dato</th><th ${th}>Estado</th></tr>${body}</table></section>
  <section style="background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:1rem 1.2rem"><h3 style="margin:0 0 .5rem;font-size:.8rem;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">Fuentes que aún no existen en la app</h3><ul style="margin:0;padding-left:1.1rem;font-size:.82rem">${pend}</ul></section>
  <p class="hnote" style="color:var(--muted);font-size:.74rem;margin:.8rem 0 0">Los umbrales: diario = 1 día (3 con fin de semana); semanal = 7 días (aviso hasta 10). La alerta es dentro de la app: aparece al entrar y en el menú. No envía correos ni notificaciones al móvil.</p></div>`;
}
function badge(){
  const h=H();if(!h)return null;
  const rows=sources();rows.push(glRow());const c=summary(rows);
  const b=document.querySelector('.tab[data-view="dq"]');
  if(b){let d=b.querySelector('.dqdot');if(!d){d=document.createElement('span');d.className='dqdot';d.style.cssText='display:inline-block;width:8px;height:8px;border-radius:50%;margin-left:.5rem';b.appendChild(d)}
    d.style.background=c.ko?ST.ko[1]:c.warn?ST.warn[1]:ST.ok[1];d.title=c.ko+' faltan · '+c.warn+' por cargar'}
  return c;
}
window.DatosUI={sources:sources,audit:audit,render:async function(){const host=document.getElementById('dq');if(!host)return;host.innerHTML='<div class="hwrap" style="padding:1.4rem 1.6rem"><p class="hnote">Revisando…</p></div>';host.innerHTML=await html();badge()}};
// aviso al entrar: una vez al día, y siempre el lunes si hay algo pendiente
let tries=0;const iv=setInterval(async()=>{
  tries++;if(tries>90){clearInterval(iv);return}
  if(!H()||!document.querySelector('.tab[data-view="dq"]'))return;
  clearInterval(iv);await histInfo();const c=badge();if(!c||!(c.ko||c.warn))return;
  let seen='';try{seen=localStorage.getItem('dq_seen')||''}catch(e){}
  const t=new Date().toISOString().slice(0,10);if(seen===t)return;
  try{localStorage.setItem('dq_seen',t)}catch(e){}
  if(window.__GX&&window.__GX.toast)window.__GX.toast('Datos: '+c.ko+' sin cargar y '+c.warn+' por cargar esta semana. Mira «Estado de datos».',9000);
},1000);

// bloqueo de «Publicar»: solo con comprobaciones críticas en rojo
(function(){let n=0;const iv=setInterval(()=>{if(++n>120){clearInterval(iv);return}
  const o=window.publishData;if(typeof o!=='function')return;clearInterval(iv);if(o.__dq)return;
  const w=async function(){try{const bad=audit().filter(a=>a.lv==='crit'&&!a.ok);
    if(bad.length){const m='No se publica: '+bad.map(a=>a.t).join(' · ')+'. Revisa Estado de datos.';if(typeof toast==='function')toast(m);else alert(m);return}}catch(e){}
    return o.apply(this,arguments)};
  w.__dq=1;window.publishData=w},500)})();
})();
