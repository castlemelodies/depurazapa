(function(){
'use strict';
document.documentElement.classList.add('js');
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const store={
  get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
};
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};

/* aviso breve */
let toastT;
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2600)}

/* menú móvil */
const burger=$('#burger'), menu=$('#menu');
const closeMenu=()=>{menu.classList.remove('open');burger.setAttribute('aria-expanded','false')};
burger.addEventListener('click',()=>{const o=menu.classList.toggle('open');burger.setAttribute('aria-expanded',o)});
$$('a',menu).forEach(a=>a.addEventListener('click',closeMenu));
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});

/* aparición al hacer scroll */
if('IntersectionObserver' in window){
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
  $$('.reveal').forEach(el=>io.observe(el));
}else $$('.reveal').forEach(el=>el.classList.add('in'));
$('#yr').textContent=new Date().getFullYear();

/* pestañas de recursos (con teclado) */
const tabs=$$('#tabs button');
function selectTab(b,focus){
  tabs.forEach(x=>{x.setAttribute('aria-selected',x===b);x.tabIndex=x===b?0:-1});
  $$('.tabpane').forEach(p=>p.classList.toggle('active',p.id==='tab-'+b.dataset.tab));
  if(focus)b.focus();
}
tabs.forEach((b,i)=>{
  b.tabIndex=i?-1:0;
  b.addEventListener('click',()=>selectTab(b));
  b.addEventListener('keydown',e=>{
    const k={ArrowRight:1,ArrowLeft:-1}[e.key]; if(!k)return;
    e.preventDefault(); selectTab(tabs[(i+k+tabs.length)%tabs.length],true);
  });
});

/* checklist */
const steps=[
 'Decidir qué servicios ofreceré (resuelado, cosido, sneakers, marroquinería…)',
 'Formarme con un maestro o curso y practicar con pares propios',
 'Visitar y comparar proveedores de material',
 'Elegir local o espacio de taller y revisar normativa',
 'Darme de alta y resolver licencia, seguros y gestoría',
 'Comprar maquinaria básica y herramientas',
 'Hacer el primer stock de consumibles y productos a la venta',
 'Definir tarifas y publicarlas',
 'Crear ficha de Google y redes con fotos de antes y después',
 'Presentarme a tiendas y negocios cercanos',
 'Abrir la puerta y atender mi primer cliente'
];
const done=new Set(store.get('dz-check',[]));
const ul=$('#check');
function prog(){const p=Math.round(done.size/steps.length*100);$('#bar').style.width=p+'%';$('#pct').textContent=p+'%'}
steps.forEach((t,i)=>{
  const li=el('li'), lb=el('label'), cb=el('input'), sp=el('span',null,t);
  cb.type='checkbox'; cb.checked=done.has(i);
  cb.addEventListener('change',()=>{cb.checked?done.add(i):done.delete(i);store.set('dz-check',[...done]);prog();if(done.size===steps.length)toast('¡Todo listo! Ahora a abrir la puerta 🔥')});
  lb.append(cb,sp); li.append(lb); ul.append(li);
});
prog();

/* visor de fotos + créditos */
const lb=$('#lightbox');
$$('.photo, .banner').forEach(p=>{
  const img=$('img',p); if(!img)return;
  p.tabIndex=0; p.setAttribute('role','button'); p.setAttribute('aria-label','Ampliar foto: '+img.alt);
  p.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openPhoto(img)}});
});
function openPhoto(img){
  $('#lbImg').src=img.currentSrc||img.src; $('#lbImg').alt=img.alt;
  $('#lbCap').textContent=img.alt+' — '+(img.dataset.credit||'');
  if(lb.showModal)lb.showModal(); else lb.setAttribute('open','');
}
document.addEventListener('click',e=>{
  const img=e.target.closest('.photo img, .banner img'); if(img){openPhoto(img);return}
  const ph=e.target.closest('.photo'); if(ph&&$('img',ph))openPhoto($('img',ph));
});
$('#lbClose').addEventListener('click',()=>lb.close());
lb.addEventListener('click',e=>{if(e.target===lb)lb.close()});
const cl=$('#creditList');
$$('img[data-credit]').forEach(img=>{cl.append(el('li',null,img.alt+' — '+img.dataset.credit))});

/* ============ TABLÓN ============ */
const KEY='dz-posts-v2', ME='dz-me', MINE='dz-mine', LIKED='dz-liked', HIDESEED='dz-hideseed';
const DAY=86400000;
const seed=[
 {id:'s1',name:'Taller Manolo',city:'Sevilla',tag:'Consejo',msg:'Antes de pegar una suela, lija bien y deja que el adhesivo oree el tiempo justo. El 80% de los despegues vienen de ahí.',t:Date.now()-DAY*3,likes:7,seed:true,replies:[{id:'s1r',name:'Lucía',msg:'Gracias, justo me falló por eso la última vez.',t:Date.now()-DAY*2.5,seed:true}]},
 {id:'s2',name:'Lucía',city:'Valencia',tag:'Pregunta',msg:'¿Alguien tiene experiencia resolando zapatillas de colección? ¿Qué pegamento usáis?',t:Date.now()-DAY*2,likes:3,seed:true,replies:[]},
 {id:'s3',name:'Don Anselmo',city:'Bogotá',tag:'Experiencia',msg:'32 años en el banco y lo que más me gusta sigue siendo el momento en que el cliente recoge su zapato como nuevo.',t:Date.now()-DAY,likes:12,seed:true,replies:[]}
];
let posts=store.get(KEY,null); if(!Array.isArray(posts)){posts=seed;store.set(KEY,posts)}
const mine=new Set(store.get(MINE,[]));
const liked=new Set(store.get(LIKED,[]));
let me=store.get(ME,{name:'',city:''});
let state={filter:'Todos',q:'',sort:'new',limit:8,hideSeed:store.get(HIDESEED,false),tag:'Experiencia',openReply:null,confirmDel:null,newId:null};
const save=()=>store.set(KEY,posts);

const colors=['#c48a52','#e2581b','#e3a72a','#8a4b21','#b5694a','#d9a066'];
const colorOf=n=>{let h=0;for(const c of n)h=(h*31+c.charCodeAt(0))>>>0;return colors[h%colors.length]};
function avatar(name){const a=el('div','avatar',(name||'?').trim().charAt(0)||'?');a.style.background=colorOf(name||'?');a.setAttribute('aria-hidden','true');return a}
function ago(t){const m=Math.floor((Date.now()-t)/60000);if(m<1)return'ahora';if(m<60)return'hace '+m+' min';const h=Math.floor(m/60);if(h<24)return'hace '+h+' h';const d=Math.floor(h/24);return d<30?'hace '+d+' d':new Date(t).toLocaleDateString('es')}

/* compositor */
const fName=$('#fName'), fCity=$('#fCity'), fMsg=$('#fMsg');
fName.value=me.name||''; fCity.value=me.city||'';
function refreshMe(){const a=$('#meAvatar');const n=fName.value.trim();a.textContent=n?n.charAt(0):'?';a.style.background=n?colorOf(n):'var(--tan)'}
refreshMe(); fName.addEventListener('input',refreshMe);
$$('#tagPick button').forEach(b=>b.addEventListener('click',()=>{
  state.tag=b.dataset.v;$$('#tagPick button').forEach(x=>x.setAttribute('aria-checked',x===b));
  const ph={Experiencia:'Cuéntanos tu experiencia en el taller…',Pregunta:'¿Qué quieres preguntar a otros reparadores?',Consejo:'Comparte un truco o consejo del oficio…',Comentario:'Deja tu comentario…'};
  fMsg.placeholder=ph[b.dataset.v];
}));
fMsg.addEventListener('input',()=>{$('#count').textContent=fMsg.value.length+' / 500'});
fMsg.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();$('#postForm').requestSubmit()}});
$('#postForm').addEventListener('submit',e=>{
  e.preventDefault();
  const name=fName.value.trim(), text=fMsg.value.trim();
  if(!name){fName.focus();toast('Escribe tu nombre');return}
  if(!text){fMsg.focus();toast('Escribe un mensaje');return}
  me={name,city:fCity.value.trim()};store.set(ME,me);
  const id='p'+Date.now();
  posts.push({id,name,city:me.city,tag:state.tag,msg:text,t:Date.now(),likes:0,replies:[]});
  mine.add(id);store.set(MINE,[...mine]);save();
  fMsg.value='';$('#count').textContent='0 / 500';
  Object.assign(state,{filter:'Todos',q:'',sort:'new',newId:id});
  $('#search').value='';$('#sort').value='new';
  $$('#filters button').forEach(x=>x.classList.toggle('on',x.dataset.f==='Todos'));
  render();toast('¡Publicado!');
  setTimeout(()=>{state.newId=null},3000);
});

/* barra de filtros */
$$('#filters button').forEach(b=>b.addEventListener('click',()=>{
  $$('#filters button').forEach(x=>x.classList.toggle('on',x===b));state.filter=b.dataset.f;state.limit=8;render();
}));
$('#search').addEventListener('input',e=>{state.q=e.target.value.trim().toLowerCase();state.limit=8;render()});
$('#sort').addEventListener('change',e=>{state.sort=e.target.value;render()});
$('#more').addEventListener('click',()=>{state.limit+=8;render()});
const seedBtn=$('#toggleSeed');
function seedLabel(){seedBtn.textContent=state.hideSeed?'Mostrar mensajes de ejemplo':'Ocultar mensajes de ejemplo'}
seedBtn.addEventListener('click',()=>{state.hideSeed=!state.hideSeed;store.set(HIDESEED,state.hideSeed);seedLabel();render()});
seedLabel();

/* pintar mensajes */
function visible(){return posts.filter(p=>!(state.hideSeed&&p.seed))}
function render(){
  const all=visible();
  $$('#filters button').forEach(b=>{
    const f=b.dataset.f;$('em',b).textContent=f==='Todos'?all.length:all.filter(p=>p.tag===f).length;
  });
  let list=all.filter(p=>(state.filter==='Todos'||p.tag===state.filter)&&(!state.q||(p.name+' '+p.msg+' '+(p.city||'')).toLowerCase().includes(state.q)));
  list.sort(state.sort==='top'?(a,b)=>(b.likes||0)-(a.likes||0)||b.t-a.t:(a,b)=>b.t-a.t);
  const box=$('#posts'); box.textContent='';
  if(!list.length){box.append(el('div','empty',state.q||state.filter!=='Todos'?'No hay mensajes con ese filtro.':'Aún no hay mensajes. Sé el primero en escribir.'));$('#more').hidden=true;return}
  list.slice(0,state.limit).forEach(p=>box.append(card(p)));
  $('#more').hidden=list.length<=state.limit;
}
function card(p){
  const d=el('article','msg'+(p.id===state.newId?' new':''));
  d.append(avatar(p.name));
  const body=el('div','msg-body');
  const h=el('div','msg-head');
  h.append(el('b',null,p.name),el('span','t '+p.tag,p.tag));
  if(p.seed)h.append(el('span','ej','ejemplo'));
  h.append(el('small',null,(p.city?p.city+' · ':'')+ago(p.t)));
  body.append(h,el('p',null,p.msg));
  const a=el('div','msg-act');
  const lk=el('button',liked.has(p.id)?'liked':'','♥ '+(p.likes||0));
  lk.title=liked.has(p.id)?'Quitar voto':'Me gusta';
  lk.addEventListener('click',()=>{
    if(liked.has(p.id)){liked.delete(p.id);p.likes=Math.max(0,(p.likes||1)-1)}else{liked.add(p.id);p.likes=(p.likes||0)+1}
    store.set(LIKED,[...liked]);save();render();
  });
  const rp=el('button',null,'↩ Responder'+(p.replies&&p.replies.length?' ('+p.replies.length+')':''));
  rp.addEventListener('click',()=>{state.openReply=state.openReply===p.id?null:p.id;render();if(state.openReply){const t=$('.msg textarea');t&&t.focus()}});
  a.append(lk,rp);
  if(mine.has(p.id)){
    const del=el('button','danger',state.confirmDel===p.id?'¿Seguro? Pulsa otra vez':'Borrar');
    del.addEventListener('click',()=>{
      if(state.confirmDel===p.id){posts=posts.filter(x=>x.id!==p.id);save();state.confirmDel=null;toast('Mensaje borrado');render()}
      else{state.confirmDel=p.id;render();setTimeout(()=>{if(state.confirmDel===p.id){state.confirmDel=null;render()}},3500)}
    });
    a.append(del);
  }
  body.append(a);
  if(p.replies&&p.replies.length){
    const rs=el('div','replies');
    p.replies.forEach(r=>{
      const x=el('div','reply');
      const b=el('b',null,r.name);x.append(b,el('small',null,ago(r.t)),el('p',null,r.msg));rs.append(x);
    });
    body.append(rs);
  }
  if(state.openReply===p.id){
    const f=el('form','reply-form');
    const ta=el('textarea');ta.placeholder='Escribe tu respuesta…';ta.maxLength=400;ta.required=true;ta.setAttribute('aria-label','Respuesta');
    const row=el('div','row');
    const nm=el('input');nm.placeholder='Tu nombre';nm.maxLength=30;nm.value=me.name||'';nm.required=true;nm.setAttribute('aria-label','Tu nombre');
    const bt=el('button','btn','Enviar');bt.type='submit';
    const cn=el('button','linkbtn','Cancelar');cn.type='button';cn.addEventListener('click',()=>{state.openReply=null;render()});
    row.append(nm,bt,cn);f.append(ta,row);
    ta.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();f.requestSubmit()}});
    f.addEventListener('submit',e=>{
      e.preventDefault();
      const n=nm.value.trim(),t=ta.value.trim(); if(!n||!t)return;
      me.name=n;store.set(ME,me);fName.value=n;refreshMe();
      (p.replies=p.replies||[]).push({id:'r'+Date.now(),name:n,msg:t,t:Date.now()});
      save();state.openReply=null;render();toast('Respuesta enviada');
    });
    body.append(f);
  }
  d.append(body);
  return d;
}
render();
})();
