/* Rooms Flash · Reservation Summary · Monthly STAR  (QRLKM Revenue Control)
   Tres informes del hotel/Rooms que la app reconoce sola desde «Cargar datos»:
   - rf   Rooms Flash (PDF diario): revenue de habitaciones por segmento de mercado, hoy y acumulado, vs Budget y año anterior.
   - rs   Reservation Summary (PDF, cada 2-3 días): por noche hasta fin del año siguiente, con adultos y niños.
   - star Monthly STAR (Excel mensual, hacia el día 20-25): Performance Set, 5* nuevos, Group CompSet y PGI CompSet.
   Guarda en HOT.rf / HOT.rs / HOT.star y apunta en HOT.loads quién y cuándo (lo lee «Estado de datos»).
   Los lectores (nvParse*) son funciones puras: se prueban fuera del navegador. */
(function(){
'use strict';
const root=typeof window!=='undefined'?window:globalThis;
// Lectores de zip/xlsx del index.html (no son globales: se exponen vía __GX)
const puZip=(...a)=>root.__GX.puZip(...a),puCol=(...a)=>root.__GX.puCol(...a),puUnesc=(...a)=>root.__GX.puUnesc(...a);
const p2=n=>String(n).padStart(2,'0');
const R1=x=>Math.round(x*10)/10,R2=x=>Math.round(x*100)/100;
const MES_EN={January:1,February:2,March:3,April:4,May:5,June:6,July:7,August:8,September:9,October:10,November:11,December:12};
const MES3={Jan:1,Feb:2,Mar:3,Apr:4,May:5,Jun:6,Jul:7,Aug:8,Sep:9,Oct:10,Nov:11,Dec:12};
const DIAS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=n=>Math.round(n).toLocaleString('es-ES');
// número de los informes de Opera: «1,234.56», «-» = 0, «15.9%»
function num(s){
  s=String(s==null?'':s).trim();if(s==='-'||s==='')return 0;
  const neg=/^\(.*\)$/.test(s)||/-$/.test(s)&&s.length>1&&s!=='-';
  const t=s.replace(/[()%\s]/g,'').replace(/,/g,'').replace(/-$/,'');const v=parseFloat(t);
  return isFinite(v)?(neg?-v:v):NaN;
}
const isNum=s=>/^\(?-?[\d,]*\.?\d+%?\)?-?$/.test(String(s).trim())||String(s).trim()==='-';
// agrupa los fragmentos de texto de un PDF en filas (misma altura) ordenadas de arriba abajo
function rowsOf(pages,tol){
  tol=tol||2.5;const out=[];
  pages.forEach((items,pi)=>{
    const its=items.filter(i=>String(i.str).trim()!=='').slice().sort((a,b)=>b.y-a.y||a.x-b.x),rows=[];
    its.forEach(i=>{const r=rows.find(r=>Math.abs(r.y-i.y)<=tol);if(r){r.items.push(i)}else rows.push({y:i.y,items:[i]})});
    rows.sort((a,b)=>b.y-a.y).forEach(r=>{r.items.sort((a,b)=>a.x-b.x);out.push({page:pi,y:r.y,items:r.items,text:r.items.map(i=>String(i.str).trim()).join(' ')})});
  });
  return out;
}

/* ============================ ROOMS FLASH ============================ */
// Columnas: HOY (Actual, Budget, Año anterior: Rev, Occ, Avg) · etiqueta del segmento · ACUMULADO (igual).
const RF_ADJ=['Guaranteed No Shows','Early Check-outs','Allowances'];
const RF_SEG_TOT=['Total Individual Segments','Total Group Segments','Total Base Segments','Total Market Segments','Total Hotel'];
function nvParseRoomsFlash(pages){
  const rows=rowsOf(pages),F={seg:{},adj:{},tot:{},stats:{}};
  const head=rows.slice(0,16).map(r=>r.text).join(' | ');
  if(!/Rooms Flash/i.test(head))throw new Error('Esto no parece un Rooms Flash.');
  let m=/(\w+day),\s*([A-Za-z]+)\/(\d{1,2})\/(\d{4})/.exec(head);
  if(!m||!MES_EN[m[2]])throw new Error('No encuentro la fecha del Rooms Flash.');
  F.date=m[4]+'-'+p2(MES_EN[m[2]])+'-'+p2(+m[3]);
  m=/Print Date:\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(head);F.print=m?m[3]+'-'+p2(+m[1])+'-'+p2(+m[2]):'';
  m=/Currency:\s*(\w+)/.exec(head);F.cur=m?m[1]:'';
  // x de la etiqueta de segmento: la columna «Market Segmentation» de la cabecera
  const hd=rows.find(r=>r.items.some(i=>/Market Segmentation/.test(i.str)));
  const lx=hd?hd.items.find(i=>/Market Segmentation/.test(i.str)).x:355;
  let stat=false;
  rows.forEach(r=>{
    const lab=r.items.filter(i=>Math.abs(i.x-lx)<=25&&!isNum(i.str));
    if(!lab.length)return;
    const label=r.items.filter(i=>i.x>=lx-25&&i.x<lx+110&&!isNum(i.str)).map(i=>String(i.str).trim()).join(' ').replace(/\s+/g,' ').trim();
    if(!label||/^(Actual|Budget|Prior Year|Market Segmentation|Rev|Occ|Avg)$/.test(label))return;
    if(/^Room Statistics/i.test(label)){stat=true;return}
    const L=r.items.filter(i=>i.x<lx-25&&isNum(i.str)).map(i=>num(i.str));
    const Rr=r.items.filter(i=>i.x>=lx+110&&isNum(i.str)).map(i=>num(i.str));
    if(!stat){
      if(L.length!==9||Rr.length!==9)return;      // fila de segmento: 3 bloques de 3 (Rev, Occ, Avg) a cada lado
      const rec={t:L,p:Rr};
      if(RF_SEG_TOT.includes(label))F.tot[label]=rec;else if(RF_ADJ.includes(label))F.adj[label]=rec;else F.seg[label]=rec;
    }else{
      F.stats[label]={t:L,p:Rr};
    }
  });
  F.checks=nvCheckRoomsFlash(F);
  return F;
}
function nvCheckRoomsFlash(F){
  const ck=[],add=(txt,a,b,tol,eur)=>ck.push(Object.assign({txt,a,b,ok:isFinite(a)&&isFinite(b)&&Math.abs(a-b)<=(tol==null?1:tol)},eur?{hard:false,eur:true}:{}));   // eur: cuadre de importes → si no coincide avisa pero no bloquea (se guarda el total del informe)
  const th=F.tot['Total Hotel'],tm=F.tot['Total Market Segments'],ti=F.tot['Total Individual Segments'],tg=F.tot['Total Group Segments'];
  if(!th||!tm||!ti||!tg){ck.push({txt:'Faltan los totales del informe',a:0,b:1,ok:false});return ck}
  const sum=(f,blk,idx)=>Object.keys(F.seg).filter(f).reduce((s,k)=>s+F.seg[k][blk][idx],0);
  const isG=k=>/Meeting|Incentive|Trade Fair|Tour Series|Leisure Group|Govt \/ Dipl \/ Military Group|Association/.test(k);
  const isBase=k=>/Airline Crew/.test(k);
  const isI=k=>!isG(k)&&!isBase(k)&&!/Complimentary/.test(k);
  add('Segmentos individuales: suma de líneas = total (revenue hoy)',sum(isI,'t',0),ti.t[0],1,true);
  add('Segmentos de grupo: suma de líneas = total (revenue hoy)',sum(isG,'t',0),tg.t[0],1,true);
  add('Individuales: suma de líneas = total (revenue acumulado)',sum(isI,'p',0),ti.p[0],1,true);
  add('Grupos: suma de líneas = total (revenue acumulado)',sum(isG,'p',0),tg.p[0],1,true);
  add('Individuales + Grupos = Total Market Segments (hoy)',ti.t[0]+tg.t[0]+(F.tot['Total Base Segments']?F.tot['Total Base Segments'].t[0]:0),tm.t[0],1.5,true);
  add('Individuales + Grupos = Total Market Segments (acumulado)',ti.p[0]+tg.p[0]+(F.tot['Total Base Segments']?F.tot['Total Base Segments'].p[0]:0),tm.p[0],1.5,true);
  const so=F.stats['Total Rooms Occupied'];
  const cp=F.seg['Complimentary'];
  add('Habitaciones: individuales + grupos + cortesía = total del informe (hoy)',ti.t[1]+tg.t[1]+(cp?cp.t[1]:0),tm.t[1],0);
  add('Habitaciones: individuales + grupos + cortesía = total del informe (acumulado)',ti.p[1]+tg.p[1]+(cp?cp.p[1]:0),tm.p[1],0);
  if(so)add('Habitaciones ocupadas del informe = Room Statistics (hoy)',tm.t[1],so.t[0],0);
  const adj=['t','p'].map(k=>RF_ADJ.reduce((a,n)=>a+(F.adj[n]?F.adj[n][k][0]:0),0));
  add('Total Market Segments + ajustes (no-shows, salidas anticipadas) = Total Hotel (hoy)',tm.t[0]+adj[0],th.t[0],1.5,true);
  add('Total Market Segments + ajustes = Total Hotel (acumulado)',tm.p[0]+adj[1],th.p[0],1.5,true);
  return ck;
}
// resumen compacto por día para guardar
function nvRfRecord(F){
  const seg={};
  Object.keys(F.seg).forEach(k=>{const t=F.seg[k].t;if(t.some((v,i)=>i%3!==2&&v))seg[k]=[R2(t[0]),t[1],R2(t[3]),t[4],R2(t[6]),t[7]]});   // rev/occ real · budget · año anterior
  const sx=k=>{const s=F.stats[k];return s?s.t.filter((v,i)=>!/%/.test('')).map(R2):null};
  const T=k=>F.tot[k]?F.tot[k].t.map(R2):null,P=k=>F.tot[k]?F.tot[k].p.map(R2):null;
  const st=F.stats;
  return{d:F.date,seg,
    ind:T('Total Individual Segments'),grp:T('Total Group Segments'),tot:T('Total Hotel'),
    ptd:{ind:P('Total Individual Segments'),grp:P('Total Group Segments'),tot:P('Total Hotel')},
    so:st['Rooms Sold']?st['Rooms Sold'].t:null,oc:st['Total Rooms Occupied']?st['Total Rooms Occupied'].t:null,
    av:st['Total Rooms Available']?st['Total Rooms Available'].t:null,gu:st['Total Guests']?st['Total Guests'].t:null};
}

/* ========================= RESERVATION SUMMARY ========================= */
const RS_COLS=['tot','ind','bpu','bnpu','av','occ','rev','adr','arr','barr','dep','bdep','ooo','adl','chl','arrp','depp'];
function ymd2(s){const m=/(\d\d)\/(\d\d)\/(\d\d)\b/.exec(s||'');return m?'20'+m[3]+'-'+m[2]+'-'+m[1]:''}
function nvParseResSummary(pages){
  const rows=rowsOf(pages);
  const head=rows.slice(0,6).map(r=>r.text).join(' | ');
  if(!/Reservation Summary/i.test(rows.slice(0,8).map(r=>r.text).join(' ')))throw new Error('Esto no parece un Reservation Summary.');
  const S={rows:[],tot:null,from:'',to:''};
  S.asof=ymd2(head);const tm=/\b(\d\d:\d\d)\b/.exec(head);S.time=tm?tm[1]:'';
  rows.forEach(r=>{
    let m=/^(\d\d\/\d\d\/\d\d)\s+(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+(.+)$/.exec(r.text);
    if(m){const v=m[3].split(/\s+/).map(num);if(v.length===RS_COLS.length&&v.every(isFinite))S.rows.push([ymd2(m[1])].concat(v));return}
    m=/^Totals\s+(.+)$/.exec(r.text);
    if(m){const v=m[1].split(/\s+/).map(num);if(v.length===RS_COLS.length)S.tot=v}
    m=/From Date\s+(\d\d\/\d\d\/\d\d)\s+To Date\s+(\d\d\/\d\d\/\d\d)/.exec(r.text);
    if(m){S.from=ymd2(m[1]);S.to=ymd2(m[2])}
  });
  if(!S.rows.length)throw new Error('No he encontrado filas de reservas en el PDF.');
  S.rows.sort((a,b)=>a[0]<b[0]?-1:1);
  S.checks=nvCheckResSummary(S);
  return S;
}
function nvCheckResSummary(S){
  const ck=[],I=c=>RS_COLS.indexOf(c)+1,add=(txt,a,b,tol,hard)=>ck.push({txt,a,b,ok:Math.abs(a-b)<=(tol==null?0.5:tol),hard:hard!==false});
  const d=(a,b)=>Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/864e5);
  if(S.from&&S.to)add('Días leídos = días del periodo del informe ('+S.from.slice(8)+'/'+S.from.slice(5,7)+' → '+S.to.slice(8)+'/'+S.to.slice(5,7)+')',S.rows.length,d(S.from,S.to)+1,0);
  let gaps=0;for(let i=1;i<S.rows.length;i++)if(d(S.rows[i-1][0],S.rows[i][0])!==1)gaps++;
  add('Sin días saltados ni repetidos',gaps,0,0);
  if(S.tot){
    [['tot','Ocupadas (total)'],['ind','Individuales'],['bpu','Bloque con pickup'],['bnpu','Bloque sin pickup'],['av','Disponibles'],['adl','Adultos'],['chl','Niños']].forEach(([c,n])=>add('Suma de días = fila Totals · '+n,S.rows.reduce((s,r)=>s+r[I(c)],0),S.tot[RS_COLS.indexOf(c)],0.5));
    add('Suma de días = fila Totals · Revenue',S.rows.reduce((s,r)=>s+r[I('rev')],0),S.tot[RS_COLS.indexOf('rev')],2);
  }else ck.push({txt:'No encuentro la fila Totals del informe (no puedo cuadrar)',a:0,b:1,ok:false,hard:false});
  const bad=S.rows.filter(r=>Math.abs(r[I('tot')]-(r[I('ind')]+r[I('bpu')]+r[I('bnpu')]))>0).length;
  add('Cada día: total = individuales + bloque con pickup + bloque sin pickup',bad,0,0);
  return ck;
}
// «lead buckets»: para medir cómo evoluciona cada noche a medida que se acerca (mismos tramos que el PickUp)
const NV_LEADS=[0,1,2,3,5,7,10,14,21,28,35,45,60,75,90,120,150,180,240,300,365,420];
function nvBucket(L){let b=-1,bd=1e9;NV_LEADS.forEach(x=>{const dd=Math.abs(L-x);if(dd<bd){bd=dd;b=x}});const tol=b<14?0:b<60?2:7;return bd<=tol?{b,d:bd}:null}

/* ============================ MONTHLY STAR ============================ */
// sh: {hoja:{fila:{col:valor}}} con filas y columnas desde 1 (formato de gxRead)
const cell=(sh,r,c)=>{const x=sh&&sh[r];return x?x[c]:undefined};
const str=(sh,r,c)=>{const v=cell(sh,r,c);return typeof v==='string'?v.trim():''};
const nn=(sh,r,c)=>{const v=cell(sh,r,c);return typeof v==='number'&&isFinite(v)?v:null};
function rowsList(sh){return Object.keys(sh||{}).map(Number).sort((a,b)=>a-b)}
function nvStarSetNames(sheets){
  const out=[];
  for(let i=1;i<=8;i++){const sh=sheets['Comp_'+i];if(!sh)break;const t=str(sh,1,2)||str(sh,1,1);const m=/Competitive Set Report - (.+)$/.exec(t);out.push({i,name:m?m[1].trim():'Set '+i})}
  return out;
}
function nvParseStar(sheets){
  const hdr=sheets['Glance_1']||sheets['Comp_1'];if(!hdr)throw new Error('No encuentro las hojas del STAR (Glance_1, Comp_1).');
  const ttl=[str(sheets['Summary_1'],4,2),str(sheets['Comp_1'],4,2),str(hdr,4,2)].join(' ');
  let m=/For the Month of:\s*([A-Za-z]+)\s+(\d{4})/.exec(ttl);
  if(!m||!MES_EN[m[1]])throw new Error('No encuentro el mes del informe STAR.');
  const Y=+m[2],M=MES_EN[m[1]],month=Y+'-'+p2(M);
  const S={month,sets:[],checks:[]};
  const names=nvStarSetNames(sheets);
  if(!names.length)throw new Error('No encuentro los sets competitivos del STAR.');
  names.forEach(({i,name})=>{
    const st={n:name,kpi:{},m:{},seg:{},sidx:null,dow:{},sdow:{}};
    parseSummary(sheets['Summary_'+i],st);parseComp(sheets['Comp_'+i],st,Y,M);
    parseSegGlance(sheets['Segmentation Glance_'+i],st);parseSegIdx(sheets['Segmentation Indexes_'+i],st,Y,M);
    parseDow(sheets['Day of Week_'+i],st);
    [['Month','Segmentation DOW Month_'],['YTD','Segmentation DOW YTD_'],['R3','Segmentation DOW Run 3_'],['R12','Segmentation DOW Run 12_']].forEach(([k,sn])=>{st.sdow[k]=parseSegDow(sheets[sn+i])});
    S.sets.push(st);
  });
  S.sets=deepR(S.sets);
  S.checks=nvCheckStar(S);
  return S;
}
function deepR(o){if(typeof o==='number')return R2(o);if(Array.isArray(o))return o.map(deepR);if(o&&typeof o==='object'){const r={};for(const k in o)r[k]=deepR(o[k]);return r}return o}
function parseSummary(sh,st){
  if(!sh)return;let metric='';
  rowsList(sh).forEach(r=>{
    const row=sh[r],vals=Object.keys(row).map(Number).sort((a,b)=>a-b);
    const first=row[vals[0]];
    if(typeof first==='string'&&vals.length<=2){const t=first.trim();if(/^Occupancy/i.test(t))metric='occ';else if(/^Average Daily Rate/i.test(t))metric='adr';else if(/^RevPAR/i.test(t))metric='revpar';return}
    if(!metric||typeof first!=='string')return;
    const nums=vals.slice(1).map(c=>row[c]).filter(v=>typeof v==='number');
    if(nums.length<8)return;
    const lab=first.trim().replace(/^(Market|MarketClass|Submarket|SubmarketCollapsedClass|Competitive Set):.*/,'$1');
    const key=/^Kimpton/.test(lab)?'my':lab==='Market'?'market':lab==='MarketClass'?'class':lab==='Submarket'?'sub':lab==='SubmarketCollapsedClass'?'subclass':/^Competitive/.test(lab)?'comp':null;
    if(!key)return;((st.kpi[metric]=st.kpi[metric]||{})[key])=nums.slice(0,8).map(R2);   // [mes, %vs LY, YTD, %, R3, %, R12, %]
  });
}
function monthLabels(n,Y,M){const out=[];let y=Y,m=M;for(let i=0;i<n;i++){out.unshift(y+'-'+p2(m));m--;if(m<1){m=12;y--}}return out}
function parseComp(sh,st,Y,M){
  if(!sh)return;
  const heads=[];rowsList(sh).forEach(r=>{const t=str(sh,r,2);const mm=/^(Occupancy|ADR|RevPAR)\b/.exec(t);if(mm&&MES3[str(sh,r+1,3)])heads.push({r,k:mm[1]==='Occupancy'?'occ':mm[1]==='ADR'?'adr':'revpar'})});
  heads.forEach(h=>{
    const r0=h.r+1;let last=3;while(MES3[str(sh,r0,last+1)])last++;const n=last-2;const months=monthLabels(n,Y,M);
    const line=(r)=>{const a=[];for(let c=3;c<=last;c++){const v=cell(sh,r,c);a.push(typeof v==='number'?R2(v):typeof v==='string'?v:null)}return a};
    const ytdc=[];for(let c=last+1;c<=last+8;c++)if(/^20\d\d$/.test(String(cell(sh,r0,c)||'')))ytdc.push(c);
    const yl=(r)=>ytdc.map(c=>{const v=cell(sh,r,c);return typeof v==='number'?R2(v):typeof v==='string'?v:null});
    const o={months,my:line(r0+1),comp:line(r0+2),idx:line(r0+3),rank:line(r0+4),chgMy:line(r0+6),chgComp:line(r0+7),chgIdx:line(r0+8),
      ytdYears:ytdc.map(c=>String(cell(sh,r0,c))),ytd:{my:yl(r0+1),comp:yl(r0+2),idx:yl(r0+3),rank:yl(r0+4)}};
    st.m[h.k]=o;
  });
}
function parseSegGlance(sh,st){
  if(!sh)return;
  const periods=[],MET={'Occupancy (%)':'occ','ADR':'adr','RevPAR':'revpar'};
  let per='Month',seenYtd=false;
  rowsList(sh).forEach(r=>{if(/^Year To Date/i.test(str(sh,r,2)))per='YTD';});
  per='Month';
  rowsList(sh).forEach(r=>{
    if(/^Year To Date/i.test(str(sh,r,2))){per='YTD';return}
    const lab=str(sh,r,2),met=MET[lab];if(!met)return;
    const o=(st.seg[per]=st.seg[per]||{});const m=(o[met]=o[met]||{});
    [['T',5],['G',9],['C',13],['Tot',17]].forEach(([k,c])=>{
      m[k]={my:nn(sh,r,c),comp:nn(sh,r+1,c),idx:nn(sh,r+2,c),chgMy:nn(sh,r,c+1),chgComp:nn(sh,r+1,c+1)};
    });
  });
}
function parseSegIdx(sh,st,Y,M){
  if(!sh)return;const months=[],T=[],G=[],C=[],Tot=[];let y=null;
  rowsList(sh).forEach(r=>{
    const b=cell(sh,r,2),c=str(sh,r,3);
    if(/^\s*Year To Date/i.test(String(b||'')))return;
    if(typeof b==='number'||/^20\d\d$/.test(String(b||'')))y=+b;
    if(MES3[c]&&y&&months.length<40&&r<30){
      months.push(y+'-'+p2(MES3[c]));
      const g=k=>[nn(sh,r,k),nn(sh,r,k+1),nn(sh,r,k+2)];
      T.push(g(4));G.push(g(7));C.push(g(10));Tot.push(g(13));
    }
  });
  if(months.length)st.sidx={months,T,G,C,Tot};   // índices (MPI, ARI, RGI) por segmento y mes
}
function parseDow(sh,st){
  if(!sh)return;let day='';const PER={'Current Month':'M','Year To Date':'YTD','Running 3 Month':'R3','Running 12 Month':'R12'};
  rowsList(sh).forEach(r=>{
    const d=str(sh,r,2);if(DIAS.includes(d))day=d;
    const pl=str(sh,r,3).replace(/\s+/g,' ').trim();const per=Object.keys(PER).find(k=>pl.startsWith(k.slice(0,12)));
    if(!day||!per)return;
    const g=c=>[nn(sh,r,c),nn(sh,r,c+2),nn(sh,r,c+4)];   // mi hotel, comp set, índice
    ((st.dow[day]=st.dow[day]||{})[PER[per]])={occ:g(4),adr:g(10),revpar:g(16)};
  });
}
function parseSegDow(sh){
  if(!sh)return null;const out={occ:{},adr:{},revpar:{}};let met='';const DAYS={Sunday:'Sun',Monday:'Mon',Tuesday:'Tue',Wednesday:'Wed',Thursday:'Thu',Friday:'Fri',Saturday:'Sat'};
  rowsList(sh).forEach(r=>{
    const b=str(sh,r,2);
    if(/^Occupancy/.test(b))met='occ';else if(/^ADR/.test(b))met='adr';else if(/^RevPAR/.test(b))met='revpar';
    else if(met&&(DAYS[b]||/^Total$/.test(b)||/^Week(day|end)$/.test(b))){
      const key=DAYS[b]||(b==='Total'?'Tot':b==='Weekday'?'WD':'WE');
      const g=c=>[nn(sh,r,c),nn(sh,r,c+1),nn(sh,r,c+2)];   // mi hotel, comp set (casi siempre vacío en segmentos), industria
      out[met][key]={T:g(4),G:g(7),C:g(10),Tot:g(13)};
    }
  });
  return out;
}
function nvCheckStar(S){
  const ck=[];
  const mys=S.sets.map(s=>s.kpi.occ&&s.kpi.occ.my?s.kpi.occ.my[0]:null).filter(v=>v!=null);
  ck.push({txt:'Mi hotel sale igual en todos los sets (ocupación del mes)',a:Math.max.apply(null,mys),b:Math.min.apply(null,mys),ok:mys.length>0&&Math.abs(Math.max.apply(null,mys)-Math.min.apply(null,mys))<0.05,hard:true});
  S.sets.forEach(s=>{
    const o=s.m.occ;
    ck.push({txt:s.n+': serie mensual de ocupación leída ('+(o?o.months[0]+' → '+o.months[o.months.length-1]:'sin datos')+')',a:o?o.months.length:0,b:1,ok:!!o&&o.months.length>=12&&o.months[o.months.length-1]===S.month,hard:true});
    const k=s.kpi.occ&&s.kpi.occ.my?s.kpi.occ.my[0]:null,mm=o&&o.my.length?o.my[o.my.length-1]:null;
    ck.push({txt:s.n+': ocupación del mes en Resumen = en serie mensual',a:k==null?0:k,b:mm==null?-1:mm,ok:k!=null&&mm!=null&&Math.abs(k-mm)<0.15,hard:false});
    ck.push({txt:s.n+': día de la semana y segmentos leídos',a:Object.keys(s.dow).length,b:7,ok:Object.keys(s.dow).length===7&&!!s.sdow.Month,hard:false});
  });
  return ck;
}

/* ============================ WEEKLY REVENUE REPORT ============================ */
// Excel semanal de Revenue: una hoja por semana (fecha en el nombre); cada hoja trae un bloque por mes (Jan…Dec, más Q1-Q4, H1, H2, año)
// con filas = segmentos de mercado y columnas = OTB · Locked Forecast · Budget · OTB año pasado · Actual año pasado · pick-up semanal.
const WK_BLOCKS=['01','02','03','Q1','04','05','06','Q2','H1','07','08','09','Q3','10','11','12','Q4','H2','Y'];
const WK_COLS={otb:[4,6],fc:[10,12],bud:[15,17],oly:[23,25],aly:[32,34],pu:[38,40],lpu:[42,44]};   // [hab., revenue] por columna de la hoja
const WK_CANON={'individual':'Individual','group':'Group','grand total':'Grand Total','no show':'No Show','complimentary':'Complimentary','house use':'House Use'};
const WK_IND=['Transient','Corporate','Wholesale/Individual Tour','Package','IVANI / P&P Disc / Airline D'],WK_GRP=['Meetings','Leisure Groups'];
const WK_MID=['Transient','Corporate','Package','Meetings','Leisure Groups'];
const WK_MES3=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const MESN_ES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const MON3={JAN:1,FEB:2,MAR:3,APR:4,MAY:5,JUN:6,JUL:7,AUG:8,SEP:9,OCT:10,NOV:11,DEC:12};
const R0=x=>Math.round(x);
const n0=(sh,r,c)=>{const v=cell(sh,r,c);return typeof v==='number'&&isFinite(v)?v:0};
function nvSheetDate(name){const m=/^\s*(\d{1,2})\s?([A-Za-z]{3})(\d{2})\b/.exec(name||'');if(!m)return'';const mo=MON3[m[2].toUpperCase()];return mo?'20'+m[3]+'-'+p2(mo)+'-'+p2(+m[1]):''}
const wkRec=(sh,r)=>{const o={};Object.keys(WK_COLS).forEach(k=>{const[a,b]=WK_COLS[k];o[k]=[R0(n0(sh,r,a)),R2(n0(sh,r,b))]});return o};
// Una hoja del Weekly → {print, months:{'YYYY-MM':{order,seg,tot,occ,rp}}, year:tot}. sh: {fila:{col:valor}} (formato de gxRead).
function nvParseWeeklySheet(sh,year){
  const rows=rowsList(sh),hs=rows.filter(r=>str(sh,r,4)==='OTB'&&/LOCKED FORECAST/i.test(str(sh,r,10)));
  if(hs.length<WK_BLOCKS.length)throw new Error('No encuentro los '+WK_BLOCKS.length+' bloques mensuales del Weekly (veo '+hs.length+').');
  const out={months:{},year:null,print:''};
  const pv=nn(sh,2,16);if(pv)out.print=new Date(Math.round((pv-25569)*864e5)).toISOString().slice(0,10);
  hs.slice(0,WK_BLOCKS.length).forEach((h,i)=>{
    const key=WK_BLOCKS[i],B={order:[],seg:{},tot:null,occ:null,rp:null};
    for(let r=h+3;r<=h+36;r++){
      const raw=str(sh,r,3);if(!raw)continue;const l=raw.toLowerCase();
      if(/^occupancy/.test(l)){B.occ=['otb','fc','bud','oly','aly'].map(k=>R2(n0(sh,r,WK_COLS[k][0])));B.rp=['otb','fc','bud','oly','aly'].map(k=>R2(n0(sh,r,WK_COLS[k][1])));break}
      const nm=WK_CANON[l]||raw.replace(/\s+/g,' ').trim();
      B.seg[nm]=wkRec(sh,r);B.order.push(nm);
      if(nm==='Grand Total')B.tot=B.seg[nm];
    }
    if(key==='Y')out.year=B;else if(/^\d\d$/.test(key))out.months[year+'-'+key]=B;
  });
  return out;
}
// Cuadre interno de un mes: los totales se guardan siempre desde la fila «Grand Total» del informe; si no cuadra, avisa pero no bloquea.
function nvCheckWeeklyMonth(key,B,label){
  const ck=[],S=B.seg,g=(n,k,j)=>S[n]?S[n][k][j]:0,sumN=(a,k,j)=>a.reduce((s,n)=>s+g(n,k,j),0);
  const add=(txt,a,b,tol)=>ck.push({txt:label+': '+txt,a,b,ok:Math.abs(a-b)<=tol,hard:false,eur:true});
  if(!B.tot){ck.push({txt:label+': falta la fila Grand Total',a:0,b:1,ok:false,hard:true});return ck}
  ['Individual','Group','No Show','Complimentary','House Use'].forEach(n=>{if(!S[n])S[n]={otb:[0,0],fc:[0,0],bud:[0,0],oly:[0,0],aly:[0,0],pu:[0,0],lpu:[0,0]}});
  const top=['Individual','Group','No Show','Complimentary','House Use'];
  add('Individual + Group + extras = total hotel (hab. OTB)',sumN(top,'otb',0),g('Grand Total','otb',0),0);
  add('Individual + Group + extras = total hotel (revenue OTB)',sumN(top,'otb',1),g('Grand Total','otb',1),1.5);
  add('Individual + Group + extras = total hotel (revenue Locked FC)',sumN(top,'fc',1),g('Grand Total','fc',1),1.5);
  add('Suma de segmentos = Individual + Group (revenue OTB)',sumN(WK_IND,'otb',1)+sumN(WK_GRP,'otb',1),g('Individual','otb',1)+g('Group','otb',1),1.5);
  return ck;
}
// ¿Esta hoja del libro es una foto semanal de Revenue? (hoy hay ~100 hojas, casi todas ocultas)
const isWeeklyNames=names=>(names||[]).filter(x=>!!nvSheetDate(x)).length>=8;
// Lector de hojas bajo demanda (el libro tiene ~100 hojas de 800×115: solo se descomprimen las que hacen falta)
async function nvXlsxOpen(file){
  const z=await puZip(await file.arrayBuffer());
  const wb=await z.get('xl/workbook.xml'),rels=await z.get('xl/_rels/workbook.xml.rels');
  if(!wb||!rels)throw new Error('Este Excel no tiene el formato esperado.');
  const rid={};for(const m of rels.matchAll(/<Relationship\b[^>]*>/g)){const a=m[0],i=/\bId="([^"]+)"/.exec(a),t=/\bTarget="([^"]+)"/.exec(a);if(i&&t)rid[i[1]]=t[1]}
  const sheets=[];for(const m of wb.matchAll(/<sheet\b[^>]*>/g)){const a=m[0],n=/\bname="([^"]*)"/.exec(a),r=/\br:id="([^"]+)"/.exec(a),s=/\bstate="(\w+)"/.exec(a);if(n&&r)sheets.push({name:puUnesc(n[1]),path:rid[r[1]],visible:!s||s[1]==='visible'})}
  let ss=null;
  const sst=async()=>{if(ss)return ss;ss=[];const x=await z.get('xl/sharedStrings.xml');if(x)for(const m of x.matchAll(/<si>([\s\S]*?)<\/si>/g)){let t='';for(const q of m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g))t+=q[1];ss.push(puUnesc(t))}return ss};
  return{sheets,async sheet(name,maxRow,maxCol){
    const s=sheets.find(x=>x.name===name);if(!s||!s.path)throw new Error('No encuentro la hoja «'+name+'».');
    const strs=await sst(),xml=await z.get(s.path.startsWith('/')?s.path.slice(1):'xl/'+s.path);if(!xml)throw new Error('No puedo leer la hoja «'+name+'».');const g={};
    for(const m of xml.matchAll(/<c r="([A-Z]+)(\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
      const r=+m[2];if(r>(maxRow||700)||m[4]==null)continue;const c=puCol(m[1]);if(c>(maxCol||60))continue;
      const t=/\bt="(\w+)"/.exec(m[3]),v=/<v>([\s\S]*?)<\/v>/.exec(m[4]);let val=null;
      if(t&&t[1]==='s'&&v)val=strs[+v[1]];else if(t&&t[1]==='inlineStr'){const x=/<t[^>]*>([\s\S]*?)<\/t>/.exec(m[4]);val=x?puUnesc(x[1]):null}
      else if(t&&(t[1]==='e'||t[1]==='b'))val=null;else if(t&&t[1]==='str')val=v?puUnesc(v[1]):null;else if(v){const f=parseFloat(v[1]);val=isFinite(f)?f:null}
      if(val!==null&&val!=='')(g[r]=g[r]||{})[c]=val}
    return g}};
}
// Carga completa: hoja más reciente + Locked FC del mes cerrado + histórico semanal. X = lector de hojas (nvXlsxOpen); prev = HOT.wk guardado.
async function nvWeeklyLoad(X,prev){
  const snaps=X.sheets.map((s,i)=>({name:s.name,visible:s.visible,pos:i,date:nvSheetDate(s.name)})).filter(s=>s.date);
  if(!snaps.length)throw new Error('No encuentro hojas con fecha en el Weekly.');
  const pool=snaps.some(s=>s.visible)?snaps.filter(s=>s.visible):snaps;
  pool.sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:b.pos-a.pos);
  const latest=pool[0],year=+latest.date.slice(0,4),cache={};
  const get=async s=>{if(cache[s.name])return cache[s.name];const O=nvParseWeeklySheet(await X.sheet(s.name,700,60),+s.date.slice(0,4));O.months=YR.wkYears(O.months,window.__HOT);return cache[s.name]=O}; // en diciembre y enero el informe mezcla dos años
  const cur=await get(latest),asof=latest.date,ck=[];
  const curKey=asof.slice(0,7),cm=+curKey.slice(5),addM=(k,n)=>{const t=new Date(Date.UTC(+k.slice(0,4),+k.slice(5,7)-1+n,1));return t.toISOString().slice(0,7)},prevKey=addM(curKey,-1);
  if(!cur.months[curKey])throw new Error('La hoja «'+latest.name+'» no trae el mes '+curKey+'.');
  // Locked FC del mes cerrado: si en la hoja más reciente ya lo han pisado con el real, se busca la última hoja anterior donde sigue bloqueado
  const lock=Object.assign({},prev&&prev.lock||{});
  if(prevKey&&cur.months[prevKey]){
    const P=cur.months[prevKey],t=P.tot;
    const differs=B=>B&&B.tot&&(B.tot.fc[0]!==B.tot.otb[0]||Math.abs(B.tot.fc[1]-B.tot.otb[1])>0.5)&&B.tot.fc[0]>0;
    if(differs(P))lock[prevKey]={from:latest.name,seg:Object.fromEntries(P.order.map(n=>[n,P.seg[n].fc]))};
    else if(!lock[prevKey]){
      const first=prevKey+'-01',cand=snaps.filter(s=>s.date<asof&&s.date>=addDays(first,-45)).sort((a,b)=>{
        const ea=/\b(END|CIERRE)\b/i.test(a.name)?1:0,eb=/\b(END|CIERRE)\b/i.test(b.name)?1:0;
        return eb-ea||(a.date<b.date?1:a.date>b.date?-1:b.pos-a.pos)}).slice(0,6);
      for(const s of cand){const o=await get(s),B=o.months[prevKey];if(differs(B)){lock[prevKey]={from:s.name,seg:Object.fromEntries(B.order.map(n=>[n,B.seg[n].fc]))};break}}
    }
    ck.push(lock[prevKey]?{txt:'Locked Forecast de '+WK_MES3[+prevKey.slice(5)-1]+' tomado de la hoja «'+lock[prevKey].from+'» ('+fmt(lock[prevKey].seg['Grand Total'][0])+' hab. · '+fmt(lock[prevKey].seg['Grand Total'][1])+' €)',ok:true,hard:false}
      :{txt:'No encuentro el Locked Forecast de '+WK_MES3[+prevKey.slice(5)-1]+' sin pisar: el cierre se compara solo con Budget y año anterior',a:0,b:1,ok:false,hard:false});
  }
  // histórico semanal (cómo evolucionan OTB y forecast de cada mes semana a semana); la primera vez se siembra con las hojas visibles
  const hist=(prev&&prev.hist||[]).filter(h=>h.a!==asof);
  const histOf=(a,O)=>({a,m:Object.fromEntries(Object.keys(O.months).map(k=>{const t=O.months[k].tot;return[k,{o:t.otb,f:t.fc,l:t.oly}]}))});
  hist.push(histOf(asof,cur));
  if(!(prev&&prev.hist&&prev.hist.length)){
    for(const s of pool.slice(1,8)){if(s.date>=asof||s.date.slice(0,4)!==String(year)||s.date<addDays(asof,-42)||hist.some(h=>h.a===s.date))continue;try{hist.push(histOf(s.date,await get(s)))}catch(e){}}
  }
  hist.sort((a,b)=>a.a<b.a?-1:1);
  // meses con detalle por segmento: el cerrado, el actual y los dos siguientes
  const detail=[prevKey,curKey,addM(curKey,1),addM(curKey,2)].filter(k=>k&&cur.months[k]);
  const months={},seg={};
  Object.keys(cur.months).forEach(k=>{const B=cur.months[k];months[k]={tot:B.tot,occ:B.occ,rp:B.rp};
    if(detail.includes(k)){const o={};B.order.forEach(n=>{const r=Object.assign({},B.seg[n]);if(k===prevKey&&lock[k]&&lock[k].seg[n])r.fc=lock[k].seg[n];o[n]=r});seg[k]={order:B.order,seg:o};
      if(k===prevKey&&lock[k]&&lock[k].seg['Grand Total'])months[k].tot=Object.assign({},B.tot,{fc:lock[k].seg['Grand Total']})}});
  // cuadres internos (mes cerrado y mes actual)
  const MN=k=>WK_MES3[+k.slice(5)-1];
  [prevKey,curKey].filter(k=>k&&cur.months[k]).forEach(k=>nvCheckWeeklyMonth(k,cur.months[k],MN(k)).forEach(c=>ck.push(c)));
  const lockOut={};Object.keys(lock).forEach(k=>{lockOut[k]={from:lock[k].from,seg:lock[k].seg}});
  return{wk:{asof,sheet:latest.name,print:cur.print,cur:curKey,prevKey,months,seg,lock:lockOut,hist:hist.slice(-60)},checks:ck,sheetsRead:Object.keys(cache).length};
}
const addDays=(s,n)=>{const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};

/* ===================== reconocimiento de archivos ===================== */
// Devuelve 'rf' | 'rs' | 'star' | ''. names: hojas del Excel (si ya se leyeron).
const PDFC=typeof WeakMap!=='undefined'?new WeakMap():null;
async function pagesOf(f){const GX=root.__GX;if(PDFC&&PDFC.has(f))return PDFC.get(f);const pg=await GX.flashReadPdf(f);if(PDFC)PDFC.set(f,pg);return pg}
async function nvKind(f,names){
  try{
    if(/\.xlsx$/i.test(f.name)){
      if(names&&names.includes('Table of Contents')&&names.some(x=>/^Glance_\d/.test(x)))return'star';
      if(names&&isWeeklyNames(names))return'wk';
      if(!names&&/Weekly[_ ]?Revenue/i.test(f.name))return'wk';
      if(!names&&/Monthly[_ ]?STAR/i.test(f.name))return'star';
      return'';
    }
    if(!/\.pdf$/i.test(f.name))return'';
    const GX=root.__GX;if(!GX||!GX.flashReadPdf)return'';
    const pg=await pagesOf(f),head=rowsOf(pg.slice(0,1)).slice(0,8).map(r=>r.text).join(' ');
    if(/Rooms Flash/i.test(head))return'rf';
    if(/Reservation Summary/i.test(head))return'rs';
    return'';
  }catch(e){return''}
}

/* ===================== interfaz y guardado en la app ===================== */
let ST=null;
(function(){const st=document.createElement('style');st.textContent='.fchk li.wa{color:#b25e00;font-weight:600}';document.head.appendChild(st)})();
const NAMES={rf:'Rooms Flash',rs:'Reservation Summary',star:'Monthly STAR',wk:'Weekly Revenue Report'};
function G(){return root.__GX}
function chkHtml(cks){
  const bad=cks.filter(c=>!c.ok&&c.eur);
  return'<ul class="fchk">'+cks.map(c=>{const w=!c.ok&&c.eur,cls=c.ok?'ok':(w?'wa':(c.hard===false?'wn':'ko')),ic=c.ok?'✓':w?'⚠':c.hard===false?'ℹ':'✗';
    const df=w&&isFinite(c.a)&&isFinite(c.b)?' <b>(dif. '+fmt(Math.round((c.a-c.b)*100)/100)+' €)</b>':'';
    return`<li class="${cls}">${ic} ${esc(c.txt)} <i>${typeof c.a==='number'?fmt(c.a)+(c.b!=null?' / '+fmt(c.b):''):''}</i>${df}</li>`}).join('')+'</ul>'
    +(bad.length?'<div class="fwarn">⚠ Hay '+bad.length+' cuadre'+(bad.length>1?'s':'')+' que no coincide'+(bad.length>1?'n':'')+' exactamente. Suele ser un redondeo del informe. Al guardar se usan los <b>totales y acumulados del informe</b> (no la suma de las líneas). Puedes guardar y publicar igualmente.</div>':'')}
function btns(ok,kind){const g=G();return`<div class="fbtns"><button class="fb" onclick="flashClose()">Cancelar</button><button class="fb" ${ok?'':'disabled'} onclick="nuevosCommit(false)">Guardar</button><button class="fb primary" ${ok?'':'disabled'} onclick="nuevosCommit(true)">${g.ghConfigured()?'Guardar y publicar para todos':'Guardar y descargar para publicar'}</button></div>`}
function fail(e,body){console.error(e);body.innerHTML=`<div class="ferr">${esc(e.message||String(e))}</div><div class="fbtns"><button class="fb" onclick="dataOpen()">Reintentar</button></div>`}

root.nuevosKind=nvKind;
root.nuevosHandle=async function(kind,file){
  const g=G(),body=g.$f('flashBody');
  if(!g.HOT||!g.PUB){body.innerHTML='<div class="ferr">Este usuario no puede cargar datos del hotel.</div>';return}
  body.innerHTML='<p class="fp">Leyendo «'+esc(file.name)+'»…</p>';g.$f('flashTitle').textContent='Cargar '+NAMES[kind];
  try{
    if(kind==='rf'){
      const F=nvParseRoomsFlash(await pagesOf(file)),rec=nvRfRecord(F);
      const HOT=g.HOT,had=(HOT.rf&&HOT.rf.days&&HOT.rf.days[F.date]);
      // cuadre con el Revenue Flash del mismo día (si ya está cargado)
      const D=HOT.days&&HOT.days[F.date],ck=F.checks.slice();
      const th=F.tot['Total Hotel'];
      if(D&&th){ck.push({txt:'Revenue de habitaciones del día = el del Revenue Flash cargado',a:th.t[0],b:D.rr,ok:Math.abs(th.t[0]-D.rr)<=2,hard:false});
        const oc=F.stats['Total Rooms Occupied'];if(oc&&D.oc!=null)ck.push({txt:'Habitaciones ocupadas del día = las del Revenue Flash',a:oc.t[0],b:D.oc,ok:oc.t[0]===D.oc,hard:false})}
      else ck.push({txt:'El Revenue Flash de ese día aún no está cargado: no puedo cuadrar los totales',a:0,b:1,ok:false,hard:false});
      F.checks=ck;ST={kind,F,rec,file:file.name};
      const T=F.tot,fmt1=r=>r?fmt(r[0])+' €':'—';
      body.innerHTML=`<div class="fmeta"><b>Rooms Flash del ${F.date.slice(8)}/${F.date.slice(5,7)}/${F.date.slice(0,4)}</b><span>${esc(file.name)}</span></div>
      <p class="fp">Hoy: hotel ${fmt1(T['Total Hotel']&&T['Total Hotel'].t)} (individuales ${fmt1(T['Total Individual Segments']&&T['Total Individual Segments'].t)} · grupos ${fmt1(T['Total Group Segments']&&T['Total Group Segments'].t)}). Acumulado del mes: ${fmt1(T['Total Hotel']&&T['Total Hotel'].p)} frente a Budget ${T['Total Hotel']?fmt(T['Total Hotel'].p[3])+' €':'—'}. ${Object.keys(F.seg).length} segmentos.</p>
      ${chkHtml(ck)}${had?'<div class="fwarn">ℹ Ya hay un Rooms Flash de ese día: se sustituirá.</div>':''}${btns(ck.filter(c=>c.hard!==false).every(c=>c.ok),kind)}`;
    }else if(kind==='rs'){
      const S=nvParseResSummary(await pagesOf(file));ST={kind,S,file:file.name};
      const I=c=>RS_COLS.indexOf(c)+1,A=S.asof,fut=S.rows.filter(r=>r[0]>=A),sum=c=>fut.reduce((s,r)=>s+r[I(c)],0);
      const had=g.HOT.rs&&g.HOT.rs.snaps&&g.HOT.rs.snaps.some(x=>x.asof===S.asof);
      body.innerHTML=`<div class="fmeta"><b>Reservation Summary del ${A.slice(8)}/${A.slice(5,7)}/${A.slice(0,4)} ${esc(S.time)}</b><span>${esc(file.name)}</span></div>
      <p class="fp">${S.rows.length} noches (${S.rows[0][0].slice(8)}/${S.rows[0][0].slice(5,7)} → ${S.rows[S.rows.length-1][0].slice(8)}/${S.rows[S.rows.length-1][0].slice(5,7)}/${S.rows[S.rows.length-1][0].slice(2,4)}) · ${fmt(sum('tot'))} habitaciones-noche en libros (${fmt(sum('ind'))} individuales, ${fmt(sum('bpu'))} bloque con pickup, ${fmt(sum('bnpu'))} bloque sin pickup) · ${fmt(sum('adl'))} adultos y ${fmt(sum('chl'))} niños · ${fmt(sum('rev'))} € de room revenue.</p>
      ${chkHtml(S.checks)}${had?'<div class="fwarn">ℹ Ya hay una foto de ese día: se sustituirá.</div>':''}${btns(S.checks.filter(c=>c.hard!==false).every(c=>c.ok),kind)}`;
    }else if(kind==='wk'){
      const X=await nvXlsxOpen(file),W=await nvWeeklyLoad(X,g.HOT.wk);ST={kind,W,file:file.name};
      const wk=W.wk,m=wk.months,had=g.HOT.wk&&g.HOT.wk.asof===wk.asof,mn=k=>MESN_ES[+k.slice(5)-1];
      const pt=wk.prevKey&&m[wk.prevKey]&&m[wk.prevKey].tot,ct=m[wk.cur]&&m[wk.cur].tot;
      const t1=pt?`Cierre de ${mn(wk.prevKey)}: ${fmt(pt.otb[0])} hab. · ${fmt(pt.otb[1])} € frente al Locked FC ${fmt(pt.fc[1])} € (${pt.fc[1]?(pt.otb[1]>=pt.fc[1]?'+':'−')+fmt(Math.abs(pt.otb[1]-pt.fc[1]))+' €':'sin FC'}). `:'';
      const t2=ct?`${mn(wk.cur)}: OTB ${fmt(ct.otb[0])} hab. · ${fmt(ct.otb[1])} € frente al Locked FC ${fmt(ct.fc[0])} hab. · ${fmt(ct.fc[1])} €: faltan ${fmt(ct.fc[0]-ct.otb[0])} hab. y ${fmt(ct.fc[1]-ct.otb[1])} €.`:'';
      body.innerHTML=`<div class="fmeta"><b>Weekly Revenue Report · hoja ${esc(wk.sheet)}</b><span>${esc(file.name)}</span></div>
      <p class="fp">${t1}${t2}</p>
      ${chkHtml(W.checks)}${had?'<div class="fwarn">ℹ Ya hay un Weekly de esa semana: se sustituirá.</div>':''}${btns(W.checks.filter(c=>c.hard!==false).every(c=>c.ok),kind)}`;
    }else{
      const sheets=await g.gxRead(file,30),S=nvParseStar(sheets);ST={kind,S,file:file.name};
      const had=g.HOT.star&&g.HOT.star.months&&g.HOT.star.months[S.month];
      const kp=S.sets.map(s=>{const o=s.kpi.occ,a=s.kpi.adr,r=s.kpi.revpar;const f=x=>x&&x.my&&x.comp?x.my[0]+' / '+x.comp[0]:'—';return`<tr><td>${esc(s.n)}</td><td>${f(o)}</td><td>${f(a)}</td><td>${f(r)}</td></tr>`}).join('');
      body.innerHTML=`<div class="fmeta"><b>Monthly STAR · ${S.month.slice(5)}/${S.month.slice(0,4)}</b><span>${esc(file.name)}</span></div>
      <p class="fp">${S.sets.length} sets competitivos. Mes del informe, mi hotel / el set:</p>
      <table class="fchk" style="width:100%;font-size:.8rem;border-collapse:collapse"><tr><th align="left">Set</th><th>Ocupación %</th><th>ADR €</th><th>RevPAR €</th></tr>${kp}</table>
      ${chkHtml(S.checks)}${had?'<div class="fwarn">ℹ Ya hay un STAR de ese mes: se sustituirá.</div>':''}${btns(S.checks.filter(c=>c.hard!==false).every(c=>c.ok),kind)}`;
    }
  }catch(e){fail(e,body)}
};
root.nuevosCommit=async function(publish){
  const g=G();if(!ST)return;const {HOT,HST,PUB,hotDraftSave,flashClose,hRender,hotelPublish,ghConfigured,toast}=g,upd=new Date().toISOString(),by=PUB.name;let what='';
  if(ST.kind==='rf'){
    const F=ST.F,rf=HOT.rf=HOT.rf||{days:{}};rf.days[F.date]=ST.rec;
    rf.last={d:F.date,upd,by,seg:F.seg,tot:F.tot,stats:F.stats};      // el último, completo (con acumulado del mes)
    const ks=Object.keys(rf.days).sort();while(ks.length>800)delete rf.days[ks.shift()];
    what='Rooms Flash '+F.date;
  }else if(ST.kind==='rs'){
    const S=ST.S,I=c=>RS_COLS.indexOf(c)+1,rs=HOT.rs=HOT.rs||{snaps:[],pace:{}};
    // foto completa (solo las dos últimas, comprimida por columnas) + ritmo por antelación de cada noche
    rs.cols=RS_COLS;rs.asof=S.asof;rs.time=S.time;rs.upd=upd;rs.by=by;rs.src=ST.file;rs.rows=S.rows.map(r=>r.map((v,i)=>i?R2(v):v));
    const sm=S.rows.filter(r=>r[0]>=S.asof).reduce((o,r)=>{o.tot+=r[I('tot')];o.ind+=r[I('ind')];o.adl+=r[I('adl')];o.chl+=r[I('chl')];o.rev+=r[I('rev')];return o},{tot:0,ind:0,adl:0,chl:0,rev:0});
    rs.snaps=(rs.snaps||[]).filter(x=>x.asof!==S.asof);rs.snaps.push({asof:S.asof,time:S.time,upd,by,sum:{tot:Math.round(sm.tot),ind:Math.round(sm.ind),adl:Math.round(sm.adl),chl:Math.round(sm.chl),rev:Math.round(sm.rev)}});
    rs.snaps.sort((a,b)=>a.asof<b.asof?-1:1);rs.snaps=rs.snaps.slice(-120);
    const t0=Date.parse(S.asof+'T12:00:00Z');
    S.rows.forEach(r=>{if(r[0]<S.asof)return;const L=Math.round((Date.parse(r[0]+'T12:00:00Z')-t0)/864e5),bk=nvBucket(L);
      if(bk){const c=(rs.pace[r[0]]=rs.pace[r[0]]||{}),old=c[bk.b];if(!old||bk.d<=old[6])c[bk.b]=[r[I('tot')],r[I('ind')],r[I('adl')],r[I('chl')],R2(r[I('rev')]),r[I('bnpu')],bk.d]}});
    Object.keys(rs.pace).forEach(k=>{if(k<S.asof.slice(0,4)+'-01-01'&&k<new Date(Date.now()-400*864e5).toISOString().slice(0,10))delete rs.pace[k]});
    what='Reservation Summary '+S.asof;
  }else if(ST.kind==='wk'){
    HOT.wk=Object.assign({upd,by,src:ST.file},ST.W.wk);
    what='Weekly '+ST.W.wk.asof;
  }else{
    const S=ST.S,star=HOT.star=HOT.star||{months:{}};
    star.months[S.month]={upd,by,src:ST.file,sets:S.sets};
    // el último informe se guarda entero; los anteriores solo con resumen, series mensuales e índices (lo demás vuelve a venir en el siguiente)
    const ms=Object.keys(star.months).sort();ms.slice(0,-1).forEach(k=>{star.months[k].sets.forEach(x=>{delete x.sdow;delete x.dow;delete x.seg})});
    ms.slice(0,-12).forEach(k=>delete star.months[k]);
    star.last=S.month;
    what='STAR '+S.month;
  }
  HOT.loads=(HOT.loads||[]).slice(-60);HOT.loads.push({at:upd,what,by});
  ST=null;HST.dirty=true;await hotDraftSave();flashClose();hRender();
  if(publish){const ok=await hotelPublish();if(ok&&ghConfigured())toast(what+' publicado ✓',6000)}else toast(what+' guardado en este dispositivo.');
  if(root.DatosUI&&document.getElementById('dq')&&document.body.dataset.view==='dq')DatosUI.render();
};

root.__NV={nvParseWeeklySheet,nvWeeklyLoad,nvXlsxOpen,nvSheetDate,nvCheckWeeklyMonth,nvParseRoomsFlash,nvRfRecord,nvParseResSummary,nvParseStar,nvKind,rowsOf,RS_COLS,NV_LEADS,nvBucket,num};
if(typeof module!=='undefined')module.exports=root.__NV;
})();

/* ===================== VISTAS: dónde se ven Rooms Flash, Reservation Summary y STAR =====================
   Sin pestañas nuevas: Habitaciones gana «Por segmento de mercado» y «Frente al mercado (STAR)»;
   Previsión F&B gana «F&B esperado con huéspedes en casa» (Reservation Summary × gasto por huésped). */
(function(){
'use strict';
const root=typeof window!=='undefined'?window:globalThis;
const nf=(v,d)=>Number(v||0).toLocaleString('de-DE',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});
const sg=(v,d)=>{const e=d?0.0001:0.5;return(v>e?'+':v<-e?'−':'')+nf(Math.abs(v),d)};
const cl=v=>v>=0?'pos':'neg';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const card=(t,r,b)=>`<section class="card hcard"><div class="cardHead"><h2>${t}</h2><span class="muted">${r||''}</span></div><div class="cardBody">${b}</div></section>`;
const bul=a=>'<ul class="hbul">'+a.filter(Boolean).map(t=>`<li>${t}</li>`).join('')+'</ul>';
const DN=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
const MESN=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const addD=(s,n)=>{const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const dowOf=s=>new Date(s+'T12:00:00Z').getUTCDay();
const fdm=s=>s.slice(8,10)+'/'+s.slice(5,7);
const med=a=>{if(!a.length)return 0;const s=a.slice().sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const sum=a=>a.reduce((s,v)=>s+v,0);
const th='style="text-align:right"',thl='style="text-align:left"';

/* ---------- 0 · Weekly Revenue Report: cierre del mes anterior y forecast del mes en curso, por segmento ---------- */
const WK_ROWS=[['Transient','Transient',1],['Corporate','Corporate',1],['Wholesale/Individual Tour','Wholesale / Tour operador',1],['Package','Packages',1],['IVANI / P&P Disc / Airline D','IVANI / P&P / Airline',1],['Individual','Individual',0],
  ['Meetings','Meetings',1],['Leisure Groups','Leisure groups',1],['Group','Group',0],['No Show','No show',1],['@free','Cortesía / house use',1],['Grand Total','Total hotel',0]];
const Z7={otb:[0,0],fc:[0,0],bud:[0,0],oly:[0,0],aly:[0,0],pu:[0,0],lpu:[0,0]};
const recAdd=(a,b)=>{const o={};Object.keys(Z7).forEach(k=>o[k]=[(a[k]||[0,0])[0]+(b[k]||[0,0])[0],(a[k]||[0,0])[1]+(b[k]||[0,0])[1]]);return o};
function wkRows(wk,key){
  const S=wk.seg&&wk.seg[key]&&wk.seg[key].seg;if(!S||!S['Grand Total'])return null;
  return WK_ROWS.map(([n,lab,lv])=>{const r=n==='@free'?recAdd(S['Complimentary']||Z7,S['House Use']||Z7):(S[n]||Z7);return{n,lab,lv,r}}).filter(x=>x.lv===0||x.r.otb[0]||x.r.otb[1]||x.r.fc[0]||x.r.fc[1]||x.r.oly[1]||x.r.bud[1]);
}
const pc=(a,b)=>b?sg((a/b-1)*100,1)+'%':'—';
const dayEnd=s=>{const y=+s.slice(0,4),m=+s.slice(5,7);return new Date(Date.UTC(y,m,0)).getUTCDate()};
function wkCloseHtml(wk){
  const key=wk.prevKey,rows=key&&wkRows(wk,key);if(!rows)return'';
  const lab=MESN[+key.slice(5)-1],lk=wk.lock&&wk.lock[key],T=rows[rows.length-1].r,
    rn=T.otb[0],rev=T.otb[1],adr=rn?rev/rn:0,fRn=T.fc[0],fRev=T.fc[1],fAdr=fRn?fRev/fRn:0;
  const hasF=!!lk&&fRev>0,dF=rev-fRev,vol=(rn-fRn)*fAdr,rate=(adr-fAdr)*rn,dB=rev-T.bud[1],dL=rev-T.oly[1];
  const lines=rows.filter(x=>x.lv===1&&x.n!=='@free').map(x=>({lab:x.lab,d:x.r.otb[1]-x.r.fc[1],dn:x.r.otb[0]-x.r.fc[0]}));
  const worst=hasF?lines.slice().sort((a,b)=>a.d-b.d)[0]:null,best=hasF?lines.slice().sort((a,b)=>b.d-a.d)[0]:null;
  const g=n=>rows.find(x=>x.n===n),gi=g('Individual'),gg=g('Group');
  const items=[
    `Cierre de ${lab}: <b>${nf(rn)} hab. · ${nf(rev)} €</b> (ADR ${nf(adr,2)} €)${hasF?` frente al Locked FC de ${nf(fRn)} hab. · ${nf(fRev)} €: <span class="${cl(dF)}">${sg(dF)} €</span> (${pc(rev,fRev)}) · volumen <span class="${cl(vol)}">${sg(vol)} €</span> · precio <span class="${cl(rate)}">${sg(rate)} €</span>.`:'. No tengo el Locked FC sin pisar de ese mes, así que no puedo medir la desviación del forecast.'}`,
    T.bud[1]?`Frente a Budget (${nf(T.bud[0])} hab. · ${nf(T.bud[1])} €): <span class="${cl(dB)}">${sg(dB)} €</span> (${pc(rev,T.bud[1])}).`:'',
    T.oly[1]?`Frente a ${lab} del año pasado (${nf(T.oly[0])} hab. · ${nf(T.oly[1])} €): <span class="${cl(dL)}">${sg(dL)} €</span> (${pc(rev,T.oly[1])}); hab. <span class="${cl(rn-T.oly[0])}">${sg(rn-T.oly[0])}</span>, ADR ${nf(adr,2)} € frente a ${nf(T.oly[0]?T.oly[1]/T.oly[0]:0,2)} €.`:'',
    hasF&&gi&&gg?`Individual <span class="${cl(gi.r.otb[1]-gi.r.fc[1])}">${sg(gi.r.otb[1]-gi.r.fc[1])} €</span> vs FC · Group <span class="${cl(gg.r.otb[1]-gg.r.fc[1])}">${sg(gg.r.otb[1]-gg.r.fc[1])} €</span>.`:'',
    (()=>{const ns=rows.find(x=>x.n==='No Show');if(!hasF||!ns)return'';const d=ns.r.otb[1]-ns.r.fc[1];return Math.abs(d)>=2000&&Math.abs(d)>=0.25*Math.abs(dF)?`Ojo: el <b>No show</b> aporta ${sg(d)} € frente al FC (${nf(ns.r.otb[1])} € reales); sin él, el cierre queda en <span class="${cl(dF-d)}">${sg(dF-d)} €</span> frente al Locked FC.`:''})(),
    worst&&worst.d<0?`Mayor desvío negativo vs FC: <b>${esc(worst.lab)}</b> (${sg(worst.d)} € · ${sg(worst.dn)} hab.).`:'',best&&best.d>0?`Mayor desvío positivo vs FC: <b>${esc(best.lab)}</b> (${sg(best.d)} €).`:''
  ];
  const row=x=>{const r=x.r,a=r.otb[0]?r.otb[1]/r.otb[0]:0,f=hasF?r.otb[1]-r.fc[1]:null;
    return`<tr class="${x.lv?'':'hsub'}"><td class="vn">${x.lv?'':'<b>'}${esc(x.lab)}${x.lv?'':'</b>'}</td><td>${nf(r.otb[0])}</td><td>${nf(a,2)}</td><td>${nf(r.otb[1])}</td><td class="hm">${hasF?nf(r.fc[1]):'—'}</td><td class="${f==null?'':cl(f)}">${f==null?'—':sg(f)}</td><td class="hm ${cl(r.otb[1]-r.bud[1])}">${sg(r.otb[1]-r.bud[1])}</td><td class="hm ${cl(r.otb[1]-r.oly[1])}">${sg(r.otb[1]-r.oly[1])}</td><td class="hm ${cl(r.otb[1]-r.oly[1])}">${pc(r.otb[1],r.oly[1])}</td></tr>`};
  const tbl=`<div class="fscroll"><table class="ftab htab"><thead><tr><th ${thl}>Segmento</th><th>Hab.</th><th>ADR</th><th>Revenue</th><th class="hm">Locked FC</th><th>Δ vs FC</th><th class="hm">Δ vs Budget</th><th class="hm">Δ vs ${+key.slice(0,4)-1}</th><th class="hm">%</th></tr></thead><tbody>${rows.map(row).join('')}</tbody></table></div>`;
  return card('Cierre de '+lab+' por segmento','Weekly · hoja '+esc(wk.sheet),bul(items)+tbl+'<p class="hnote">Real = OTB del mes cerrado. Locked FC = el último forecast bloqueado antes de cerrar'+(lk?' (hoja «'+esc(lk.from)+'»)':'')+'. Volumen = (hab. reales − hab. FC) × ADR FC; precio = (ADR real − ADR FC) × hab. reales.</p>');
}
function wkFcHtml(wk){
  const LY=+wk.cur.slice(0,4)-1,key=wk.cur,rows=key&&wkRows(wk,key);if(!rows)return'';
  const lab=MESN[+key.slice(5)-1],asof=wk.print||wk.asof,left=Math.max(1,dayEnd(key)-(+asof.slice(8))+1);
  const calc=x=>{const r=x.r,o=r.otb,f=r.fc,gapRn=f[0]-o[0],gap=f[1]-o[1],lyRn=r.aly[0]-r.oly[0],lyRev=r.aly[1]-r.oly[1],pRn=o[0]+lyRn,pRev=o[1]+lyRev;
    const need=gapRn>0?gap/gapRn:null,risk=gap>0&&gap>Math.max(3000,1.15*Math.max(lyRev,0)),over=f[1]<o[1]-1000;
    return{x,o,f,gapRn,gap,need,lyRn,lyRev,pRn,pRev,risk,over,fVsP:f[1]-pRev}};
  const C=rows.map(calc),T=C[C.length-1],adrO=T.o[0]?T.o[1]/T.o[0]:0,adrF=T.f[0]?T.f[1]/T.f[0]:0,r=T.x.r;
  const puR=r.pu[0],puE=r.pu[1],perDay=T.gapRn>0?T.gapRn/left:0,hist=wk.hist||[],prevH=hist.slice().reverse().find(h=>h.a<wk.asof&&h.m[key]);
  const flags=C.filter(c=>c.x.lv===1&&c.risk).sort((a,b)=>b.gap-a.gap).slice(0,3),over=C.filter(c=>c.x.lv===1&&c.over).sort((a,b)=>(a.f[1]-a.o[1])-(b.f[1]-b.o[1])).slice(0,3);
  const needT=T.need;
  const items=[
    `Locked FC de ${lab}: <b>${nf(T.f[0])} hab. · ${nf(T.f[1])} €</b> (ADR ${nf(adrF,2)} €). OTB a ${fdm(asof)}: <b>${nf(T.o[0])} hab. · ${nf(T.o[1])} €</b> (ADR ${nf(adrO,2)} €), el ${T.f[1]?nf(T.o[1]/T.f[1]*100,0):0}% del FC.`,
    T.gapRn>0?`Faltan <b>${nf(T.gapRn)} hab. y ${nf(T.gap)} €</b>${needT?` → ADR necesario ${nf(needT,0)} € (${pc(needT,adrO)} sobre el OTB)`:''}. ${needT&&needT>adrO*1.15?'<span class="neg">Exige vender lo que queda bastante por encima del ADR actual.</span>':''}`:`El OTB ya cubre el FC en habitaciones (${sg(-T.gapRn)} hab. de margen).`,
    T.gapRn>0?`Quedan ${left} días: hacen falta <b>${nf(perDay,1)} hab./día</b> frente a ${nf(puR/7,1)} hab./día de pick-up de la última semana (${nf(puR)} hab. · ${nf(puE)} €${r.lpu[0]?'; misma semana de '+LY+': '+nf(r.lpu[0])+' hab.':''}).`:'',
    r.oly[0]?`OTB frente a ${lab} del año pasado a la misma fecha (${nf(r.oly[0])} hab. · ${nf(r.oly[1])} €): hab. <span class="${cl(T.o[0]-r.oly[0])}">${sg(T.o[0]-r.oly[0])}</span>, revenue <span class="${cl(T.o[1]-r.oly[1])}">${sg(T.o[1]-r.oly[1])} €</span> (${pc(T.o[1],r.oly[1])}), ADR ${nf(adrO,2)} € frente a ${nf(r.oly[0]?r.oly[1]/r.oly[0]:0,2)} €.`:'',
    r.aly[0]?`Al ritmo de ${LY} (entre esta fecha y el cierre sumó ${nf(T.lyRn)} hab. · ${nf(T.lyRev)} €) cerrarías en <b>${nf(T.pRn)} hab. · ${nf(T.pRev)} €</b>: el Locked FC queda <span class="${T.fVsP>0?'neg':'pos'}">${sg(T.fVsP)} €</span> (${pc(T.f[1],T.pRev)}) ${T.fVsP>0?'por encima':'por debajo'} de ese ritmo.`:'',
    prevH&&prevH.m[key]&&(prevH.m[key].f[1]!==T.f[1]||prevH.m[key].o[1]!==T.o[1])?`Desde el ${fdm(prevH.a)}: OTB <span class="${cl(T.o[1]-prevH.m[key].o[1])}">${sg(T.o[1]-prevH.m[key].o[1])} €</span> (${sg(T.o[0]-prevH.m[key].o[0])} hab.)${prevH.m[key].f[1]!==T.f[1]?` · Locked FC <b>${nf(prevH.m[key].f[1])} → ${nf(T.f[1])} €</b> (${sg(T.f[1]-prevH.m[key].f[1])} €)`:' · Locked FC sin cambios'}.`:'',
    (()=>{const ch=hist.slice().reverse().find(h=>h.a<wk.asof&&h.m[key]&&h.m[key].f[1]!==T.f[1]);return ch&&!(prevH&&prevH.m[key]&&prevH.m[key].f[1]!==T.f[1])?`El Locked FC se movió el ${fdm(ch.a)}: ${nf(ch.m[key].f[0])} hab. · ${nf(ch.m[key].f[1])} € → ahora ${nf(T.f[0])} hab. · ${nf(T.f[1])} € (<span class="${cl(T.f[1]-ch.m[key].f[1])}">${sg(T.f[1]-ch.m[key].f[1])} €</span>).`:''})(),
    flags.length?`<b>Desviaciones a vigilar</b> (el FC exige más pick-up del que logró ${LY} en el mismo tramo): ${flags.map(c=>`${esc(c.x.lab)} (faltan ${nf(c.gap)} € · ${LY} sumó ${nf(Math.max(c.lyRev,0))} €)`).join(' · ')}.`:'',
    over.length?`El OTB ya supera el FC en: ${over.map(c=>`${esc(c.x.lab)} (${sg(c.o[1]-c.f[1])} €)`).join(' · ')}; el forecast de esos segmentos se puede subir.`:''
  ];
  const row=c=>{const x=c.x;return`<tr class="${x.lv?'':'hsub'}"><td class="vn">${x.lv?'':'<b>'}${esc(x.lab)}${x.lv?'':'</b>'}${c.risk?' <span class="neg" title="El FC exige más pick-up que '+LY+'">⚠</span>':''}</td><td>${nf(c.o[0])}</td><td>${nf(c.o[1])}</td><td>${nf(c.f[1])}</td><td class="${cl(-c.gap)}">${nf(c.gapRn)}</td><td class="${cl(-c.gap)}">${nf(c.gap)}</td><td class="hm">${c.need?nf(c.need,0):'—'}</td><td class="hm">${nf(x.r.oly[1])}</td><td class="hm ${cl(c.o[1]-x.r.oly[1])}">${pc(c.o[1],x.r.oly[1])}</td><td class="hm">${nf(c.pRev)}</td><td class="hm ${c.fVsP>0?'neg':'pos'}">${sg(c.fVsP)}</td></tr>`};
  const tbl=`<div class="fscroll"><table class="ftab htab"><thead><tr><th ${thl}>Segmento</th><th>OTB hab.</th><th>OTB €</th><th>Locked FC €</th><th>Falta hab.</th><th>Falta €</th><th class="hm">ADR falta</th><th class="hm">OTB ${+key.slice(0,4)-1} €</th><th class="hm">Δ OTB</th><th class="hm">Ritmo ${+key.slice(0,4)-1} → cierre €</th><th class="hm">FC − ritmo</th></tr></thead><tbody>${C.map(row).join('')}</tbody></table></div>`;
  return card('Forecast de '+lab+': del OTB al Locked FC','Weekly · hoja '+esc(wk.sheet),bul(items)+tbl+'<p class="hnote">Falta = Locked FC − OTB. Ritmo del año pasado = OTB actual + lo que '+LY+' sumó entre la misma fecha y el cierre (Actual LY − OTB LY). ⚠ = el FC de ese segmento exige más pick-up (+15 %) del que logró '+LY+'. Es una señal para revisar, no una predicción.</p>');
}
function wkYearHtml(wk){
  const ks=Object.keys(wk.months||{}).filter(k=>k>wk.cur).sort();if(!ks.length)return'';
  const row=k=>{const t=wk.months[k].tot;if(!t)return'';const o=t.otb,f=t.fc,l=t.oly,b=t.bud,a=o[0]?o[1]/o[0]:0,la=l[0]?l[1]/l[0]:0;
    return`<tr><td class="vn">${MESN[+k.slice(5)-1]}</td><td>${nf(o[0])}</td><td>${nf(o[1])}</td><td>${nf(a,0)}</td><td>${nf(f[1])}</td><td>${f[1]?nf(o[1]/f[1]*100,0)+'%':'—'}</td><td class="hm">${nf(l[1])}</td><td class="hm ${cl(o[1]-l[1])}">${pc(o[1],l[1])}</td><td class="hm">${nf(la,0)}</td><td class="hm">${nf(b[1])}</td></tr>`};
  const tbl=`<div class="fscroll"><table class="ftab htab"><thead><tr><th ${thl}>Mes</th><th>OTB hab.</th><th>OTB €</th><th>ADR</th><th>Locked FC €</th><th>OTB/FC</th><th class="hm">OTB ${+wk.cur.slice(0,4)-1} €</th><th class="hm">Δ OTB</th><th class="hm">ADR ${+wk.cur.slice(0,4)-1}</th><th class="hm">Budget €</th></tr></thead><tbody>${ks.map(row).join('')}</tbody></table></div>`;
  return card('Resto del año: OTB frente a forecast y año pasado','Weekly · hoja '+esc(wk.sheet),tbl);
}
function wkHtml(wk){if(!wk||!wk.months||!wk.cur)return'';return wkCloseHtml(wk)+wkFcHtml(wk)+wkYearHtml(wk)}

/* ---------- 1 · Rooms Flash: revenue por segmento frente a Budget y año anterior ---------- */
function rfLine(k,p){
  const rev=p[0],rn=p[1],bRev=p[3],bRn=p[4],lRev=p[6],lRn=p[7];
  const adr=rn?rev/rn:0,bAdr=bRn?bRev/bRn:0,lAdr=lRn?lRev/lRn:0;
  return{k,rev,rn,adr,bRev,bRn,bAdr,lRev,lRn,lAdr,vol:(rn-bRn)*bAdr,rate:rn?(adr-bAdr)*rn:0,dB:rev-bRev,dL:rev-lRev};
}
function rfHtml(rf,appBud){
  if(!rf||!rf.seg||!rf.tot)return'';
  const tm=rf.tot['Total Market Segments']||rf.tot['Total Hotel'];if(!tm||!tm.p)return'';
  const segs=Object.keys(rf.seg).map(k=>rfLine(k,rf.seg[k].p)).filter(r=>r.rev||r.bRev||r.lRev);
  if(!segs.length)return'';
  const T=rfLine('Total',tm.p),vol=sum(segs.map(r=>r.vol)),rate=sum(segs.map(r=>r.rate));
  segs.sort((a,b)=>Math.abs(b.dB)-Math.abs(a.dB));
  const top=segs.slice(0,8),rest=segs.slice(8);
  if(rest.length){const R={k:'Resto ('+rest.length+' segmentos)'};['rev','rn','bRev','bRn','vol','rate','dB','dL','lRev'].forEach(f=>R[f]=sum(rest.map(r=>r[f])));R.adr=R.rn?R.rev/R.rn:0;top.push(R)}
  const row=r=>`<tr><td class="vn">${esc(r.k)}</td><td>${nf(r.rn)}</td><td>${nf(r.adr,2)}</td><td>${nf(r.rev)}</td><td class="${cl(r.dB)}">${sg(r.dB)}</td><td class="hm ${cl(r.vol)}">${sg(r.vol)}</td><td class="hm ${cl(r.rate)}">${sg(r.rate)}</td><td class="hm ${cl(r.dL)}">${sg(r.dL)}</td></tr>`;
  const neg=segs.filter(r=>r.dB<0).sort((a,b)=>a.dB-b.dB)[0],pos=segs.filter(r=>r.dB>0).sort((a,b)=>b.dB-a.dB)[0];
  const ind=rf.tot['Total Individual Segments'],grp=rf.tot['Total Group Segments'];
  const g=(t)=>t&&t.p?{rev:t.p[0],b:t.p[3],l:t.p[6]}:null,gi=g(ind),gg=g(grp);
  const items=[
    `Acumulado del mes a ${fdm(rf.d)}: <b>${nf(T.rev)} €</b> frente a Budget ${nf(T.bRev)} € (<span class="${cl(T.dB)}">${sg(T.dB)} €</span>): volumen <span class="${cl(vol)}">${sg(vol)} €</span> · precio <span class="${cl(rate)}">${sg(rate)} €</span>.`,
    T.lRev?`Frente al año anterior: <span class="${cl(T.dL)}">${sg(T.dL)} €</span> (${sg(T.dL/T.lRev*100,1)}%).`:'',
    gi&&gg?`Individuales ${nf(gi.rev)} € (<span class="${cl(gi.rev-gi.b)}">${sg(gi.rev-gi.b)}</span> vs Budget) · Grupos ${nf(gg.rev)} € (<span class="${cl(gg.rev-gg.b)}">${sg(gg.rev-gg.b)}</span>).`:'',
    neg?`Mayor hueco: <b>${esc(neg.k)}</b> (${sg(neg.dB)} €).`:'',pos?`Mayor empuje: <b>${esc(pos.k)}</b> (${sg(pos.dB)} €).`:'',
    appBud>0&&Math.abs(appBud-T.bRev)/T.bRev>0.01?`Ojo: el Budget a la fecha de este informe es ${nf(T.bRev)} € y la app lo prorratea por días en ${nf(appBud)} € (${sg(appBud-T.bRev)} €). Para comparar a la fecha, manda el del informe.`:''
  ];
  const tbl=`<div class="fscroll"><table class="ftab htab"><thead><tr><th ${thl}>Segmento</th><th>Hab.</th><th>ADR</th><th>Revenue</th><th>Δ vs Budget</th><th class="hm">Volumen</th><th class="hm">Precio</th><th class="hm">Δ vs 2025</th></tr></thead><tbody>${top.map(row).join('')}${row(Object.assign({},T,{k:'Total segmentos',vol:vol,rate:rate}))}</tbody></table></div>`;
  return card('Por segmento de mercado','Rooms Flash · acumulado del mes',bul(items)+tbl+'<p class="hnote">Volumen = (hab. reales − hab. Budget) × ADR Budget. Precio = (ADR real − ADR Budget) × hab. reales. Suman la diferencia con el Budget.</p>');
}

/* ---------- 2 · STAR: frente al mercado ---------- */
const DAYS_ES={Monday:'Lun',Tuesday:'Mar',Wednesday:'Mié',Thursday:'Jue',Friday:'Vie',Saturday:'Sáb',Sunday:'Dom'};
const ixv=v=>v==null?null:(Math.abs(v)<3?v*100:v);
const heat=v=>v==null?'':v>=100?`background:rgba(31,138,76,${Math.min(.4,.06+(v-100)/60).toFixed(2)})`:`background:rgba(192,57,43,${Math.min(.4,.06+(100-v)/60).toFixed(2)})`;
function starHtml(star){
  const S=star&&star.months&&star.last?star.months[star.last]:null;if(!S||!S.sets||!S.sets.length)return'';
  const set=S.sets.find(s=>/performance/i.test(s.n))||S.sets[0];
  const kp=(s,m)=>{const k=s.kpi&&s.kpi[m];if(!k||!k.my)return null;const my=k.my[0],cp=k.comp?k.comp[0]:null;return{my,cp,idx:cp?my/cp*100:null,dMy:k.my[1],dCp:k.comp?k.comp[1]:null}};
  const mm=[['occ','Ocupación %',1],['adr','ADR €',2],['revpar','RevPAR €',2]];
  const fmtm=(m,v)=>v==null?'—':m==='occ'?nf(v,1):nf(v,2);
  const rows=mm.map(([m,t])=>{const k=kp(set,m);if(!k)return'';return`<tr><td class="vn">${t}</td><td>${fmtm(m,k.my)}</td><td>${fmtm(m,k.cp)}</td><td style="${heat(k.idx)}"><b>${k.idx==null?'—':nf(k.idx,1)}</b></td><td class="hm ${cl(k.dMy)}">${k.dMy==null?'—':sg(k.dMy,1)+'%'}</td><td class="hm ${cl(k.dCp)}">${k.dCp==null?'—':sg(k.dCp,1)+'%'}</td></tr>`}).join('');
  const setRows=S.sets.map(s=>{const o=kp(s,'occ'),a=kp(s,'adr'),r=kp(s,'revpar');const c=k=>`<td style="${heat(k&&k.idx)}">${k&&k.idx!=null?nf(k.idx,1):'—'}</td>`;return`<tr><td class="vn">${esc(s.n)}</td>${c(o)}${c(a)}${c(r)}</tr>`}).join('');
  const order=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const dw=order.map(d=>{const x=set.dow&&set.dow[d];if(!x||!x.M)return null;const g=(p,m)=>x[p]&&x[p][m]?ixv(x[p][m][2]):null;return{d,occ:g('M','occ'),adr:g('M','adr'),rp:g('M','revpar'),rp3:g('R3','revpar')}}).filter(Boolean);
  const dr=dw.map(x=>{const c=v=>`<td style="${heat(v)}">${v==null?'—':nf(v,0)}</td>`;return`<tr><td class="vn">${DAYS_ES[x.d]}</td>${c(x.occ)}${c(x.adr)}${c(x.rp)}${c(x.rp3)}</tr>`}).join('');
  const wk=dw.filter(x=>x.rp!=null).sort((a,b)=>a.rp-b.rp),w0=wk[0],w1=wk[wk.length-1];
  const kr=kp(set,'revpar'),ko=kp(set,'occ'),ka=kp(set,'adr');
  const items=[
    kr&&kr.idx!=null?`RevPAR del hotel <b>${nf(kr.my,2)} €</b> frente a ${nf(kr.cp,2)} € del ${esc(set.n)}: índice <b>${nf(kr.idx,1)}</b>${ko&&ka?` (ocupación ${nf(ko.idx,1)} · precio ${nf(ka.idx,1)})`:''}.`:'',
    w0&&w1&&wk.length>1?`Peor día frente al mercado: <b>${DAYS_ES[w0.d]}</b> (RevPAR ${nf(w0.rp,0)}). Mejor: <b>${DAYS_ES[w1.d]}</b> (${nf(w1.rp,0)}).`:''
  ];
  const t1=`<div class="fscroll"><table class="ftab htab"><thead><tr><th ${thl}>${esc(set.n)}</th><th>Hotel</th><th>Set</th><th>Índice</th><th class="hm">Δ 2025 hotel</th><th class="hm">Δ 2025 set</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  const t2=`<div class="fscroll"><table class="ftab htab"><thead><tr><th ${thl}>Índice del mes por set</th><th>Ocup.</th><th>ADR</th><th>RevPAR</th></tr></thead><tbody>${setRows}</tbody></table></div>`;
  const t3=dr?`<div class="fscroll"><table class="ftab htab"><thead><tr><th ${thl}>Día · índice (100 = mercado)</th><th>Ocup.</th><th>ADR</th><th>RevPAR</th><th>RevPAR 3 meses</th></tr></thead><tbody>${dr}</tbody></table></div>`:'';
  const mo=star.last,lab=MESN[+mo.slice(5)-1]+' '+mo.slice(0,4);
  return card('Frente al mercado (STAR)','Informe de '+lab,bul(items)+t1+t2+t3+'<p class="hnote">Índice 100 = igual que el mercado; verde por encima, rojo por debajo. Es un informe mensual: sirve para fijar tarifas y programar, no para el control diario.</p>');
}

/* ---------- 3 · F&B esperado = huéspedes en casa (Reservation Summary) × gasto por huésped ---------- */
const WIN=56;
function fbCompute(ctx){
  const rs=ctx.rs;if(!rs||!rs.rows||!rs.rows.length||!rs.cols)return null;
  const vs=ctx.venues.filter(v=>!/banquet|evento|event|mini\s*-?\s*bar/i.test(String(v)));if(!vs.length)return null;
  const days=ctx.days,rev=(v,k)=>Number((ctx.daily[v]||{})[k])||0;
  const real=Object.keys(days).filter(k=>!days[k].est&&days[k].rr>0).sort();if(!real.length)return null;
  const last=real[real.length-1];
  const tr=real.filter(k=>days[k].gu>0&&k>addD(last,-WIN-30));
  const ratio=(v,dw,end)=>{const pool=tr.filter(k=>k<=end&&k>addD(end,-WIN));const sel=pool.filter(k=>dowOf(k)===dw).map(k=>rev(v,k)/days[k].gu);const all=pool.map(k=>rev(v,k)/days[k].gu);return sel.length>=3?med(sel):all.length>=5?med(all):null};
  const predict=(gu,k,end)=>vs.map(v=>{const r=ratio(v,dowOf(k),end);return r==null?null:r*gu});
  const ix=c=>rs.cols.indexOf(c)+1,iA=ix('adl'),iC=ix('chl'),iO=ix('tot');
  const fut=rs.rows.filter(r=>r[0]>last).slice(0,30).map(r=>{const ad=r[iA]||0,ch=r[iC]||0,p=predict(ad+ch,r[0],last);return{k:r[0],ad,ch,so:r[iO]||0,p,tot:p.every(x=>x==null)?null:sum(p.map(x=>x||0))}});
  if(!fut.length)return null;
  // fiabilidad: cada uno de los últimos 21 días se predice con las 8 semanas anteriores y los huéspedes reales de ese día
  const bt=[];tr.slice(-21).forEach(k=>{const p=predict(days[k].gu,k,addD(k,-1));if(p.some(x=>x==null))return;const pr=sum(p),re=sum(vs.map(v=>rev(v,k)));if(re>0)bt.push({k,pr,re})});
  const mape=bt.length?sum(bt.map(b=>Math.abs(b.pr-b.re)/b.re))/bt.length:null,bias=bt.length?(sum(bt.map(b=>b.pr))-sum(bt.map(b=>b.re)))/sum(bt.map(b=>b.re)):null;
  // gasto por huésped: últimos 28 días con huéspedes frente a los 28 anteriores
  const cap=(arr)=>vs.map(v=>{const g=sum(arr.map(k=>days[k].gu));return g?sum(arr.map(k=>rev(v,k)))/g:null});
  const a28=tr.slice(-28),b28=tr.slice(-56,-28);
  const last14=tr.slice(-14),avg14=last14.length?sum(last14.map(k=>sum(vs.map(v=>rev(v,k)))))/last14.length:null;
  return{vs,last,fut,mape,bias,nbt:bt.length,cap:{now:cap(a28),prev:b28.length>=14?cap(b28):null,n:a28.length},avg14,rsAsof:rs.asof};
}
function fbHtml(R){
  if(!R)return'';
  const f14=R.fut.slice(0,14),t7=sum(R.fut.slice(0,7).map(x=>x.tot||0)),t14=sum(f14.map(x=>x.tot||0));
  const g14=sum(f14.map(x=>x.ad+x.ch)),kids=sum(f14.map(x=>x.ch));
  const row=x=>`<tr><td class="vn">${DN[dowOf(x.k)]} ${fdm(x.k)}</td><td>${nf(x.ad)} / ${nf(x.ch)}</td>${x.p.map(v=>`<td>${v==null?'—':nf(v)}</td>`).join('')}<td><b>${x.tot==null?'—':nf(x.tot)}</b></td></tr>`;
  const items=[
    `Próximos 7 días: <b>${nf(t7)} €</b> · 14 días: <b>${nf(t14)} €</b> (sin banquetes ni eventos).`,
    R.avg14!=null&&f14.length?`Ritmo previsto <b>${nf(t14/f14.length)} €/día</b> frente a ${nf(R.avg14)} €/día de los últimos 14 días reales (<span class="${cl(t14/f14.length-R.avg14)}">${sg((t14/f14.length/R.avg14-1)*100,1)}%</span>).`:'',
    `${nf(g14/f14.length,0)} huéspedes en casa de media, ${g14?nf(kids/g14*100,0):0}% niños.`,
    R.mape!=null?`Fiabilidad (últimos ${R.nbt} días): error medio por día <b>${nf(R.mape*100,0)}%</b>, sesgo ${sg(R.bias*100,1)}%. ${R.mape>0.25?'Úsalo para tendencia y turnos, no para cifras exactas.':'Aceptable para planificar turnos y producción.'}`:'Aún no hay días suficientes para medir la fiabilidad.'
  ];
  const head=`<th ${thl}>Día</th><th>Adultos / niños</th>${R.vs.map(v=>`<th>${esc(v)}</th>`).join('')}<th>Total</th>`;
  const tbl=`<div class="fscroll"><table class="ftab htab"><thead><tr>${head}</tr></thead><tbody>${f14.map(row).join('')}</tbody></table></div>`;
  const cr=R.vs.map((v,i)=>{const a=R.cap.now[i],b=R.cap.prev?R.cap.prev[i]:null;return`<tr><td class="vn">${esc(v)}</td><td>${a==null?'—':nf(a,2)} €</td><td class="hm ${b==null||a==null?'':cl(a-b)}">${b==null||a==null||!b?'—':sg((a/b-1)*100,0)+'%'}</td></tr>`}).join('');
  const t2=`<div class="fscroll"><table class="ftab htab"><thead><tr><th ${thl}>Gasto por huésped en casa (28 días)</th><th>€ / huésped</th><th class="hm">vs 28 días previos</th></tr></thead><tbody>${cr}</tbody></table></div>`;
  return card('F&B esperado con los huéspedes en casa','Reservation Summary del '+fdm(R.rsAsof||R.last),bul(items)+tbl+t2+'<p class="hnote">Huéspedes (adultos + niños) × lo que se gasta por huésped en cada venue, según las últimas 8 semanas del mismo día de la semana. Incluye también a clientes externos, porque el gasto real no los separa. No cuenta banquetes ni eventos: esos van por Group Pace y calendario.</p>');
}

/* ---------- montaje en las pantallas existentes ---------- */
function gl(n){const X=root.__GX;if(X&&X[n]!==undefined)return X[n];try{return(0,eval)(n)}catch(e){return undefined}}
function roomsMount(){
  const host=document.getElementById('rooms'),h=root.__HOT;if(!host||!h)return;
  const old=document.getElementById('nvRooms');if(old)old.remove();
  let rf=h.rf&&h.rf.last,bud=0;
  try{if(rf){const P=gl('hPeriod')(),mk=+rf.d.slice(5,7);if(P&&P.m===mk&&!P.ytd){const b=gl('hRef')('budget26',P.m,P.m,P.L.d/gl('hdim')(P.L.y,P.m));bud=b?b.rr:0}}}catch(e){}
  const html=wkHtml(h.wk)+rfHtml(rf,bud)+starHtml(h.star);
  if(!html)return;
  host.insertAdjacentHTML('beforeend','<div class="hwrap" id="nvRooms" style="padding-top:0">'+html+'</div>');
}
function fbMount(){
  const host=document.getElementById('forecast'),h=root.__HOT;if(!host||!h||!h.rs)return;
  const old=document.getElementById('nvFb');if(old)old.remove();
  const D=gl('DATA'),gv=gl('getVenues'),pv=gl('parseValue');if(!D||!gv||!pv)return;
  const daily={},venues=gv();
  venues.forEach(v=>daily[v]={});
  YR.allRows(D).forEach(([y,r])=>{const m=Number(r.Mes),d=Number(r['Día']);if(!m||!d)return;const k=y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');venues.forEach(v=>{const x=pv(r[v]);if(x>0)daily[v][k]=x})});
  const R=fbCompute({rs:h.rs,days:YR.allDays(h),daily,venues});
  const html=fbHtml(R);if(!html)return;
  host.insertAdjacentHTML('beforeend','<div id="nvFb" style="margin-top:1rem">'+html+'</div>');
}
function hook(){
  let ok=0;
  if(typeof root.renderRooms==='function'&&!root.renderRooms.__nv){const o=root.renderRooms,w=function(){const r=o.apply(this,arguments);try{roomsMount()}catch(e){console.warn('nv rooms',e)}return r};w.__nv=1;root.renderRooms=w}
  if(root.renderRooms&&root.renderRooms.__nv)ok++;
  try{if(typeof RENDERERS!=='undefined'&&RENDERERS.forecast&&!RENDERERS.forecast.__nv){const o=RENDERERS.forecast,w=function(){const r=o.apply(this,arguments);try{fbMount()}catch(e){console.warn('nv fb',e)}return r};w.__nv=1;RENDERERS.forecast=w}
    if(typeof RENDERERS!=='undefined'&&RENDERERS.forecast&&RENDERERS.forecast.__nv)ok++}catch(e){}
  return ok>=2;
}
root.__NV2={wkHtml,wkCloseHtml,wkFcHtml,wkYearHtml,rfHtml,starHtml,fbCompute,fbHtml,rfLine,after:function(){const v=document.body.dataset.view;try{if(v==='rooms')roomsMount();else if(v==='forecast')fbMount()}catch(e){console.warn('nv after',e)}}};

})();

