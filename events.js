/* Eventos del mundo del calzado y la reparación (lista simple).
 * Para añadir uno: copia una línea de BASE. Datos revisados el 26/11/2026.
 * tbc:true = fechas por confirmar (se muestran como "por confirmar"). */
(function(){
'use strict';
const $=id=>document.getElementById(id), el=DZ.el;
const REVIEWED='26/11/2026';
const BASE=[
 {name:'MICAM Milano',what:'Feria del calzado',start:'2027-02-21',end:'2027-02-23',place:'Milán, Italia',url:'https://www.themicam.com/'},
 {name:'Lineapelle',what:'Feria de cuero y componentes',start:'2027-02-23',end:'2027-02-25',place:'Milán, Italia',url:'https://www.lineapelle-fair.it/'},
 {name:'Futurmoda',what:'Componentes y maquinaria para calzado',tbc:true,approx:'Marzo 2027',sort:'2027-03-10',place:'Elche, España',url:'https://www.futurmoda.es/'},
 {name:'SSIA Annual Convention',what:'Convención de reparadores de calzado de EE. UU.',tbc:true,approx:'2027 · por anunciar',sort:'2027-07-01',place:'Estados Unidos',url:'https://www.ssia.info/convention/'},
 {name:'Simac Tanning Tech',what:'Maquinaria para calzado y marroquinería',tbc:true,approx:'Septiembre 2027',sort:'2027-09-15',place:'Milán, Italia',url:'https://www.simactanningtech.it/'},
 {name:'International Repair Day',what:'Jornada mundial de la reparación (tercer sábado de octubre)',start:'2027-10-16',end:'2027-10-16',place:'En todo el mundo',url:'https://repairday.org/'},
 {name:'Stitchdown Expo',what:'Calzado artesanal y su cuidado',tbc:true,approx:'Otoño 2027 · por anunciar',sort:'2027-11-05',place:'Chicago, EE. UU.',url:'https://www.stitchdown.com/expo/'},
 /* pasados */
 {name:'Stitchdown Expo 2026',what:'Calzado artesanal y su cuidado',start:'2026-11-06',end:'2026-11-07',place:'Chicago, EE. UU.',url:'https://www.stitchdown.com/expo/'},
 {name:'International Repair Day 2026',what:'Jornada mundial de la reparación',start:'2026-10-17',end:'2026-10-17',place:'En todo el mundo',url:'https://repairday.org/'},
 {name:'Simac Tanning Tech 2026',what:'Maquinaria para calzado y marroquinería',start:'2026-09-15',end:'2026-09-17',place:'Milán, Italia',url:'https://www.simactanningtech.it/'}
];
const M=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const p=s=>{const [y,m,d]=s.split('-').map(Number);return{y,m,d}};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const key=e=>e.tbc?e.sort:e.start;
const past=e=>!e.tbc&&(e.end||e.start)<today();
function when(e){
  if(e.tbc)return e.approx;
  const a=p(e.start),b=p(e.end||e.start);
  if(e.end===e.start||!e.end)return a.d+' '+M[a.m-1]+' '+a.y;
  return a.m===b.m?a.d+'–'+b.d+' '+M[a.m-1]+' '+a.y:a.d+' '+M[a.m-1]+' – '+b.d+' '+M[b.m-1]+' '+b.y;
}
function row(e){
  const r=el('article','ev'+(e.tbc?' tbc':''));
  r.append(el('p','ev-when',when(e)));
  const b=el('div','ev-body');
  b.append(el('h3',null,e.name),el('p','ev-meta',e.what+' · '+e.place));
  r.append(b);
  const u=DZ.safeUrl(e.url);
  if(u){const a=el('a','ev-link','Web ↗');a.href=u;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label','Web oficial de '+e.name);r.append(a)}
  return r;
}
const up=BASE.filter(e=>!past(e)).sort((a,b)=>key(a).localeCompare(key(b)));
const old=BASE.filter(past).sort((a,b)=>key(b).localeCompare(key(a)));
up.forEach(e=>$('events').append(row(e)));
old.forEach(e=>$('eventsPast').append(row(e)));
if(!old.length)document.querySelector('.past').hidden=true;
$('evReviewed').textContent=REVIEWED;
$('suggestEv').addEventListener('click',()=>window.DZ.openContact&&DZ.openContact('Sugerir un evento'));
})();
