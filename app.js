'use strict';
const SEDES={'el-bosque':'Smart Fit CC El Bosque','llano-grande':'Smart Fit Llano Grande'};
const NOM='ECU.A3.5.2.F.03 Entrega de infraestructura · V04 borrador 2';
const sede=new URLSearchParams(location.search).get('s'),CFG=window.CFG||{},ONLINE=!!(CFG.url&&CFG.key),app=document.getElementById('app');
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hoy=()=>new Date().toLocaleDateString('en-CA'),fmt=f=>f?f.split('-').reverse().join('/'):'';
const AREAS=[...new Set(F03.map(x=>x[3]))],ck=n=>n.replace(/\./g,'_');
let R={},COLA={},codigo='',soloNo=false,abiertas=new Set(),firmas=null;
/* ---- guardado en el celular (IndexedDB aguanta las fotos) ---- */
const idb=new Promise((ok,ko)=>{const q=indexedDB.open('f03',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>ok(q.result);q.onerror=()=>ko(q.error)});
const leer=async k=>{const d=await idb;return new Promise(ok=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>ok()})};
const poner=async(k,v)=>{const d=await idb;return new Promise((ok,ko)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=ok;t.onerror=()=>ko(t.error)})};
const LLAVE=sede+(ONLINE?'|linea':''); /* lo anotado en modo de prueba no se sube */
const guardarLocal=()=>poner(LLAVE,{R,COLA,codigo}).catch(()=>estado('⚠️ Este celular no pudo guardar. Libera espacio.'));
function estado(t){const e=$('#estado');e.hidden=!t;e.textContent=t||''}
/* ---- base en línea (Supabase, solo funciones con código de sede) ---- */
async function rpc(fn,args){
 const r=await fetch(CFG.url+'/rest/v1/rpc/'+fn,{method:'POST',headers:{'Content-Type':'application/json',apikey:CFG.key,...(CFG.key.startsWith('eyJ')?{Authorization:'Bearer '+CFG.key}:{})},body:JSON.stringify({p_sede:sede,p_codigo:codigo,...args})});
 if(!r.ok)throw new Error('red');const d=await r.json();if(d&&d.ok===false)throw new Error(d.err);return d}
let enviando=null;
function enviar(){
 if(!ONLINE||enviando)return enviando;
 enviando=(async()=>{try{for(const k of Object.keys(COLA)){const t=R[k].t;await rpc('f03_guardar',{p_k:k,p_data:R[k]});if(R[k].t===t)delete COLA[k];await guardarLocal()}pintarEstado()}
  catch(e){estado(e.message==='codigo'?'El código no es válido.':'Sin conexión: '+Object.keys(COLA).length+' cambio(s) guardado(s) en el celular. Se enviarán solos.')}
  })().then(()=>{enviando=null;if(Object.keys(COLA).length&&navigator.onLine)setTimeout(enviar,4000)});
 return enviando}
async function traer(){const d=await rpc('f03_estado',{});const rem=d.items||{};for(const k in rem)if(!COLA[k])R[k]=rem[k];await guardarLocal()}
const pintarEstado=()=>estado(!ONLINE?'MODO DE PRUEBA · se guarda solo en este celular':Object.keys(COLA).length?'Enviando…':'Guardado en línea ✓');
/* ---- respuestas ---- */
const get=k=>R[k]||{},firmada=()=>get('fin').estado==='entregada';
function set(k,cambio){R[k]={...get(k),...cambio,t:Date.now()};if(ONLINE)COLA[k]=1;guardarLocal().then(()=>{pintarEstado();enviar()});pintar()}
function stats(){const v=x=>get(ck(x[0])).v,no=F03.filter(x=>v(x)==='no'),si=F03.filter(x=>v(x)==='si').length,na=F03.filter(x=>v(x)==='na').length;
 return{tot:F03.length,si,na,no,resp:si+na+no.length,crit:no.filter(x=>x[2]).length,incom:no.filter(x=>{const d=get(ck(x[0]));return!(d.o&&d.resp&&d.fecha)}).length,sinFoto:AREAS.filter((a,i)=>!(get('a'+i).fotos||[]).length).length}}
const pl=(n,u,v)=>n+' '+(n===1?u:v);
const fotos=(k,lock)=>(get(k).fotos||[]).map((f,n)=>`<figure><img src="${esc(f)}" alt="Foto ${n+1}">${lock?'':`<button type="button" data-quitar="${k}" data-n="${n}" aria-label="Quitar foto">✕</button>`}</figure>`).join('')+(lock?'':`<label class="foto">📷 Foto<input type="file" accept="image/*" multiple hidden data-foto="${k}"></label>`);
function armar(){
 app.innerHTML=`<p class="note"><a href="./">← Cambiar de local</a></p><h2>${esc(SEDES[sede])}</h2><p class="note">Lo recorren juntos Construcción y Operaciones.</p>
 ${ONLINE?'':'<div class="aviso"><b>Modo de prueba.</b> Las respuestas quedan solo en este celular y no llegan a los pendientes.</div>'}
 <div class="res" id="res"></div><button type="button" class="g s" id="solo"></button>
 ${AREAS.map((a,i)=>{const l=F03.filter(x=>x[3]===a);return `<details data-a="${i}"><summary>${esc(a)}<span data-cnt></span></summary>
 ${[...new Set(l.map(x=>x[4]))].map(s=>`<h4>${esc(s)}</h4>`+l.filter(x=>x[4]===s).map(x=>`<div class="it" data-k="${ck(x[0])}"><p><b>${x[0]}</b> ${esc(x[1])} ${x[2]?'<span class="crit">Crítico</span>':''}</p>
 <div class="v" role="group" aria-label="Cumple">${[['si','Sí'],['no','No'],['na','N.A.']].map(([v,t])=>`<button type="button" data-v="${v}" aria-pressed="false">${t}</button>`).join('')}</div>
 <div class="det" hidden><label>Observación<textarea rows="2" data-f="o"></textarea></label><label>Responsable<input data-f="resp"></label><label>Fecha compromiso<input type="date" data-f="fecha"></label><div class="fotos"></div></div></div>`).join('')).join('')}
 <div class="area"><b>Registro fotográfico del área</b><div class="fotos" data-afotos></div></div></details>`}).join('')}
 <div class="res" id="fin"></div>`;
 app.querySelectorAll('details').forEach(d=>d.addEventListener('toggle',()=>{if(!soloNo)d.open?abiertas.add(d.dataset.a):abiertas.delete(d.dataset.a)}));
 pintar()}
function pintar(){
 if(!$('#res'))return;const s=stats(),lock=firmada(),p=n=>n/s.tot*100;
 $('#res').innerHTML=`<b>${Math.round(p(s.resp))}%</b> revisado · ${s.resp} de ${s.tot}<div class="bar"><i class="si" style="width:${p(s.si)}%"></i><i class="na" style="width:${p(s.na)}%"></i><i class="no" style="width:${p(s.no.length)}%"></i></div><div class="leg"><span><i class="si"></i>Sí ${s.si}</span><span><i class="na"></i>N.A. ${s.na}</span><span><i class="no"></i>No ${s.no.length}${s.crit?' ('+pl(s.crit,'crítico','críticos')+')':''}</span></div>`;
 $('#solo').textContent=soloNo?'Ver todo el checklist':'Ver solo los «No»';
 app.querySelectorAll('details').forEach(d=>{const i=d.dataset.a,l=F03.filter(x=>x[3]===AREAS[i]),n=l.filter(x=>get(ck(x[0])).v).length,no=l.filter(x=>get(ck(x[0])).v==='no').length;
  d.hidden=soloNo&&!no;d.open=soloNo?!!no:abiertas.has(i);d.querySelector('[data-cnt]').textContent=n+'/'+l.length+(no?' · '+no+' No':'');d.querySelector('[data-afotos]').innerHTML=fotos('a'+i,lock)});
 app.querySelectorAll('.it').forEach(row=>{const k=row.dataset.k,d=get(k);row.hidden=soloNo&&d.v!=='no';row.classList.toggle('f',d.v==='no');
  row.querySelectorAll('[data-v]').forEach(b=>{const on=b.dataset.v===d.v;b.setAttribute('aria-pressed',on);b.className=on?b.dataset.v:'';b.disabled=lock});
  const det=row.querySelector('.det');det.hidden=d.v!=='no';if(d.v!=='no')return;
  det.querySelectorAll('[data-f]').forEach(f=>{if(document.activeElement!==f)f.value=d[f.dataset.f]||'';f.disabled=lock});det.querySelector('.fotos').innerHTML=fotos(k,lock)});
 cierre(s)}
function cierre(s){
 const e=$('#fin');if(e.contains(document.activeElement)&&document.activeElement.tagName==='INPUT')return;
 const fin=get('fin'),falta=!s.resp?'Marca los ítems antes de firmar.':s.incom?'Completa observación, responsable y fecha en '+pl(s.incom,'«No»','«No»')+' para firmar.':'';
 const resumen=[s.no.length?pl(s.no.length,'pendiente','pendientes')+(s.crit?' ('+pl(s.crit,'crítico','críticos')+')':''):'',s.resp<s.tot?pl(s.tot-s.resp,'ítem','ítems')+' sin revisar':'',s.sinFoto?pl(s.sinFoto,'área','áreas')+' sin foto':''].filter(Boolean).join(' · ');
 if(!firmas&&!firmada())firmas=['Entrega (Construcción)','Recibe (Operaciones)'].map(rol=>({rol,nombre:'',cargo:'',firma:''}));
 e.innerHTML=`<h3>Cierre de la entrega</h3>${firmada()?`<p><b>Entrega firmada · ${fmt(fin.fecha)}</b></p><p class="note">${resumen||'Sin pendientes.'}</p>${fin.firmas.map(f=>`<div class="firma"><span><b>${esc(f.rol)}:</b> ${esc(f.nombre)} · ${esc(f.cargo)}</span><img src="${esc(f.firma)}" alt="Firma"></div>`).join('')}<button type="button" class="g s" data-do="reabrir">Reabrir el checklist</button>`
 :`<p class="note">${falta||(resumen?'Se firma con: '+resumen+'.':'Sin pendientes.')}</p>`+firmas.map((f,n)=>`<div class="firma"><b>${f.rol}</b><label>Nombre<input data-s="nombre" data-n="${n}" value="${esc(f.nombre)}"></label><label>Cargo<input data-s="cargo" data-n="${n}" value="${esc(f.cargo)}"></label><canvas width="600" height="180" data-pad="${n}" aria-label="Firmar aquí"></canvas><button type="button" class="g s" data-do="borrar" data-n="${n}">Borrar firma</button></div>`).join('')+'<button type="button" class="g" data-do="firmar">Firmar la entrega</button>'}
 <button type="button" class="g s" data-do="pdf">Descargar PDF</button><p class="note" id="msg"></p>`;
 e.querySelectorAll('canvas').forEach(cv=>{const f=firmas[cv.dataset.pad],x=cv.getContext('2d');x.lineWidth=4;x.lineCap='round';if(f.firma){const im=new Image();im.onload=()=>x.drawImage(im,0,0);im.src=f.firma}
  let on=false;const pt=ev=>{const r=cv.getBoundingClientRect();return[(ev.clientX-r.left)*cv.width/r.width,(ev.clientY-r.top)*cv.height/r.height]};
  cv.onpointerdown=ev=>{on=true;cv.setPointerCapture(ev.pointerId);x.beginPath();x.moveTo(...pt(ev))};cv.onpointermove=ev=>{if(on){x.lineTo(...pt(ev));x.stroke()}};
  cv.onpointerup=cv.onpointercancel=()=>{if(on){on=false;f.firma=cv.toDataURL('image/png')}}})}
/* fotos reducidas a 1280 px para que suban rápido */
const reducir=f=>new Promise((ok,ko)=>{const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{const k=Math.min(1,1280/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.7))};im.onerror=ko;im.src=u});
const cargar=src=>new Promise((ok,ko)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=ko;document.head.appendChild(s)});
async function pdf(){
 const m=$('#msg');try{if(!window.jspdf){await cargar('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');await cargar('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js')}}catch(e){m.textContent='Se necesita internet para generar el PDF.';return}
 const d=new jspdf.jsPDF({unit:'mm',format:'a4'}),s=stats(),fin=get('fin');d.setFontSize(12);d.text(NOM,12,14);d.setFontSize(9);
 d.text(`${SEDES[sede]} · ${firmada()?'Entrega firmada el '+fmt(fin.fecha):'Entrega sin firmar'} · Sí ${s.si} · No ${s.no.length} · N.A. ${s.na} · sin responder ${s.tot-s.resp}`,12,20);
 d.autoTable({startY:24,margin:{left:12,right:12},styles:{fontSize:7},headStyles:{fillColor:[0,0,0],textColor:[255,182,18]},head:[['N.º','Ítem','Crítico','Cumple','Observación','Responsable','Fecha']],
  body:F03.map(x=>{const r=get(ck(x[0])),n=r.v==='no';return[x[0],x[1],x[2]?'Sí':'',{si:'Sí',no:'No',na:'N.A.'}[r.v]||'',n?r.o||'':'',n?r.resp||'':'',n?fmt(r.fecha):'']}),columnStyles:{0:{cellWidth:11},1:{cellWidth:62},2:{cellWidth:12},3:{cellWidth:13}}});
 let y=d.lastAutoTable.finalY+8;if(firmada()){if(y>250){d.addPage();y=16}fin.firmas.forEach((f,n)=>{const x=12+n*95;d.addImage(f.firma,'PNG',x,y,60,18);d.text(`${f.rol}: ${f.nombre}`,x,y+23);d.text(f.cargo,x,y+27)})}
 d.save(`F03_Entrega_infraestructura_${sede}_${hoy()}.pdf`);m.textContent='PDF listo.'}
app.addEventListener('click',e=>{
 const v=e.target.closest('[data-v]');if(v){const k=v.closest('.it').dataset.k;set(k,{v:get(k).v===v.dataset.v?'':v.dataset.v});return}
 if(e.target.closest('#solo')){soloNo=!soloNo;pintar();return}
 const q=e.target.closest('[data-quitar]');if(q){const k=q.dataset.quitar;set(k,{fotos:get(k).fotos.filter((f,n)=>n!==+q.dataset.n)});return}
 const b=e.target.closest('[data-do]');if(!b)return;const a=b.dataset.do;
 if(a==='pdf')pdf();
 else if(a==='borrar'){firmas[b.dataset.n].firma='';document.activeElement.blur();cierre(stats())}
 else if(a==='reabrir'){if(confirm('¿Reabrir el checklist? Se quitarán las firmas.')){firmas=null;set('fin',{estado:'en curso',firmas:[]})}}
 else if(a==='firmar'){const s=stats();if(!s.resp||s.incom){$('#msg').textContent=!s.resp?'Marca los ítems antes de firmar.':'Completa los «No» antes de firmar.';return}if(!firmas.every(f=>f.nombre.trim()&&f.cargo.trim()&&f.firma)){$('#msg').textContent='Completa nombre, cargo y firma de quien entrega y de quien recibe.';return}set('fin',{estado:'entregada',fecha:hoy(),firmas})}});
app.addEventListener('input',e=>{const s=e.target.dataset.s;if(s&&firmas)firmas[e.target.dataset.n][s]=e.target.value});
app.addEventListener('change',async e=>{
 const f=e.target.dataset.f;if(f){set(e.target.closest('.it').dataset.k,{[f]:e.target.value.trim()});return}
 const k=e.target.dataset.foto;if(!k)return;const files=[...e.target.files];estado('Preparando '+pl(files.length,'foto','fotos')+'…');
 const nuevas=[];for(const x of files){try{nuevas.push(await reducir(x))}catch(err){alert('No se pudo leer una foto.')}}
 pintarEstado();if(nuevas.length)set(k,{fotos:(get(k).fotos||[]).concat(nuevas)})});
addEventListener('online',enviar);
document.addEventListener('visibilitychange',async()=>{if(ONLINE&&!document.hidden&&$('#res')){try{await traer();pintar()}catch(e){}}});
function pedirCodigo(msg){
 app.innerHTML=`<p class="note"><a href="./">← Cambiar de local</a></p><h2>${esc(SEDES[sede])}</h2><form id="fc"><label>Código de acceso del local<input id="cod" autocomplete="off" autocapitalize="characters" required></label><button class="g">Entrar</button></form><p class="note">${esc(msg||'Te lo entrega Construcción.')}</p>`;
 $('#fc').onsubmit=async e=>{e.preventDefault();codigo=$('#cod').value.trim().toUpperCase();try{await traer();await guardarLocal();armar();pintarEstado();enviar()}catch(err){pedirCodigo(err.message==='codigo'?'Código incorrecto.':'No hay conexión. Intenta de nuevo.')}}}
(async()=>{
 if(!SEDES[sede]){app.innerHTML='<h2>¿Qué local vas a recorrer?</h2>'+Object.entries(SEDES).map(([k,n])=>`<a class="sede" href="?s=${k}">${esc(n)}</a>`).join('');return}
 const g=await leer(LLAVE).catch(()=>null);if(g){R=g.R||{};COLA=g.COLA||{};codigo=g.codigo||''}
 if(ONLINE){try{await traer()}catch(e){if(e.message==='codigo'){const habia=codigo;codigo='';pedirCodigo(habia?'El código cambió o no es válido.':'');return}}}
 armar();pintarEstado();enviar()})();
