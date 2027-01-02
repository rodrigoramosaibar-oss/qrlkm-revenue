/* Interfaz 2027 · resto de pantallas. No calcula nada: recoge lo que pinta la app y lo convierte en escena, gráficos interactivos, tablas con barras y secciones. */
(function(root){
'use strict';
const U=root.UI27;if(!U||!U.on)return;
const doc=document,X=()=>root.__GX||{},H=()=>root.__HOT||null,$=(s,r)=>(r||doc).querySelector(s),$$=(s,r)=>[...(r||doc).querySelectorAll(s)];
const {nf,E,K,Pc,esc,rat,smooth,nice,chip,count,RED,SER}=U.k;
const DN=['dom','lun','mar','mié','jue','vie','sáb'],DL=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],MN=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'],cap=s=>s[0].toUpperCase()+s.slice(1),p2=n=>String(n).padStart(2,'0');
const REG=new Map();let uid=0;
U.ph=(kind,data)=>{const id='v'+(++uid);REG.set(id,{kind,data});if(REG.size>200)REG.delete(REG.keys().next().value);return `<div class="u-ch v-ch" data-v27="${id}"></div>`};

/* ---------- gráfico general: barras apiladas + líneas + referencias ---------- */
function chart(e,o){
  const W=Math.max(260,e.clientWidth),Hh=Math.max(180,e.clientHeight),L=o.L||50,R=12,T=18,B=30,n=o.n,bw=(W-L-R)/n,lo=o.min||0,bars=o.series.filter(s=>s.t!=='line'),lines=o.series.filter(s=>s.t==='line');
  const tops=Array.from({length:n},(_,i)=>bars.reduce((t,s)=>t+Math.max(0,s.v[i]||0),0)),all=[...tops,...lines.flatMap(s=>s.v.filter(v=>v!=null)),...(o.refs||[]).map(r=>r.v)];
  const hi=o.max||(lo?Math.max(...all)+(Math.max(...all)-lo)*.08:nice(Math.max(1e-9,...all))),Y=v=>T+(Hh-T-B)*(1-(v-lo)/(hi-lo)),XC=i=>o.pos?L+(W-L-R)*o.pos[i]:L+(i+.5)*bw,f=o.f,fa=o.fa||f;
  let s='';for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4,y=Y(v);s+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" class="gr"/><text x="${L-9}" y="${y+4}" class="ax" text-anchor="end">${fa(v)}</text>`}
  if(o.we)o.we.forEach(i=>{s+=`<rect x="${L+i*bw}" y="${T}" width="${bw}" height="${Hh-T-B}" class="v-we"/>`});
  for(let i=0;i<n;i++){let a=0;bars.forEach((b,j)=>{const v=Math.max(0,b.v[i]||0);if(v>0){const last=!bars.slice(j+1).some(q=>q.v[i]>0),w=Math.min(46,bw*.72);s+=`<rect class="ba" style="--i:${i};fill:${b.col?b.col[i]:b.c}" x="${(XC(i)-w/2).toFixed(1)}" y="${Y(a+v).toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(0,Y(a)-Y(a+v)).toFixed(1)}" rx="${last&&bw>5?Math.min(5,w*.25):0}"/>`}a+=v})}
  const pl=[];(o.refs||[]).forEach(r=>{let y=Y(r.v)-7;pl.forEach(q=>{if(Math.abs(q-y)<15)y=q-15});pl.push(y);s+=`<line x1="${L}" x2="${W-R}" y1="${Y(r.v)}" y2="${Y(r.v)}" class="l v-ref" style="stroke:${r.c}"/><text x="${W-R}" y="${y}" text-anchor="end" class="ax" style="fill:${r.c};font-weight:600">${esc(r.n)} ${f(r.v)}</text>`});
  lines.forEach(l=>{const p=l.v.map((v,i)=>v==null?null:[XC(i),Y(v)]).filter(Boolean);if(!p.length)return;const d=p.length>1?smooth(p):'';if(l.area&&d)s+=`<path class="ar" d="${d}L${p[p.length-1][0]} ${Hh-B}L${p[0][0]} ${Hh-B}Z" style="fill:${l.c};opacity:.16"/>`;s+=`<path class="l v-ln" pathLength="1" d="${d}" style="stroke:${l.c}"/>`;const z=p[p.length-1];s+=`<circle class="dot" cx="${z[0]}" cy="${z[1]}" r="4.5" style="stroke:${l.c}"/>`});
  const step=Math.max(1,Math.ceil(n/Math.max(2,Math.floor((W-L-R)/(o.lw||44)))));let lx=-99;o.labels.forEach((t,i)=>{if(t!==''&&(o.pos||o.sparse||i%step===0)&&XC(i)-lx>(o.lw||44)*.9){lx=XC(i);s+=`<text class="ax" text-anchor="middle" x="${XC(i)}" y="${Hh-8}">${esc(t)}</text>`}});
  s+=`<g class="cross"><line y1="${T}" y2="${Hh-B}"/></g>`;
  e.innerHTML=`<svg viewBox="0 0 ${W} ${Hh}" width="${W}" height="${Hh}" role="img" aria-label="${esc(o.title||'Gráfico')}" class="${e.dataset.ok||RED?'':'an'}">${s}</svg><div class="u-pop g"></div>`;e.dataset.ok=1;
  const pop=$('.u-pop',e),cr=$('.cross',e),bs=$$('.ba',e);
  e.onpointermove=ev=>{const r=e.getBoundingClientRect(),mx=(ev.clientX-r.left)*W/r.width;let i=0,bd=1e9;for(let j=0;j<n;j++){const d=Math.abs(XC(j)-mx);if(d<bd){bd=d;i=j}}cr.classList.add('on');cr.firstChild.setAttribute('x1',XC(i));cr.firstChild.setAttribute('x2',XC(i));bs.forEach(b=>{b.style.opacity=+b.style.getPropertyValue('--i')===i?1:.5});
    const rows=o.series.filter(q=>q.v[i]!=null&&(q.t==='line'||q.v[i]!==0)).map(q=>`<div><i style="background:${q.col?q.col[i]:q.c}"></i><span>${esc(q.n)}</span><em>${f(q.v[i])}</em></div>`).join('');
    pop.innerHTML=`<b>${esc((o.tips||o.labels)[i])}</b>${rows}${bars.length>1?`<p>Total ${f(tops[i])}</p>`:''}${o.more?o.more(i):''}`;pop.classList.add('on');const w=pop.offsetWidth,x=XC(i);pop.style.transform=`translate(${Math.round(x+16+w>W?Math.max(0,x-16-w):x+16)}px,0)`};
  e.onpointerleave=()=>{pop.classList.remove('on');cr.classList.remove('on');bs.forEach(b=>{b.style.opacity=''})};
}
const pct=v=>nf(v*100)+' %',day=d=>Math.round(Date.parse(d+'T12:00:00Z')/864e5);
const CC=()=>U.theme==='noche'?{bud:'#FFB09B',fc:'#8FB7FF',real:'#9AF3C6',tx:'#F2FAFA',sol:'#FFC531',aq:'#3FD0C9',gr:'#A99BFF'}:{bud:'#B8391A',fc:'#2C62C9',real:'#08734A',tx:'#07303B',sol:'#E09600',aq:'#0B9A97',gr:'#6B57D9'};
function draw(e){const q=REG.get(e.dataset.v27);if(!q||!q.data)return;const d=q.data,c=CC();
  if(q.kind==='bars'){const mx=Math.max(...d.vals.map(Math.abs)),isP=mx<=100.001&&d.vals.some(v=>v%1)&&mx>1;chart(e,{n:d.vals.length,labels:(d.labels||[]).map(String),tips:(d.labels||[]).map(l=>/^\d+$/.test(l)?'Día '+l:String(l)),series:[{n:isP?'Ocupación':'Importe',c:c.sol,col:d.col,v:d.vals}],f:isP?v=>nf(v,1)+' %':v=>nf(v),fa:isP?v=>nf(v)+' %':K,max:isP?100:0,lw:30})}
  if(q.kind==='day'){const p=d.days.filter(a=>a.has);chart(e,{n:d.days.length,labels:d.days.map(a=>String(a.d)),tips:d.days.map(a=>'Día '+a.d),series:[{n:'Ingresos',c:c.sol,col:d.days.map(a=>a.has&&a.val>=d.t?c.real:c.bud),v:d.days.map(a=>a.has?a.val:null)}],refs:d.t>0?[{n:'Objetivo al día',v:d.t,c:c.tx}]:[],f:E,fa:K,lw:30,more:i=>d.days[i].has?`<p class="${d.days[i].gap>=0?'up':'dn'}">${d.days[i].gap>=0?'+':'−'}${E(Math.abs(d.days[i].gap))} vs objetivo</p>`:'<p>Sin datos todavía</p>'})}
  if(q.kind==='occ')chart(e,{n:d.length,labels:d.map(r=>String(r.d)),tips:d.map(r=>'Día '+r.d),series:[{n:'Individual',c:c.aq,v:d.map(r=>r.ind/195)},{n:'Grupo',c:c.gr,v:d.map(r=>r.grp/195)}],f:pct,max:1,lw:28,more:i=>`<p>${nf(d[i].ind+d[i].grp)} habitaciones</p>`});
  if(q.kind==='rel'){const x0=day(d.pts[0].d),x1=Math.max(x0+1,day(d.end),day(d.pts[d.pts.length-1].d)),v=d.pts.map(p=>p.v),refs=[['Budget',d.bud,c.bud],['Forecast IHG',d.ihg,c.fc],['Real',d.real,c.real]].filter(r=>r[1]!=null).map(r=>({n:r[0],v:r[1],c:r[2]})),all=v.concat(refs.map(r=>r.v)),a=Math.min(...all),b=Math.max(...all);
    chart(e,{n:v.length,pos:d.pts.map(p=>(day(p.d)-x0)/(x1-x0)),labels:d.pts.map(p=>p.d.slice(8)+'/'+p.d.slice(5,7)),tips:d.pts.map(p=>'Previsión del '+(+p.d.slice(8))+' de '+MN[+p.d.slice(5,7)-1]),series:[{t:'line',n:'App',c:c.sol,v,area:1}],refs,min:Math.max(0,a-(b-a||b*.1)*.25),f:d.k==='rn'?x=>nf(x):E,fa:d.k==='rn'?x=>nf(x):K,lw:56})}
  if(q.kind==='star'){const S=[['Ocupación',d.io,c.fc],['Precio',d.ia,c.sol],['RevPAR',d.ir,c.aq]];const all=S.flatMap(s=>s[1]).filter(x=>x!=null);chart(e,{n:d.ms.length,labels:d.ms.map(m=>MN[+m.slice(5,7)-1].slice(0,3)+' '+m.slice(2,4)),tips:d.ms.map(m=>cap(MN[+m.slice(5,7)-1])+' '+m.slice(0,4)),series:S.map(s=>({t:'line',n:s[0],c:s[2],v:s[1]})),refs:[{n:'Igual que el set',v:100,c:c.tx}],min:Math.max(0,Math.min(40,...all)-5),max:Math.max(120,...all)+5,f:x=>nf(x),lw:56})}
}

U.trend=(svg,days,t)=>{const b=svg.parentElement;let e=$('.v-ch',b);svg.style.display='none';if(!e){const w=doc.createElement('div');w.innerHTML=U.ph('day',null);e=w.firstChild;b.appendChild(e)}const q=REG.get(e.dataset.v27);if(q)q.data={days,t};if(e.offsetWidth)draw(e)};
/* ---------- escena compartida de las pantallas ---------- */
const sc={sea:null,cv:null,el:null,cfg:null,day:-1,pin:-1,ob:[0,0],drag:null,io:null};
function sceneHtml(c){return `<div class="u27 v-hero in again"><section class="u-hero"><div class="u-stage"></div>
  <div class="u-big"><p>${c.label}</p><div class="u-num" data-k="${c.id}" data-v="${esc(c.big)}">${esc(c.big)}</div><div class="u-sub">${chip(c.chip)}<span>${c.sub}</span></div>${c.note?`<div class="v-note">${c.note}</div>`:''}</div>
  ${c.tabs?`<div class="v-tabs">${c.tabs.map((t,i)=>`<button class="g${t.on?' on':''}" data-tab="${i}" aria-pressed="${!!t.on}"><span>${esc(t.l)}</span><b>${esc(t.v)}</b><em class="${t.d==null?'':t.d>=0?'up':'dn'}">${t.d==null?'&nbsp;':Pc(t.d)+' vs Budget'}</em></button>`).join('')}</div>`:''}
  <aside class="u-side g"><h2>${c.sideT}</h2><div class="u-parts">${c.side.map((p,i)=>`<div class="u-part${p.more&&p.open?' open':''}${p.sel?' sel':c.side.some(q=>q.sel)?' fade':''}" style="--c:${p.c||'#FFC531'}"><button class="u-ph" data-side="${i}"><i></i><span>${esc(p.n)}</span><b>${p.v}</b><em class="${p.d==null?'':p.d>=0?'up':'dn'}">${p.d==null?'':p.dt||Pc(p.d)}</em></button>${p.w!=null?`<div class="u-bar"><u style="width:${Math.max(0,Math.min(100,p.w*100))}%"></u>${p.m!=null?`<s style="left:${Math.max(0,Math.min(100,p.m*100))}%" title="Budget"></s>`:''}</div>`:''}${p.more?`<div class="u-more"><div><dl>${p.more.map(m=>`<div><dt>${m[0]}</dt><dd>${m[1]}</dd></div>`).join('')}</dl></div></div>`:''}</div>`).join('')}</div>${c.key?`<p class="u-key">${c.key}</p>`:''}</aside>
  <div class="u-wl" aria-hidden="true"><span>${c.wl||''}</span></div><div class="u-tip g" role="status"></div><div class="u-days" aria-hidden="true">${c.days.map(d=>`<span class="${d.hide?'mi':''}">${d.t}</span>`).join('')}</div></section></div>`}
function onFrame(s){const u=sc.el;if(!u)return;const wl=$('.u-wl',u),D=sc.cfg.data;if(D.level>0){wl.style.opacity=1;wl.style.transform=`translate(0,${Math.round(s.level().y)}px)`}else wl.style.opacity=0;const ds=$('.u-days',u).children;for(let i=0;i<ds.length;i++){const p=s.base(i);ds[i].style.transform=`translate(-50%,0) translate(${p.x.toFixed(1)}px,${(p.y+10).toFixed(1)}px)`}tipPos()}
function tipPos(){const t=$('.u-tip',sc.el);if(!t||!t.classList.contains('on')||sc.day<0)return;const S=sc.sea.S,p=sc.sea.top(sc.day),w=t.offsetWidth,h=t.offsetHeight,nr=S.w<900;let x=p.x+20;if(x>S.w-(nr?0:sc.pr)-w-10)x=p.x-w-20;t.style.transform=`translate(${Math.round(Math.max(8,x))}px,${Math.round(Math.max(nr?8:20,Math.min(p.y-h*.35,S.h-h-40)))}px)`}
function setDay(i){if(i<0&&sc.pin>=0)i=sc.pin;if(i===sc.day)return;sc.day=i;sc.sea.hover(i);const t=$('.u-tip',sc.el);$$('.u-days span',sc.el).forEach((s,j)=>s.classList.toggle('on',j===i));if(i<0){t.classList.remove('on');return}t.innerHTML=sc.cfg.tip(i);t.classList.add('on');tipPos()}
function lay(){if(!sc.el||!sc.sea)return;const W=$('.u-stage',sc.el).clientWidth;if(!W)return;const nr=W<900,sd=$('.u-side',sc.el);sc.pr=nr?0:sd.offsetWidth+34;const fr=(W-sc.pr)/W,sy=$('.u-stage',sc.el).offsetTop+'px';['.u-wl','.u-days','.u-tip'].forEach(k=>{$(k,sc.el).style.top=sy});sc.el.style.setProperty('--pr',sc.pr+'px');sc.sea.S.portrait=nr;sc.sea.layout(fr*.985,-(1-fr),nr?.1:.21,nr?9:20)}
function scene(host,c){ // pinta o actualiza la portada de una pantalla
  const old=$('.v-hero',host),tmp=doc.createElement('div');if(sc.cv)sc.cv.remove();tmp.innerHTML=sceneHtml(c);const u=tmp.firstChild;old?old.replaceWith(u):host.prepend(u);
  sc.el=u;sc.cfg=c;sc.day=sc.pin=-1;$$('[data-v]',u).forEach(count);U.k.spot(u);
  const h=$('.u-hero',u),free=e=>!e.target.closest('.u-side,.v-tabs,.u-tip');
  u.addEventListener('click',e=>{const t=e.target.closest('[data-tab],[data-side]');if(!t)return;if(t.dataset.tab!=null)c.tab(+t.dataset.tab);else{const i=+t.dataset.side;if(!(c.pick&&c.pick(i))){const p=t.parentElement;p.classList.toggle('open')}}});
  h.addEventListener('pointermove',e=>{if(!sc.sea)return;const r=h.getBoundingClientRect();if(sc.drag){sc.ob=[sc.drag.o[0]-(e.clientX-sc.drag.x)/r.width*1.9,sc.drag.o[1]+(e.pointerType==='mouse'?(e.clientY-sc.drag.y)/r.height*1.6:0)];if(Math.abs(e.clientX-sc.drag.x)>5)sc.drag.mv=1;sc.sea.orbit(...sc.ob);return}
    if(!free(e)){setDay(-1);return}const q=$('.u-stage',u).getBoundingClientRect();setDay(e.clientY>q.top+q.height*.2&&e.clientY<q.bottom?sc.sea.pick(e.clientX-r.left):-1)});
  h.addEventListener('pointerdown',e=>{if(sc.sea&&free(e)&&!e.target.closest('button'))sc.drag={x:e.clientX,y:e.clientY,o:sc.ob.slice(),mv:0}});
  const up=e=>{if(!sc.drag)return;const m=sc.drag.mv;sc.drag=null;if(!m&&e.type==='pointerup'&&free(e)){const i=sc.sea.pick(e.clientX-h.getBoundingClientRect().left);sc.pin=i===sc.pin?-1:i;sc.sea.pin(sc.pin);sc.day=-2;setDay(i)}};h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up);h.addEventListener('pointerleave',e=>{up(e);if(sc.sea)setDay(-1)});
  U._st.three.then(()=>{if(!u.isConnected)return;const sg=$('.u-stage',u);if(!sc.sea){sc.cv=doc.createElement('canvas');sg.appendChild(sc.cv);try{sc.sea=root.Sea27(sc.cv,{reduced:RED,onFrame});sc.sea.theme(U.theme!=='noche')}catch(e){console.warn('3D',e);sc.cv.remove();sc.cv=null;u.classList.add('no3d');return}}else sg.appendChild(sc.cv);
    sc.cv.setAttribute('role','img');sc.cv.setAttribute('aria-label',c.aria);lay();sc.sea.set(c.data);if(sc.io)sc.io.disconnect();sc.io=new IntersectionObserver(a=>{const v=a[a.length-1].isIntersecting;sc.sea.visible(v);if(v)lay()});sc.io.observe(sg)}).catch(e=>console.warn(e));
}
const tipRow=(c,n,v)=>`<div><i style="background:${c}"></i><span>${esc(n)}</span><em>${v}</em></div>`;

/* ---------- Forecast ---------- */
const FS={m:0,f:null};
function heroFz(host){
  const x=X(),hot=H(),run=x.dkRunGet?x.dkRunGet():x.fzRun();if(!run||!run.res.length||!x.fzDaily)return;const R=run.res,r=R[FS.m]||R[0],L=run.L,Y=r.Y,M=r.M,dim=new Date(Y,M,0).getDate();
  const bud=q=>{const b=root.YR.budOf(hot,q.Y);return b?{rr:b.rooms[q.M-1]||0,fb:b.fb[q.M-1]||0,so:b.sold[q.M-1]||0,av:b.avail[q.M-1]||195*new Date(q.Y,q.M,0).getDate()}:{rr:0,fb:0,so:0,av:0}},B=bud(r),tot=q=>q.RV+(q.fb?q.fb.val:0);
  const D={};x.fzDaily(r,run).forEach(d=>{D[d.d]={rr:d.rv,fb:d.fb,rn:d.rn,ven:d.ven||{},otb:d.otb}});const V=x.getVenues(),DT=root.DATA||(x.DATA),rows={};
  if(r.h===0){(x.daily?x.daily():[]).forEach(q=>{if(+q.Mes===M)rows[+q['Día']]=q});for(let d=1;d<=L.d;d++){const a=hot.days[Y+'-'+p2(M)+'-'+p2(d)];if(a){const ven={};V.forEach(v=>{ven[v]=rows[d]?x.parseValue(rows[d][v]):0});D[d]={rr:a.rr,fb:a.fb,rn:a.so,ven,real:1}}}}
  let ob={};try{ob=x.monthObjectives(M)||{}}catch(e){}const scn=x.calcState().scenario,vb=v=>Number((ob[v]||{})[scn]||0);
  const ds=Array.from({length:dim},(_,i)=>D[i+1]||{rr:0,fb:0,rn:0,ven:{}}),F=FS.f,C={Habitaciones:SER[0],'F&B':SER[1]},vc=v=>SER[(2+V.indexOf(v))%SER.length];
  const st=!F?[{n:'Habitaciones',c:SER[0],v:ds.map(d=>d.rr)},{n:'F&B',c:SER[1],v:ds.map(d=>d.fb)}]:[{n:F,c:C[F]||vc(F),v:ds.map(d=>F==='Habitaciones'?d.rr:F==='F&B'?d.fb:d.ven[F]||0)}];
  const bd=!F?B.rr+B.fb:F==='Habitaciones'?B.rr:F==='F&B'?B.fb:vb(F),level=bd/dim,T=tot(r),rg=(v,m)=>{const q=Math.min(.4,Math.max(.05,m*1.25));return[v*(1-q),v*(1+q)]},ra=rg(r.RV,r.rv.mape),rb=r.fb?rg(r.fb.val,r.fb.mape):[0,0];
  const rel=Math.max(5,r.rv.mape*125),rt=x.fzTone?x.fzTone(r.rv.mape)[0]:'',mx=Math.max(level*1.15,...ds.map((_,i)=>st.reduce((t,s)=>t+Math.max(0,s.v[i]||0),0)));
  const side=[{n:'Habitaciones',c:SER[0],v:E(r.RV),d:rat(r.RV,B.rr),w:r.RV/Math.max(r.RV,B.rr,1),m:B.rr/Math.max(r.RV,B.rr,1),sel:F==='Habitaciones',open:1,more:[['Habitaciones vendidas',nf(r.RN)+(B.so?' de '+nf(B.so):'')],['Ocupación',nf(r.RN/(195*dim)*100,1)+' %'],['ADR',r.ADR?E(r.ADR):'—'],['Rango',K(ra[0])+' a '+K(ra[1])]]}];
  if(r.fb)side.push({n:'F&B',c:SER[1],v:E(r.fb.val),d:rat(r.fb.val,B.fb),w:r.fb.val/Math.max(r.fb.val,B.fb,1),m:B.fb/Math.max(r.fb.val,B.fb,1),sel:F==='F&B',open:1,more:[['Rango',K(rb[0])+' a '+K(rb[1])],['Budget',E(B.fb)]]});
  V.forEach(v=>{const q=r.ven[v];if(q&&q.val>1){const b=vb(v),z=Math.max(q.val,b,1),g=rg(q.val,q.mape);side.push({n:v,c:vc(v),v:E(q.val),d:b?rat(q.val,b):null,w:q.val/z,m:b?b/z:null,sel:F===v,more:[['Rango',K(g[0])+' a '+K(g[1])],['Budget',b?E(b):'—']]})}});
  side.forEach(s=>{if(F)s.open=s.sel});
  const again=()=>heroFz(host);
  scene(host,{id:'fz',aria:'Previsión de ingresos por día; el nivel del agua es el Budget diario',label:`${r.h===0?'Cierre previsto de':'Previsión de'} ${MN[M-1]}, habitaciones y F&amp;B`,big:E(T),chip:rat(T,B.rr+B.fb),sub:'vs Budget del mes',note:`Lo normal es acabar entre ${E(ra[0]+rb[0])} y ${E(ra[1]+rb[1])}.<br>Fiabilidad ${String(rt).toLowerCase()}, ±${nf(rel)} % en habitaciones.`,
    tabs:R.map((q,i)=>{const b=bud(q);return{l:cap(MN[q.M-1]),v:K(tot(q)),d:rat(tot(q),b.rr+b.fb),on:i===FS.m}}),tab:i=>{FS.m=i;again()},sideT:'Qué lo compone',side,pick:i=>{const n=side[i].n;FS.f=FS.f===n?null:n;again();return true},key:'<i class="b"></i>Budget',wl:level?`Budget al día <b>${E(level)}</b>`:'',
    days:ds.map((_,i)=>({t:i+1,hide:i%5&&i!==dim-1})),data:{key:'fz'+dim+st.length,n:dim,kind:'month',stacks:st,ghost:null,level,max:mx||1},
    tip:i=>{const d=ds[i],dt=new Date(Y,M-1,i+1),t=st.reduce((a,s)=>a+(s.v[i]||0),0),e=rat(t,level);return `<b>${DL[dt.getDay()]} ${i+1}</b><strong>${E(t)}</strong>${st.map(s=>tipRow(s.c,s.n,E(s.v[i]))).join('')}<div><span>Ocupación${d.real?'':' prevista'}</span><em>${nf(Math.min(1,d.rn/195)*100)} %</em></div>${!d.real&&d.otb!=null?`<div><span>Ya en libros</span><em>${nf(d.otb)} hab.</em></div>`:''}${e!=null?`<p class="${e>=0?'up':'dn'}">${Pc(e)} vs Budget del día</p>`:''}<p>${d.real?'Dato real':'Previsión'}</p>`}});
}
/* ---------- Habitaciones ---------- */
function heroRooms(host){
  const x=X(),hot=H(),P=x.hPeriod(),old=$('.v-hero',host);if(P.ytd){if(old){if(sc.cv)sc.cv.remove();old.remove()}return}const Y=P.L.y,M=P.m,dim=new Date(Y,M,0).getDate(),a=P.a,r=P.r,full=P.full,ob=(hot.otb||[]).slice(-1)[0],bk={};if(ob)ob.rows.forEach(q=>{bk[q[0]]=q});
  const ds=Array.from({length:dim},(_,i)=>{const k=Y+'-'+p2(M)+'-'+p2(i+1),d=hot.days[k],b=bk[k];return d&&d.av?{o:d.so/d.av,so:d.so,rr:d.rr,real:1}:b?{o:b[1]/195,so:b[1],rr:b[4],ind:b[2],grp:b[3]}:{o:0,so:0,rr:0}}),occ=a.av?a.so/a.av:0,ref=P.r.av?r.so/r.av:0,adr=a.so?a.rr/a.so:0,radr=r.so?r.rr/r.so:0,rp=a.av?a.rr/a.av:0,rrp=r.av?r.rr/r.av:0,lev=full.av?full.so/full.av:0,nm=(P.exact||1)&&x.hCmpName?x.hCmpName():'referencia',ok=isFinite(ref)&&ref>0;
  const row=(n,c,v,b,f,ft)=>({n,c,v:f(v),d:ok?rat(v,b):null,w:v/Math.max(v,b||0,1e-9),m:ok?b/Math.max(v,b,1e-9):null,more:[[esc(nm)+' a la fecha',ok?f(b):'—'],['Mes completo',isFinite(ft)?f(ft):'—']]});
  const side=[row('Ingresos',SER[0],a.rr,r.rr,E,full.rr),row('Vendidas',SER[1],a.so,r.so,v=>nf(v)+' hab.',full.so),row('ADR',SER[2],adr,radr,v=>nf(v,2)+' €',full.so?full.rr/full.so:NaN),row('RevPAR',SER[3],rp,rrp,v=>nf(v,2)+' €',full.av?full.rr/full.av:NaN)];side[0].open=1;
  scene(host,{id:'rooms',aria:'Ocupación por día; el nivel del agua es la ocupación de referencia',label:`Ocupación de ${MN[M-1]} a la fecha`,big:nf(occ*100,1)+' %',chip:null,sub:ok?`<b class="${occ>=ref?'up':'dn'}">${occ>=ref?'+':'−'}${nf(Math.abs(occ-ref)*100,1)} puntos</b> vs ${esc(nm)}`:`${esc(nm)}: sin datos`,sideT:'Cómo van las habitaciones',side,key:'<i class="b"></i>'+esc(nm)+' a la fecha',wl:lev>0?`${esc(nm)} del mes <b>${nf(lev*100)} %</b>`:'',
    days:ds.map((_,i)=>({t:i+1,hide:i%5&&i!==dim-1})),data:{key:'ro'+dim,n:dim,kind:'month',stacks:[{n:'Real',c:SER[0],v:ds.map(d=>d.real?d.o:0)},{n:'En libros',c:SER[1],v:ds.map(d=>d.real?0:d.o)}],level:lev||0,max:Math.max(.75,lev*1.1,...ds.map(d=>d.o))},
    tip:i=>{const d=ds[i],dt=new Date(Y,M-1,i+1);return `<b>${DL[dt.getDay()]} ${i+1}</b><strong>${nf(d.o*100)} %</strong><div><span>${d.real?'Vendidas':'En libros'}</span><em>${nf(d.so)} hab.</em></div>${d.ind!=null?`<div><span>Individual</span><em>${nf(d.ind)}</em></div><div><span>Grupo</span><em>${nf(d.grp)}</em></div>`:''}<div><span>Ingresos</span><em>${E(d.rr)}</em></div><div><span>ADR</span><em>${d.so?E(d.rr/d.so):'—'}</em></div><p>${d.real?'Dato real':'Reservado hasta ahora'}</p>`}});
}
/* ---------- Reservas ---------- */
function heroRsv(host){
  const e=$('[data-v27]',$('#insRsvW',host)||doc.createElement('i')),q=e&&REG.get(e.dataset.v27);if(!q)return;const D=q.data.days,cp=q.data.cap,t=D.map(d=>(d.t+d.g)/cp),sum=a=>a.reduce((s,v)=>s+v,0),low=D.filter((_,i)=>t[i]<.25),T=sum(D.map(d=>d.t)),G=sum(D.map(d=>d.g)),F=D.filter(d=>d.f!=null),ft=sum(F.map(d=>Math.min(cp,d.f))),avg=sum(t)/D.length,dt=k=>new Date(k+'T12:00:00');
  const full=D.filter((_,i)=>t[i]>=.85),nx=low[0],lb=d=>DN[dt(d.k).getDay()]+' '+ +d.k.slice(8)+' '+MN[+d.k.slice(5,7)-1].slice(0,3),runs=[];D.forEach((d,i)=>{if(t[i]<.25){const z=runs[runs.length-1];z&&z.b===i-1?z.b=i:runs.push({a:i,b:i})}});runs.sort((a,b)=>(b.b-b.a)-(a.b-a.a));
  const side=[{n:'Transient',c:SER[1],v:nf(T)+' hab.',w:T/Math.max(ft,T+G,1)},{n:'Grupo',c:SER[3],v:nf(G)+' hab.',w:G/Math.max(ft,T+G,1)},{n:'Previsión',c:'#FFE9B8',v:nf(ft)+' hab.',w:ft/Math.max(ft,T+G,1),more:[['Falta por entrar',nf(Math.max(0,ft-T-G))+' hab.'],['Ocupación prevista',nf(ft/(cp*D.length)*100)+' %']],open:1}];
  runs.slice(0,3).forEach((z,i)=>side.push({n:`Hueco: ${z.b-z.a+1} noches`,c:SER[2],v:z.a===z.b?lb(D[z.a]):`${+D[z.a].k.slice(8)}/${+D[z.a].k.slice(5,7)} al ${+D[z.b].k.slice(8)}/${+D[z.b].k.slice(5,7)}`}));
  scene(host,{id:'rsv',aria:'Habitaciones en libros los próximos 60 días; el nivel del agua es el 25 % de ocupación',label:'Ocupación en libros, próximos 60 días',big:nf(avg*100)+' %',chip:null,sub:`<b class="${low.length?'dn':'up'}">${low.length} noches</b> por debajo del 25 %`,note:nx?`La primera, el ${lb(nx)}. ${full.length?full.length+' noches por encima del 85 %.':''}`:'',sideT:'Qué hay en libros',side,wl:'25 % de ocupación',
    days:D.map(d=>{const g=dt(d.k).getDay();return{t:(+d.k.slice(8))+'/'+(+d.k.slice(5,7)),hide:g!==1}}),data:{key:'rsv',z:D.length/31,n:D.length,kind:'month',stacks:[{n:'Transient',c:SER[1],v:D.map(d=>d.t/cp)},{n:'Grupo',c:SER[3],v:D.map(d=>d.g/cp)}],ghost:D.map((d,i)=>d.f!=null&&d.f/cp>t[i]?Math.min(1,d.f/cp):0),level:.25,max:1},
    tip:i=>{const d=D[i],g=dt(d.k);return `<b>${DL[g.getDay()]} ${g.getDate()} de ${MN[g.getMonth()]}</b><strong>${nf(t[i]*100)} %</strong>${tipRow(SER[1],'Transient',nf(d.t))}${tipRow(SER[3],'Grupo',nf(d.g))}${d.f!=null?tipRow('#FFE9B8','Previsión',nf(d.f)+' hab.'):''}${t[i]<.25?'<p class="dn">Hueco para promoción o grupos</p>':t[i]>=.85?'<p class="up">Casi lleno: margen para subir precio</p>':''}`}});
  const card=e.closest('.card');if(card)card.classList.add('v-off');
}

/* ---------- tablas con barras, secciones e indicadores ---------- */
const num=s=>{if(/\d\/\d/.test(s))return null;const m=String(s).trim().match(/^([+−-]?)\s*([\d.]+(?:,\d+)?)\s*(%|€|pts|hab\.)?/);if(!m)return null;const v=parseFloat(m[2].replace(/\./g,'').replace(',','.'));return isNaN(v)?null:{v:(m[1]==='−'||m[1]==='-')?-v:v,p:m[3]==='%',s:!!m[1]}};
function table(t){if(t.dataset.v)return;t.dataset.v=1;t.classList.add('v-t');if(t.classList.contains('insHeat')||t.closest('.fmodal'))return;const rs=$$('tbody tr',t).filter(r=>!r.classList.contains('tot')&&r.cells.length>2);if(rs.length<3)return;const nc=rs[0].cells.length;
  for(let c=1;c<nc;c++){const q=rs.map(r=>r.cells[c]&&r.cells[c].colSpan===1?num(r.cells[c].textContent):null),ok=q.filter(Boolean);if(ok.length<3||ok.length<rs.length*.5)continue;if(ok.some(a=>a.p)&&ok.some(a=>!a.p))continue;const mx=Math.max(...ok.map(a=>Math.abs(a.v))),mn=Math.min(...ok.map(a=>Math.abs(a.v)));if(!mx)continue;if(mn>0&&mx/mn>4000)continue;q.forEach((a,i)=>{if(a){const d=rs[i].cells[c];d.classList.add('v-b');d.style.setProperty('--w',(Math.abs(a.v)/mx*100).toFixed(1)+'%')}})}}
const SHUT={fz:/racional|aprendizaje|análisis de la app|cómo aprende/i},open=new Map();
function fold(v,card){const hd=$('.cardHead',card)||$('.hCardT',card),h=hd&&($('h2',hd)||hd);if(!hd||hd.dataset.v)return;hd.dataset.v=1;const t=h.textContent.trim(),k=v+'|'+t,shut=open.has(k)?!open.get(k):!!(SHUT[v]&&SHUT[v].test(t));card.classList.toggle('v-shut',shut);const b=doc.createElement('button');b.className='v-fold';b.setAttribute('aria-expanded',!shut);b.setAttribute('aria-label','Mostrar u ocultar '+t);b.innerHTML='<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>';hd.appendChild(b);
  hd.addEventListener('click',e=>{if(e.target.closest('select,label,a,input,button:not(.v-fold)'))return;const s=card.classList.toggle('v-shut');open.set(k,!s);b.setAttribute('aria-expanded',!s);if(!s)paint(card)})}
function nav(v,host,cards){let n=$('.v-nav',host);if(n)n.remove();const ls=cards.filter(c=>c.offsetParent&&!c.classList.contains('v-off'));if(ls.length<5)return;n=doc.createElement('nav');n.className='v-nav g';n.setAttribute('aria-label','Secciones');const name=c=>{const h=$('.cardHead h2,.hCardT',c);if(!h)return'';let t=h.textContent.trim().replace(/^Rooms · /,'').split(' · ')[0];return t&&cap(t)};
  const seen={};n.innerHTML=ls.map((c,i)=>{let t=name(c);if(!t)return'';if(seen[t])t+=' ('+(++seen[t])+')';else seen[t]=1;return `<button data-i="${i}">${esc(t)}</button>`}).join('');const hero=$('.v-hero',host),w=$('.hwrap',host);if(hero)hero.after(n);else{const a=w&&($('.hstrip',w)||$('.hTop',w));if(a&&a.parentNode===w)a.after(n);else if(w)w.prepend(n);else host.prepend(n)}
  const hl=i=>$$('button',n).forEach(b=>{const on=+b.dataset.i===i;if(on&&!b.classList.contains('on')){n.scrollTo({left:b.offsetLeft-n.clientWidth/2+b.offsetWidth/2,behavior:'smooth'})}b.classList.toggle('on',on)});
  n.onclick=e=>{const b=e.target.closest('button');if(!b)return;const c=ls[+b.dataset.i],S=scr(host);if(c.classList.contains('v-shut'))$('.v-fold',c).click();S.scrollTo({top:c.getBoundingClientRect().top-S.getBoundingClientRect().top+S.scrollTop-74,behavior:RED?'auto':'smooth'})};
  let tk=0;host.onscroll=$('.main').onscroll=()=>{if(tk)return;tk=requestAnimationFrame(()=>{tk=0;const y=scr(host).getBoundingClientRect().top+120;let k=-1;ls.forEach((c,i)=>{if(c.getBoundingClientRect().top<=y)k=i});hl(k)})}}
function paint(r){$$('[data-v27]',r).forEach(e=>{if(e.offsetWidth&&!e.closest('.v-off'))draw(e)})}
const scr=h=>innerWidth<=900?$('.main'):h; // en el móvil se desplaza toda la pantalla, no solo el contenido
const seenV=new Set();let lastV='';
function enhance(host){
  const v=host.id;if(!host.classList.contains('active')||!host.children.length)return;
  const S=scr(host),y=v===lastV?S.scrollTop:0;lastV=v;if(S!==host&&!y)S.scrollTop=0;if(v==='rsv'){const w=$('#insRsvW',host),h=$('.hwrap',host);if(w&&h&&h.firstChild!==w)h.prepend(w)}
  try{if(v==='fz'&&$('.hcard',host))heroFz(host);if(v==='rooms'&&$('.hstrip',host))heroRooms(host);if(v==='rsv')heroRsv(host)}catch(e){console.warn('vista',v,e)}
  const cards=$$('.card,.hCard,.textPanel,.formPanel,.dataPanel,.pc,.c',host).filter(c=>!c.parentElement.closest('.card,.hCard,.pc'));cards.forEach(c=>fold(v,c));
  $$('table',host).forEach(table);$$('.hstrip .hv,.kpiRow .kpiVal',host).forEach((e,i)=>{if(e.dataset.v||e.children.length)return;e.dataset.k=v+i;e.dataset.v=e.textContent;count(e)});
  if(v==='dash'&&X().trend&&!$('.chartBox .v-ch',host))X().trend();
  if(innerWidth<=900)$$('.insDay .ev',host).forEach(e=>{e.textContent=e.textContent.replace(' pax','')});
  paint(host);nav(v,host,cards);if(y)S.scrollTop=y;
  if(!seenV.has(v)&&!RED&&root.IntersectionObserver){seenV.add(v);const io=new IntersectionObserver(a=>a.forEach(q=>{if(q.isIntersecting){q.target.classList.add('v-in');io.unobserve(q.target)}}),{rootMargin:'0px 0px -6% 0px'});cards.forEach(c=>{if(c.getBoundingClientRect().top>innerHeight){c.classList.add('v-re');io.observe(c)}})}
}
const pend=new Map();function later(h){if(pend.has(h))return;pend.set(h,1);setTimeout(()=>{pend.delete(h);obs.disconnect();try{enhance(h)}catch(e){console.warn('ui27 vistas',e)}watch()},30)}
const obs=new MutationObserver(ms=>{const s=new Set();ms.forEach(m=>{const h=m.target.closest&&m.target.closest('.view');if(h&&!(m.target.closest('.u27,.v-ch,.v-nav')))s.add(h)});s.forEach(later)});
function watch(){$$('.view').forEach(h=>{obs.observe(h,{childList:true,subtree:true});obs.observe(h,{attributes:true,attributeFilter:['class']})})}
U.onTheme=()=>{if(sc.sea)sc.sea.theme(U.theme!=='noche');const h=$('.view.active');if(h&&h.offsetParent)paint(h)};
let rz;root.addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{const h=$('.view.active');if(h&&h.offsetParent){paint(h);lay()}},160)});
(function go(n){if(root.__GX&&$('.view')){watch();$$('.view.active').forEach(later)}else if(n<600)setTimeout(()=>go(n+1),300)})(0);
U._sc=sc;
})(window);
