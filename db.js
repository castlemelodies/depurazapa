/* Capa de datos: mismo código para modo local y modo compartido (Supabase). */
(function(){
'use strict';
const CFG=window.DZ_CONFIG||{backend:'local'};
const shared=CFG.backend==='supabase'&&CFG.supabase&&CFG.supabase.url&&CFG.supabase.anonKey;

const lsKey=t=>'dz-db-'+t;
const lsGet=t=>{try{return JSON.parse(localStorage.getItem(lsKey(t)))||[]}catch(e){return[]}};
const lsSet=(t,v)=>{try{localStorage.setItem(lsKey(t),JSON.stringify(v));return true}catch(e){return false}};
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);

const local={
  async list(t){return lsGet(t)},
  async insert(t,row){
    const r=Object.assign({id:uid(t[0]),created:Date.now()},row);
    const a=lsGet(t);a.push(r);
    if(!lsSet(t,a))throw new Error('No se pudo guardar en el navegador.');
    return {row:r,pending:false};
  },
  async remove(t,id){lsSet(t,lsGet(t).filter(x=>x.id!==id))}
};

const api=(path,opt={})=>{
  const base=CFG.supabase.url.replace(/\/+$/,'');
  const k=CFG.supabase.anonKey;
  return fetch(base+'/rest/v1/'+path,Object.assign({},opt,{headers:Object.assign({apikey:k,Authorization:'Bearer '+k,'Content-Type':'application/json'},opt.headers||{})}));
};
const remote={
  async list(t){
    const r=await api(t+'?select=id,created_at,data&order=created_at.desc&limit=500');
    if(!r.ok)throw new Error('No se pudo cargar ('+r.status+')');
    return (await r.json()).map(x=>Object.assign({},x.data,{id:x.id,created:Date.parse(x.created_at)}));
  },
  async insert(t,row){
    const r=await api(t,{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({data:row})});
    if(!r.ok)throw new Error('No se pudo enviar ('+r.status+')');
    return {row:null,pending:true}; // queda pendiente de revisión
  },
  async remove(){throw new Error('No disponible en modo compartido')}
};

const impl=shared?remote:local;
window.DZ={
  mode:shared?'shared':'local',
  canDelete:!shared,
  list:(t)=>impl.list(t),
  insert:(t,row)=>impl.insert(t,row),
  remove:(t,id)=>impl.remove(t,id)
};

/* Utilidades comunes */
DZ.el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
DZ.toast=m=>{const t=document.getElementById('toast');if(!t)return;t.textContent=m;t.classList.add('show');clearTimeout(DZ._tt);DZ._tt=setTimeout(()=>t.classList.remove('show'),3200)};
DZ.safeUrl=(v)=>{
  v=(v||'').trim(); if(!v)return '';
  if(/^@[\w.]{1,30}$/.test(v))return 'https://instagram.com/'+v.slice(1);
  if(!/^https?:\/\//i.test(v))v='https://'+v;
  try{const u=new URL(v);return /^https?:$/.test(u.protocol)&&u.hostname.includes('.')?u.href:''}catch(e){return ''}
};
DZ.digits=v=>(v||'').replace(/[^\d+]/g,'');
DZ.getLS=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}};
DZ.setLS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};

/* Correo: avisos al buzón de la web mediante FormSubmit (ver config.js) */
DZ.mailAddress=()=>{const m=CFG.mail||{};return m.user&&m.domain?m.user+'@'+m.domain:''};
DZ.sendMail=async function({subject,fields,replyTo,autoresponse}){
  const to=DZ.mailAddress(); if(!to)throw new Error('El correo de la web no está configurado.');
  /* freno básico anti-spam: 1 envío cada 20 s por navegador */
  const last=DZ.getLS('dz-lastmail',0); if(Date.now()-last<20000)throw new Error('Espera unos segundos antes de enviar otro mensaje.');
  const body=Object.assign({_subject:subject,_template:'table',_captcha:'false'},fields);
  if(replyTo){body.email=replyTo;if(autoresponse)body._autoresponse=autoresponse}
  let r,j;
  try{
    r=await fetch('https://formsubmit.co/ajax/'+encodeURIComponent(to),{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body)});
    j=await r.json().catch(()=>({}));
  }catch(e){throw new Error('No se pudo enviar (¿sin conexión?). Inténtalo de nuevo.')}
  if(String(j.success)==='false'&&/activat/i.test(j.message||'')){
    console.warn('DEPURAZAPA: el buzón aún no está activado. Abre el correo de FormSubmit en '+to+' y pulsa «Activate Form».');
    throw new Error('El buzón de la web se está terminando de configurar. Inténtalo de nuevo en unas horas o escríbenos desde tu correo.');
  }
  if(!r.ok||String(j.success)==='false')throw new Error('No se pudo enviar el mensaje. Inténtalo en un rato.');
  DZ.setLS('dz-lastmail',Date.now());
  return j;
};

/* Ejemplos para que el directorio no esté vacío (claramente marcados) */
DZ.seedShops=[
 {id:'ex1',seed:true,name:'Taller de ejemplo · Madrid',city:'Madrid',country:'España',address:'Centro',lat:40.4168,lng:-3.7038,services:['Resuelado','Tacones','Cosido'],hours:'L–V 9:30–19:30',desc:'Ficha de ejemplo para mostrar cómo se ve una zapatería en el directorio.'},
 {id:'ex2',seed:true,name:'Taller de ejemplo · Ciudad de México',city:'Ciudad de México',country:'México',address:'Centro histórico',lat:19.4326,lng:-99.1332,services:['Resuelado','Zapatillas / sneakers','Tintes y limpieza'],hours:'L–S 10:00–19:00',desc:'Ficha de ejemplo. Publica la tuya para aparecer aquí.'},
 {id:'ex3',seed:true,name:'Taller de ejemplo · Buenos Aires',city:'Buenos Aires',country:'Argentina',address:'Microcentro',lat:-34.6037,lng:-58.3816,services:['Cosido','Marroquinería','Cremalleras'],hours:'L–V 9:00–18:00',desc:'Ficha de ejemplo. Aquí aparecerán los talleres reales.'}
];
})();
