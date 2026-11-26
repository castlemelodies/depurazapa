/* Zapaterías: buscar la más cercana e inscribir la tuya (versión simple) */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const el=DZ.el;
const SERVICES=['Resuelado','Tacones','Cosido','Zapatillas','Marroquinería','Limpieza y tinte'];
const MINE='dz-myshops';
const S={shops:[],user:null,limit:5,map:null,layer:null,userMarker:null,markers:new Map(),mine:new Set(DZ.getLS(MINE,[]))};

/* ---------- utilidades ---------- */
const rad=d=>d*Math.PI/180;
function km(a,b){const R=6371,dLat=rad(b.lat-a.lat),dLng=rad(b.lng-a.lng);const x=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLng/2)**2;return 2*R*Math.asin(Math.sqrt(x))}
const fmtKm=d=>d<1?Math.round(d*1000)+' m':d<10?d.toFixed(1)+' km':Math.round(d)+' km';
async function geocode(q){
  const r=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1&accept-language=es&q='+encodeURIComponent(q),{headers:{Accept:'application/json'}});
  if(!r.ok)throw new Error('geocoder');
  const j=await r.json();
  if(!j[0])return null;
  const a=j[0].address||{};
  return {lat:+j[0].lat,lng:+j[0].lon,label:j[0].display_name,
    city:a.city||a.town||a.village||a.municipality||a.county||a.state||'',country:a.country||''};
}
function locate(){
  return new Promise((res,rej)=>{
    if(!navigator.geolocation||window.isSecureContext===false)return rej(new Error('Este navegador no permite usar tu ubicación aquí. Escribe tu ciudad y pulsa Buscar.'));
    navigator.geolocation.getCurrentPosition(p=>res({lat:p.coords.latitude,lng:p.coords.longitude,label:'tu ubicación'}),
      e=>rej(new Error(e.code===1?'No diste permiso de ubicación. Actívalo en tu navegador o escribe tu ciudad y pulsa Buscar.':e.code===3?'Tardó demasiado en encontrarte. Inténtalo otra vez o escribe tu ciudad.':'No se pudo obtener tu ubicación. Escribe tu ciudad y pulsa Buscar.')),
      {timeout:15000,maximumAge:60000,enableHighAccuracy:false});
  });
}
const gSearch=u=>'https://www.google.com/maps/search/'+encodeURIComponent('reparación de calzado')+'/@'+u.lat.toFixed(5)+','+u.lng.toFixed(5)+',13z';
const gDir=s=>'https://www.google.com/maps/dir/?api=1&destination='+s.lat+','+s.lng;
const gEmbed=u=>'https://maps.google.com/maps?q='+encodeURIComponent('reparación de calzado')+'&ll='+u.lat.toFixed(5)+','+u.lng.toFixed(5)+'&z=13&hl=es&output=embed';
const status=(m,err)=>{const s=$('#fstatus');s.textContent=m||'';s.classList.toggle('err',!!err)};

/* ---------- datos ---------- */
async function load(){
  let extra=[];
  try{extra=await DZ.list('shops')}catch(e){}
  const pub=(window.DZ_SHOPS||[]);
  const pubIds=new Set(pub.map(s=>s.id));
  const mine=extra.filter(s=>S.mine.has(s.id)&&!pubIds.has(s.id)).map(s=>Object.assign({},s,{pending:true}));
  const shared=DZ.mode==='shared'?extra:[];
  const real=[...pub,...(DZ.mode==='shared'?shared:mine)];
  const showSeeds=real.length<3;
  S.shops=[...(showSeeds?DZ.seedShops:[]),...real];
  S.realCount=real.length;
  render(true);
}

/* ---------- mapa ---------- */
function initMap(){
  if(S.map||!window.L)return;
  S.map=L.map('map',{scrollWheelZoom:false,worldCopyJump:true}).setView([25,-20],2);
  const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(S.map);
  S.layer=L.layerGroup().addTo(S.map);
  let ok=0,bad=0;
  tiles.on('tileload',()=>{ok++});
  tiles.on('tileerror',()=>{bad++;if(bad>=4&&!ok&&!$('#map .mapmsg')){
    const m=el('div','mapmsg');m.append(document.createTextNode('El mapa no se pudo cargar en este momento. Usa la lista o '));
    const b=el('button','linkbtn','abre Google Maps');b.type='button';b.addEventListener('click',()=>showTab(true));m.append(b,document.createTextNode('.'));
    $('#map').append(m);}});
  render(true);
}
const pinIcon=cls=>L.divIcon({className:'pin '+(cls||''),html:'<span></span>',iconSize:[28,28],iconAnchor:[14,28],popupAnchor:[0,-26]});
function drawMap(list,fit){
  if(!S.map)return;
  S.layer.clearLayers();S.markers.clear();
  list.forEach(x=>{
    const m=L.marker([x.s.lat,x.s.lng],{icon:pinIcon(x.s.seed?'seed':''),title:x.s.name,keyboard:true});
    const pop=el('div','pop');pop.append(el('b',null,x.s.name),el('br'),document.createTextNode(x.s.city+(x.s.country?', '+x.s.country:'')));
    if(x.d!=null)pop.append(el('br'),document.createTextNode(fmtKm(x.d)));
    m.bindPopup(pop);
    m.on('click',()=>{const c=document.getElementById('shop-'+x.s.id);if(c){c.scrollIntoView({behavior:'smooth',block:'nearest'});c.classList.add('flash');setTimeout(()=>c.classList.remove('flash'),1500)}});
    m.addTo(S.layer);S.markers.set(x.s.id,m);
  });
  if(S.userMarker){S.userMarker.remove();S.userMarker=null}
  if(S.user)S.userMarker=L.marker([S.user.lat,S.user.lng],{icon:pinIcon('me'),title:'Tu ubicación',interactive:false}).addTo(S.map);
  if(fit){
    if(S.user){
      /* acercar a tu zona: tú + las zapaterías a menos de 150 km (si no hay, solo tú) */
      const near=list.filter(x=>x.d!=null&&x.d<=150).slice(0,4).map(x=>[x.s.lat,x.s.lng]);
      if(!near.length)S.map.setView([S.user.lat,S.user.lng],11);
      else S.map.fitBounds(near.concat([[S.user.lat,S.user.lng]]),{padding:[40,40],maxZoom:13});
    }else{
      const pts=list.map(x=>[x.s.lat,x.s.lng]);
      if(pts.length===1)S.map.setView(pts[0],12);else if(pts.length)S.map.fitBounds(pts,{padding:[40,40],maxZoom:13});
    }
  }
  setTimeout(()=>S.map&&S.map.invalidateSize(),50);
}

/* ---------- lista ---------- */
function sorted(){
  const l=S.shops.map(s=>({s,d:S.user?km(S.user,s):null}));
  l.sort(S.user?(a,b)=>a.d-b.d:(a,b)=>a.s.name.localeCompare(b.s.name,'es'));
  return l;
}
function render(fit){
  const all=sorted();
  const n=S.realCount||0;
  $('#shopCount').textContent=n?n+(n===1?' zapatería inscrita':' zapaterías inscritas'):'Aún no hay zapaterías inscritas. Las de abajo son ejemplos.';
  const box=$('#shops');box.textContent='';
  if(S.user){
    const real=all.find(x=>!x.s.seed),nr=el('p','nearest');
    const g=el('a',null,'Ver zapaterías cercanas en Google Maps ↗');g.href=gSearch(S.user);g.target='_blank';g.rel='noopener noreferrer';
    if(real){nr.append(document.createTextNode('La más cercana inscrita: '),el('b',null,real.s.name),document.createTextNode(' · a '+fmtKm(real.d)+'. '));if(real.d>40)nr.append(g)}
    else nr.append(document.createTextNode('Aún no hay zapaterías inscritas cerca de ti. '),g);
    box.append(nr);
  }
  all.slice(0,S.limit).forEach(x=>box.append(card(x)));
  const more=$('#shopsMore');more.hidden=all.length<=S.limit;more.textContent='Ver todas ('+all.length+')';
  drawMap(all,fit);
}
function card({s,d}){
  const c=el('article','shop');c.id='shop-'+s.id;
  const h=el('div','shop-head');
  const t=el('div');t.append(el('h3',null,s.name));
  t.append(el('p','place',[s.address,s.city].filter(Boolean).join(', ')));
  h.append(t);
  if(d!=null)h.append(el('span','dist',fmtKm(d)));
  c.append(h);
  const tags=el('div','srv');
  if(s.seed)tags.append(el('span','ej','ejemplo'));
  if(s.pending)tags.append(el('span','ej','en revisión · solo tú la ves'));
  (s.services||[]).forEach(x=>tags.append(el('span',null,x)));
  if(tags.children.length)c.append(tags);
  const a=el('div','shop-act');
  const link=(txt,href)=>{const x=el('a',null,txt);x.href=href;if(/^https?:/.test(href)){x.target='_blank';x.rel='noopener noreferrer'}return x};
  if(s.phone)a.append(link('Llamar','tel:'+DZ.digits(s.phone)));
  if(s.whatsapp)a.append(link('WhatsApp','https://wa.me/'+DZ.digits(s.whatsapp).replace(/^\+/,'')));
  const web=DZ.safeUrl(s.web);if(web)a.append(link('Web',web));
  a.append(link('Cómo llegar',gDir(s)));
  const mv=el('button','linkbtn','Ver en mapa');mv.type='button';
  mv.addEventListener('click',()=>{if(S.map){S.map.setView([s.lat,s.lng],15);const m=S.markers.get(s.id);m&&m.openPopup();$('#map').scrollIntoView({behavior:'smooth',block:'center'})}});
  a.append(mv);
  if(S.mine.has(s.id)&&DZ.canDelete){
    const del=el('button','linkbtn danger','Quitar');del.type='button';
    del.addEventListener('click',async()=>{
      if(del.dataset.sure!=='1'){del.dataset.sure='1';del.textContent='¿Seguro?';setTimeout(()=>{del.dataset.sure='';del.textContent='Quitar'},3000);return}
      await DZ.remove('shops',s.id);S.mine.delete(s.id);DZ.setLS(MINE,[...S.mine]);load();
    });
    a.append(del);
  }
  c.append(a);
  return c;
}

/* ---------- buscar ---------- */
async function search(){
  const q=$('#fq').value.trim();
  if(!q){status('Escribe tu ciudad o dirección.',true);$('#fq').focus();return}
  status('Buscando…');
  try{
    const r=await geocode(q);
    if(!r){status('No encontramos ese lugar. Prueba con ciudad y país (ej.: Valencia, España).',true);return}
    S.user=r;S.limit=5;status('Zapaterías más cercanas a '+(r.city||q)+':');render(true);afterLocate();
  }catch(e){status('No se pudo buscar ahora (¿sin conexión?). Inténtalo de nuevo.',true)}
}
async function near(){
  status('Pidiendo tu ubicación…');
  try{S.user=await locate();S.limit=5;status('Zapaterías más cercanas a ti:');render(true);afterLocate()}catch(e){status(e.message,true)}
}
$('#fgo').addEventListener('click',search);
$('#fq').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();search()}});
$('#fnear').addEventListener('click',near);
$('#shopsMore').addEventListener('click',()=>{S.limit=999;render(false)});

/* ---------- inscribir ---------- */
const dlg=$('#shopDlg'), form=$('#shopForm');
const sg=$('#sServices');
SERVICES.forEach(v=>{const l=el('label','chk');const i=el('input');i.type='checkbox';i.value=v;l.append(i,el('span',null,v));sg.append(l)});
const msg=(m,err)=>{const e=$('#sMsg');e.textContent=m||'';e.classList.toggle('err',!!err)};
function openForm(){form.reset();msg('');(dlg.showModal?dlg.showModal():dlg.setAttribute('open',''));$('#sName').focus()}
$('#addShop').addEventListener('click',openForm);
$('#sClose').addEventListener('click',()=>dlg.close());
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});

form.addEventListener('submit',async e=>{
  e.preventDefault();
  if($('#sHp').value)return; /* trampa para bots */
  const v=id=>$(id).value.trim();
  if(!v('#sName')){msg('Escribe el nombre de tu taller.',true);$('#sName').focus();return}
  if(v('#sAddr').length<8){msg('Escribe la dirección completa (calle, ciudad y país).',true);$('#sAddr').focus();return}
  const phone=DZ.digits(v('#sPhone')), web=DZ.safeUrl(v('#sWeb')), email=v('#sEmail');
  if(v('#sWeb')&&!web){msg('La web o el Instagram no parece válido (ej.: @mitaller).',true);return}
  if(phone&&phone.replace(/\D/g,'').length<7){msg('El teléfono parece incompleto.',true);return}
  if(!phone&&!web){msg('Añade un teléfono o una web para que te contacten.',true);$('#sPhone').focus();return}
  if(email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){msg('Ese correo no parece válido.',true);return}
  if(!$('#sOk').checked){msg('Marca la casilla para poder publicar tus datos.',true);return}
  const btn=$('#sSubmit');btn.disabled=true;btn.textContent='Buscando tu dirección…';
  try{
    const g=await geocode(v('#sAddr'));
    if(!g){msg('No encontramos esa dirección. Añade ciudad y país, por ejemplo: «Calle Mayor 5, Getafe, España».',true);return}
    const row={name:v('#sName'),address:v('#sAddr'),city:g.city,country:g.country,lat:+g.lat.toFixed(5),lng:+g.lng.toFixed(5),
      phone,whatsapp:$('#sIsWa').checked?phone:'',web,services:$$('input:checked',sg).map(i=>i.value)};
    btn.textContent='Enviando…';
    const json=JSON.stringify(Object.assign({id:'u'+Date.now().toString(36)},row));
    await DZ.sendMail({
      subject:'🆕 Nueva zapatería: '+row.name+(row.city?' ('+row.city+')':''),
      fields:{Taller:row.name,Direccion:row.address,Ciudad:row.city,Pais:row.country,Telefono:phone||'—',WhatsApp:row.whatsapp?'Sí':'No',Web:web||'—',
        Servicios:row.services.join(', ')||'—',Correo_privado:email||'—',Mapa:'https://www.openstreetmap.org/?mlat='+row.lat+'&mlon='+row.lng+'#map=17/'+row.lat+'/'+row.lng,
        Ficha_para_publicar:json+','},
      replyTo:email||'',
      autoresponse:'¡Gracias por inscribir tu zapatería en DEPURAZAPA! Hemos recibido tu ficha ('+row.name+') y la revisaremos en breve. Cuando esté publicada aparecerá en el mapa de zapaterías. Si necesitas cambiar algo, responde a este correo. — Equipo DEPURAZAPA'
    });
    const r=await DZ.insert('shops',row);
    if(r.row){S.mine.add(r.row.id);DZ.setLS(MINE,[...S.mine])}
    dlg.close();
    DZ.toast('¡Recibido! Revisaremos tu zapatería y la publicaremos en breve.');
    await load();
  }catch(err){
    msg(err.message==='geocoder'?'No se pudo buscar la dirección ahora. Inténtalo de nuevo.':(err.message||'No se pudo enviar. Inténtalo de nuevo.'),true);
  }finally{btn.disabled=false;btn.textContent='Inscribir mi zapatería'}
});

/* ---------- pestañas: inscritos / Google Maps ---------- */
function updateG(){
  const fr=$('#gframe'),n=$('#gnote');n.textContent='';
  if(!S.user){fr.removeAttribute('src');fr.hidden=true;n.textContent='Escribe tu ciudad o pulsa «Usar mi ubicación» y verás aquí las zapaterías cercanas según Google Maps.';return}
  fr.hidden=false;const u=gEmbed(S.user);if(fr.getAttribute('src')!==u)fr.src=u;
  const a=el('a',null,'Abrir en Google Maps ↗');a.href=gSearch(S.user);a.target='_blank';a.rel='noopener noreferrer';
  n.append(document.createTextNode('Negocios de reparación de calzado cerca de ti, según Google. '),a);
}
function showTab(g){
  $('#tabMine').classList.toggle('on',!g);$('#tabG').classList.toggle('on',g);
  $('#tabMine').setAttribute('aria-pressed',!g);$('#tabG').setAttribute('aria-pressed',g);
  $('#map').hidden=g;$('#gwrap').hidden=!g;
  if(g)updateG();else if(S.map)setTimeout(()=>S.map.invalidateSize(),50);
}
$('#tabMine').addEventListener('click',()=>showTab(false));
$('#tabG').addEventListener('click',()=>showTab(true));
function afterLocate(){
  if(!$('#gwrap').hidden)updateG();
  if(window.innerWidth<=900)$('.dir').scrollIntoView({behavior:'smooth',block:'start'});
}

const sec=$('#zapaterias');
if('IntersectionObserver' in window){
  const io=new IntersectionObserver(es=>{if(es[0].isIntersecting){initMap();io.disconnect()}},{rootMargin:'400px'});io.observe(sec);
}else initMap();
load();
})();
