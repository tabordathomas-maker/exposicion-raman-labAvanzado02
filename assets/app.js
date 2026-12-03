// Utilidades compartidas: escenas, gráficas SVG, ALS y colores.
window.R=(function(){
const $=id=>document.getElementById(id);
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const fmt=(x,d=0)=>Number(x).toLocaleString('es-CO',{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:false});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const FAM={agazul:'Aguardiente azul',agrojo:'Aguardiente rojo',agverd:'Aguardiente verde',ice:'Smirnoff Ice',lulo:'Smirnoff lulo',ronb:'Ron blanco',roncal1spuro:'Ron de Caldas',tam:'Smirnoff tamarindo',vino1s:'Vino',whibw1s:'Whisky (bw)',whipuro1s:'Whisky (puro)'};
const FAMS=Object.keys(FAM);
const CON=['agrojo','ice','roncal1spuro','vino1s','whipuro1s'];
const LV=['puro','1_2','1_1','3_2','2_1'];
const LVN={puro:'puro','1_2':'33 %','1_1':'50 %','3_2':'60 %','2_1':'67 %'};
const LVV={puro:0,'1_2':0.5,'1_1':1,'3_2':1.5,'2_1':2};
const lvCol=l=>({puro:css('--ink'),'1_2':'#f4c27a','1_1':'#f0a03c','3_2':'#d9661a','2_1':'#a3330c'}[l]);

// Gráfica de líneas en SVG a tamaño real.
function plot(svg,o){
  const bx=o.box||[0,0,svg.clientWidth,svg.clientHeight];const W=bx[2],H=bx[3];if(!W)return null;
  const m=Object.assign({l:16,r:16,t:30,b:40},o.m||{});
  const [a,b]=o.xr,[c,d]=o.yr;const X=x=>m.l+(x-a)/(b-a)*(W-m.l-m.r),Y=y=>H-m.b-(y-c)/(d-c)*(H-m.t-m.b);
  const mut=css('--mut'),line=css('--line');let s='';
  s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${H-m.b}" y2="${H-m.b}" stroke="${line}" stroke-width="1.5"/>`;
  const st=o.xstep||niceStep(b-a,W<520?4:7);
  for(let x=Math.ceil(a/st)*st;x<=b+1e-9;x+=st)s+=`<line x1="${X(x)}" x2="${X(x)}" y1="${H-m.b}" y2="${H-m.b+5}" stroke="${mut}"/><text x="${X(x)}" y="${H-m.b+21}" font-size="14" text-anchor="middle" fill="${mut}">${o.xfmt?o.xfmt(x):String(+x.toFixed(4)).replace('.',',')}</text>`;
  if(o.xlabel)s+=`<text x="${W-m.r}" y="${H-4}" font-size="13" text-anchor="end" fill="${mut}">${o.xlabel}</text>`;
  if(o.yticks)for(const [y,t] of o.yticks)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(y)}" y2="${Y(y)}" stroke="${line}"/><text x="${m.l-6}" y="${Y(y)+5}" font-size="13" text-anchor="end" fill="${mut}">${t}</text>`;
  for(const k of (o.marks||[])){if(k.x<a||k.x>b)continue;const an=k.anchor||'middle';
    s+=`<line x1="${X(k.x)}" x2="${X(k.x)}" y1="${m.t-4}" y2="${H-m.b}" stroke="${k.color||mut}" stroke-dasharray="4 5" stroke-width="${k.w||1.3}"/><text x="${X(k.x)+(an==='end'?-4:an==='start'?4:0)}" y="${m.t-10}" font-size="15" font-weight="700" text-anchor="${an}" fill="${k.color||mut}">${k.label}</text>`}
  for(const r of (o.series||[])){let p='';const n=r.y.length;
    for(let i=0;i<n;i++){const x=r.xs?r.xs[i]:r.x0+i*r.dx;if(x<a-r.dx||x>b+(r.dx||0))continue;const v=Math.max(c-(d-c)*.05,Math.min(d+(d-c)*.05,r.y[i]));p+=(p?'L':'M')+X(x).toFixed(1)+','+Y(v).toFixed(1)}
    if(r.fill)s+=`<path d="${p}L${X(Math.min(b,r.x0+(n-1)*r.dx))},${Y(c)}L${X(Math.max(a,r.x0))},${Y(c)}Z" fill="${r.color}" opacity="${r.fill}"/>`;
    if(r.w!==0)s+=`<path d="${p}" fill="none" stroke="${r.color}" stroke-width="${r.w||2}" ${r.dash?`stroke-dasharray="${r.dash}"`:''} opacity="${r.op??1}" stroke-linejoin="round"/>`}
  if(o.extra)s+=o.extra(X,Y,W,H);
  if(o.box)s=`<g transform="translate(${bx[0]},${bx[1]})">${s}</g>`;
  if(o.str)return {s,X:x=>bx[0]+X(x),Y:y=>bx[1]+Y(y),W,H};
  svg.innerHTML=s;return {X,Y,W,H};
}
function niceStep(span,n){const r=span/n,p=10**Math.floor(Math.log10(r)),f=r/p;return (f<1.5?1:f<3.5?2:f<7.5?5:10)*p}

// Línea base ALS (Eilers y Boelens): (W + λ DᵀD) z = W y, resuelto como sistema pentadiagonal.
function als(y,lam,p,niter=12){
  const n=y.length,w=new Float64Array(n).fill(1);let z=new Float64Array(n);
  const d0=new Float64Array(n),d1=new Float64Array(n),d2=new Float64Array(n);
  for(let i=0;i<n;i++){d0[i]=(i===0||i===n-1)?1:(i===1||i===n-2)?5:6}
  for(let i=0;i<n-1;i++){d1[i]=(i===0||i===n-2)?-2:-4}
  for(let i=0;i<n-2;i++)d2[i]=1;
  const A0=new Float64Array(n),A1=new Float64Array(n),A2=new Float64Array(n),L1=new Float64Array(n),L2=new Float64Array(n),D=new Float64Array(n),q=new Float64Array(n);
  for(let it=0;it<niter;it++){
    for(let i=0;i<n;i++){A0[i]=w[i]+lam*d0[i];A1[i]=lam*d1[i];A2[i]=lam*d2[i]}
    for(let i=0;i<n;i++){ // LDLᵀ banda 2
      let di=A0[i];if(i>=1)di-=L1[i-1]**2*D[i-1];if(i>=2)di-=L2[i-2]**2*D[i-2];D[i]=di;
      if(i<n-1){let v=A1[i];if(i>=1)v-=L2[i-1]*L1[i-1]*D[i-1];L1[i]=v/di}
      if(i<n-2)L2[i]=A2[i]/di}
    for(let i=0;i<n;i++){let v=w[i]*y[i];if(i>=1)v-=L1[i-1]*q[i-1];if(i>=2)v-=L2[i-2]*q[i-2];q[i]=v}
    for(let i=0;i<n;i++)q[i]/=D[i];
    for(let i=n-1;i>=0;i--){let v=q[i];if(i<n-1)v-=L1[i]*z[i+1];if(i<n-2)v-=L2[i]*z[i+2];z[i]=v}
    for(let i=0;i<n;i++)w[i]=y[i]>z[i]?p:1-p}
  return z}

// Savitzky–Golay (coeficientes por mínimos cuadrados) y Hampel.
function sgCoef(win,ord){const h=(win-1)/2,A=[];for(let i=-h;i<=h;i++){const r=[];for(let k=0;k<=ord;k++)r.push(i**k);A.push(r)}
  const M=[];for(let a=0;a<=ord;a++){M.push([]);for(let b=0;b<=ord;b++){let s=0;for(const r of A)s+=r[a]*r[b];M[a].push(s)}}
  const n=ord+1,I=M.map((r,i)=>r.concat(Array.from({length:n},(_,j)=>+(i===j))));
  for(let i=0;i<n;i++){let piv=I[i][i];for(let j=0;j<2*n;j++)I[i][j]/=piv;for(let k=0;k<n;k++)if(k!==i){const f=I[k][i];for(let j=0;j<2*n;j++)I[k][j]-=f*I[i][j]}}
  return A.map(r=>r.reduce((s,v,k)=>s+I[0][n+k]*v,0))}
function sg(y,win,ord){const c=sgCoef(win,ord),h=(win-1)/2,n=y.length,o=y.slice();for(let i=h;i<n-h;i++){let s=0;for(let k=-h;k<=h;k++)s+=c[k+h]*y[i+k];o[i]=s}return o}
function hampel(y,v=5,u=4){const o=y.slice(),idx=[];for(let i=v;i<y.length-v;i++){const s=y.slice(i-v,i+v+1).sort((a,b)=>a-b),m=s[v];const mad=s.map(t=>Math.abs(t-m)).sort((a,b)=>a-b)[v];if(mad>0&&Math.abs(y[i]-m)>u*1.4826*mad){o[i]=m;idx.push(i)}}return{y:o,idx}}

// Motor de escenas: → / espacio avanza, ← retrocede, N notas, F pantalla completa.
function deck(steps,draw){const R0=reduce;
  let i=0;try{const h=+location.hash.replace('#e','');if(h>=1&&h<=steps.length)i=h-1}catch(e){}
  const dots=$('dots');dots.innerHTML=steps.map((s,k)=>`<button aria-label="Escena ${k+1}: ${esc(s.t)}" data-k="${k}"></button>`).join('');
  function show(k){i=Math.max(0,Math.min(steps.length-1,k));const s=steps[i];
    $('stepn').textContent=`Escena ${i+1} de ${steps.length}`;$('st').innerHTML=s.t;$('sp').innerHTML=s.p||'';
    $('ctrl').innerHTML=s.c||'';const n=s.n;$('note').innerHTML=!n?'':typeof n==='string'?'<p><b>Qué decir:</b> '+n+'</p>':(n.d?'<p><b>Qué decir</b> '+n.d+'</p>':'')+(n.e?'<p><b>Explicación</b> '+n.e+'</p>':'')+(n.q?'<p><b>Si preguntan</b> '+n.q+'</p>':'');
    for(const b of dots.children)b.setAttribute('aria-current',+b.dataset.k===i);
    $('prev').disabled=i===0;$('next').textContent=i===steps.length-1?'Volver al inicio':'Siguiente →';
    try{history.replaceState(null,'','#e'+(i+1))}catch(e){}
    if(s.init)s.init();draw(s,i)}
  dots.addEventListener('click',e=>{const b=e.target.closest('button');if(b)show(+b.dataset.k)});
  $('prev').addEventListener('click',()=>show(i-1));
  $('next').addEventListener('click',()=>show(i===steps.length-1?0:i+1));
  $('notesb').addEventListener('click',()=>{document.body.classList.toggle('shownotes');const on=document.body.classList.contains('shownotes');$('notesb').setAttribute('aria-pressed',on);if(on)$('note').scrollIntoView({block:'nearest',behavior:R0?'auto':'smooth'})});
  $('fsb').addEventListener('click',()=>{try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}catch(e){}});
  document.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;
    if(e.key==='ArrowRight'||e.key==='PageDown'||(e.key===' '&&e.target.tagName!=='BUTTON')){e.preventDefault();if(i<steps.length-1)show(i+1)}
    else if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();show(i-1)}
    else if(e.key==='n'||e.key==='N')$('notesb').click();
    else if(e.key==='f'||e.key==='F')$('fsb').click()});
  const ro=new ResizeObserver(()=>draw(steps[i],i));ro.observe($('fig'));
  new MutationObserver(()=>draw(steps[i],i)).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>draw(steps[i],i));
  addEventListener('hashchange',()=>{const h=+location.hash.replace('#e','');if(h>=1&&h<=steps.length&&h-1!==i)show(h-1)});
  show(i);return{redraw:()=>draw(steps[i],i),get i(){return i}}}
return{$,css,fmt,esc,reduce,FAM,FAMS,CON,LV,LVN,LVV,lvCol,plot,als,sg,hampel,deck,niceStep}})();
