/* ANUAL · cierre de un año y arranque del siguiente · QRLKM Revenue Control
   HOT.days y DATA.annualDaily guardan solo el año activo. Al abrir un año, el anterior pasa entero a HOT.y[año] y DATA.years[año]:
   se sigue usando para comparar y para entrenar el forecast, y se puede consultar (solo lectura) con el selector de año.
   Las referencias conservan su nombre histórico (budget26, forecast26, py25) pero son siempre las del año activo (HOT.ref.actY). Sin importes en el código. */
(function(root){
'use strict';
const pad=n=>String(n).padStart(2,'0'),dim=(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate(),cp=o=>o==null?o:JSON.parse(JSON.stringify(o));
const Z=()=>Array(12).fill(0),VK='qrlkmViewYear';
const venKey=v=>/jara/i.test(v)?'jara':/azul/i.test(v)?'azul':/pool/i.test(v)?'pool':/escond/i.test(v)?'esc':/ra[c]?quet/i.test(v)?'raq':/room\s*serv/i.test(v)?'rs':/banquet/i.test(v)?'cb':null;
const actY=H=>(H&&H.ref&&H.ref.actY)||2026;
function sumDays(days){const o={avail:Z(),occ:Z(),sold:Z(),rooms:Z(),fb:Z(),total:Z(),ood:Z(),guests:Z()};
  Object.keys(days).forEach(k=>{const i=+k.slice(5,7)-1,x=days[k];o.avail[i]+=x.av||0;o.sold[i]+=x.so||0;o.rooms[i]+=x.rr||0;o.fb[i]+=x.fb||0;o.total[i]+=(x.rr||0)+(x.fb||0)+(x.ot||0);o.guests[i]+=x.gu||0});
  o.occ=o.sold.map((s,i)=>o.avail[i]?s/o.avail[i]:0);return o}
// Budget del año desde el P&L mensual cargado. Si ese Excel se leyó antes de que la app guardase el total del hotel, «Otros» se toma del real del año anterior (provisional).
function budSlot(H,Y){
  const B=H.ref.b27,py=H.ref.py25||{};if(!B||B.year!==Y||!B.b||!B.b.sold)return null;const b=B.b,o={avail:cp(b.av)||Z(),sold:cp(b.sold),rooms:cp(b.rev),fb:cp(b.fb)||Z(),ood:Z(),guests:Z()};
  o.occ=o.sold.map((s,i)=>o.avail[i]?s/o.avail[i]:0);const T=b.tot&&b.tot.some(x=>x>0)?b.tot:null;
  o.total=o.rooms.map((r,i)=>T?T[i]:r+o.fb[i]+Math.max(0,((py.total||[])[i]||0)-((py.rooms||[])[i]||0)-((py.fb||[])[i]||0)));if(!T)o.prov=1;return o}
function fcSlot(H,Y){const b=H.ref.budget26||{},o={avail:cp(b.avail)||Z(),occ:Z(),sold:Z(),rooms:Z(),fb:Z(),total:Z(),ood:Z(),guests:Z()};return o}
function rollHot(H,Y){
  if(!H||!H.days||!H.ref)return false;const P=actY(H);if(P>=Y)return false;
  H.y=H.y||{};const old={},cur={};Object.keys(H.days).forEach(k=>{const y=+k.slice(0,4);if(y<Y)old[k]=H.days[k];else cur[k]=H.days[k]});
  const R=H.ref,arch=H.y[P]||{};arch.days=Object.assign({},arch.days||{},old);arch.ref={budget26:cp(R.budget26),forecast26:cp(R.forecast26),py25:cp(R.py25),fc26:cp(R.fc26),gp:cp(R.gp),xm:cp(R.xm)};
  arch.closed=cp(H.closed);arch.fa=cp(H.fa);arch.ptdRef=cp(H.ptdRef);H.y[P]=arch;
  H.days=cur;H.closed=Array.isArray(H.closed)?[]:{};H.fa={m:{}};
  R.py25=sumDays(arch.days);R.actY=Y;
  const G=(R.gpN||{})[Y];R.gp=R.gp&&R.gp.year===Y?R.gp:G||null;if(R.gpN)delete R.gpN[Y];
  delete R.xm;R.budget26=budSlot(H,Y)||fcSlot(H,Y);R.forecast26=fcSlot(H,Y);
  const F=(R.fcN||{})[Y];if(F){R.fc26=F;delete R.fcN[Y]}else R.fc26=null;
  return true;
}
function rollData(D,H,Y){
  if(!D||!D.annualDaily||!D.config)return false;const P=+D.config.year||2026;if(P>=Y)return false;
  D.years=D.years||{};const keys=['annualDaily','monthlyObjectives','lyMonthly','dailyComments','venueComments'];
  const a={};keys.forEach(k=>{a[k]=cp(D[k])});D.years[P]=a;
  const vs=(D.venues||[]).filter(v=>String(v||'').trim()),ly={},num=v=>{if(typeof v==='number')return v;const s=String(v==null?'':v).replace(/\s/g,'');return Number(s.includes(',')?s.replace(/\./g,'').replace(',','.'):s)||0};
  vs.forEach(v=>{ly[v]={};for(let m=1;m<=12;m++)ly[v][m]=0});(D.annualDaily||[]).forEach(r=>vs.forEach(v=>{const m=+r.Mes;if(m)ly[v][m]=Math.round((ly[v][m]+num(r[v]))*100)/100}));
  D.lyMonthly=ly;D.annualDaily=[];for(let m=1;m<=12;m++)for(let d=1;d<=dim(Y,m);d++){const r={Fecha:Y+'-'+pad(m)+'-'+pad(d),Mes:m,'Día':d};vs.forEach(v=>{r[v]=0});D.annualDaily.push(r)}
  const B=H&&H.ref&&H.ref.b27&&H.ref.b27.year===Y?H.ref.b27.b:null,mo={};
  for(let m=1;m<=12;m++){mo[m]={};vs.forEach(v=>{const k=venKey(v);mo[m][v]={DiasApertura:dim(Y,m),Original:B&&k&&B[k]?B[k][m-1]||0:0}})}
  D.monthlyObjectives=mo;D.dailyComments={};D.venueComments={};D.config.year=Y;D.config.month=1;D.config.monthDays=31;D.objectiveEditMonth=1;D.__lastDayCache=0;
  return true;
}
// Deja coherente cualquier copia (publicada, borrador o de otra persona): si ya hay días de un año nuevo, abre ese año.
function fix(D,H){
  let ch=false;if(H&&H.days){const ys=Object.keys(H.days).map(k=>+k.slice(0,4)),mx=ys.length?Math.max.apply(null,ys):0;if(mx>actY(H))ch=rollHot(H,mx)||ch;
    if(H.y)Object.keys(H.days).forEach(k=>{const y=+k.slice(0,4);if(y<actY(H)){const a=H.y[y]=H.y[y]||{days:{},ref:{}};if(!a.days[k])a.days[k]=H.days[k];delete H.days[k];ch=true}});
    if(H.wk&&H.wk.months)H.wk.months=wkYears(H.wk.months,H)}
  if(D&&D.config&&H&&H.ref&&actY(H)>(+D.config.year||2026))ch=rollData(D,H,actY(H))||ch;
  return ch;
}
// Abre un año de forma provisional (mientras se revisa el primer Flash) y permite deshacerlo
let SNAP=null;
function put(T,S){Object.keys(T).forEach(k=>delete T[k]);Object.assign(T,S)}
function begin(D,H,Y){if(!SNAP)SNAP={D,H,d:cp(D),h:H?cp(H):null};if(H)rollHot(H,Y);rollData(D,H,Y);return true}
function undo(){if(!SNAP)return false;const s=SNAP;SNAP=null;put(s.D,s.d);if(s.H)put(s.H,s.h);return true}
function keep(){SNAP=null}
// Todos los días de todos los años (para comparar y entrenar)
let DC=null;
function allDays(H){if(!H)return{};if(!H.y)return H.days||{};const n=Object.keys(H.days||{}).length;if(DC&&DC.H===H&&DC.d===H.days&&DC.n===n&&DC.y===H.y)return DC.o;const o={};Object.keys(H.y).forEach(y=>Object.assign(o,H.y[y].days||{}));Object.assign(o,H.days||{});DC={H,d:H.days,n,y:H.y,o};return o}
function allRows(D){const out=[];if(!D)return out;Object.keys(D.years||{}).forEach(y=>(D.years[y].annualDaily||[]).forEach(r=>out.push([+y,r])));const Y=D.config&&+D.config.year;(D.annualDaily||[]).forEach(r=>out.push([Y,r]));return out}
const ofYear=(H,Y)=>actY(H)===Y?H.ref:(H&&H.y&&H.y[Y]&&H.y[Y].ref)||null;
const gpOf=(H,Y)=>{const R=H&&H.ref;if(!R)return null;if(R.gp&&R.gp.year===Y)return R.gp;if(R.gpN&&R.gpN[Y])return R.gpN[Y];const a=H.y&&H.y[Y]&&H.y[Y].ref;return a&&a.gp&&a.gp.year===Y?a.gp:null};
const fcOf=(H,Y)=>{const R=H&&H.ref;if(!R)return null;if(R.fc26&&(R.fc26.year||2026)===Y)return R.fc26;if(R.fcN&&R.fcN[Y])return R.fcN[Y];const a=H.y&&H.y[Y]&&H.y[Y].ref;return a?a.fc26||null:null};
const budOf=(H,Y)=>{const r=ofYear(H,Y);if(r&&r.budget26)return r.budget26;const B=H&&H.ref&&H.ref.b27;return B&&B.year===Y&&B.b&&B.b.sold?{sold:B.b.sold,rooms:B.b.rev,fb:B.b.fb}:null};
// Weekly Revenue Report: sus 12 bloques de mes pueden ser de dos años; el año de cada uno se reconoce por su Budget
function wkYears(months,H){const o={};Object.keys(months).forEach(k=>{const Y=+k.slice(0,4),m=+k.slice(5,7),b=months[k].tot&&months[k].tot.bud?months[k].tot.bud[1]:0;let y=Y;
    if(b>0)for(const c of [Y,Y+1,Y-1]){const B=budOf(H,c);if(B&&B.rooms&&B.rooms[m-1]>0&&Math.abs(B.rooms[m-1]/b-1)<.01){y=c;break}}o[y+'-'+pad(m)]=months[k]});return o}
// Consulta de un año cerrado (solo lectura)
const viewY=()=>{try{return +sessionStorage.getItem(VK)||0}catch(e){return 0}};
function setView(y){try{y?sessionStorage.setItem(VK,y):sessionStorage.removeItem(VK)}catch(e){}location.reload()}
const years=(D,H)=>[...new Set(Object.keys((H&&H.y)||{}).concat(Object.keys((D&&D.years)||{})).map(Number).concat([H?actY(H):+((D||{}).config||{}).year||2026]))].sort();
function view(D,H,Y){
  const a=D&&D.years&&D.years[Y],h=H&&H.y&&H.y[Y];if(!a)return false;Object.assign(D,cp(a));D.config.year=Y;D.config.month=12;D.config.monthDays=31;
  if(h){const act=actY(H),F=H.ref.fc26,G=H.ref.gp;H.days=cp(h.days);H.closed=cp(h.closed)||{};H.fa=cp(h.fa)||{m:{}};H.ptdRef=cp(h.ptdRef);if(F){H.ref.fcN=Object.assign({},H.ref.fcN);H.ref.fcN[act]=F}if(G){H.ref.gpN=Object.assign({},H.ref.gpN);H.ref.gpN[act]=G}Object.assign(H.ref,cp(h.ref));H.ref.actY=Y;H.y=Object.fromEntries(Object.entries(H.y).filter(([y])=>+y<Y));delete D.years}
  return true;
}
root.YR={actY,rollHot,rollData,fix,begin,undo,keep,pending:()=>!!SNAP,allDays,allRows,ofYear,gpOf,fcOf,budOf,budSlot,fcSlot,wkYears,viewY,setView,years,view,venKey,sumDays};
})(typeof window!=='undefined'?window:globalThis);
