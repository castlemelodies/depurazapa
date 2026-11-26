/* Contacto y soporte: los mensajes llegan al correo de la web */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const form=$('contactForm'), thanks=$('cThanks');
const line=(m,err)=>{const e=$('cMsgLine');e.textContent=m||'';e.classList.toggle('err',!!err)};

function openContact(reason){
  if(reason)$('cType').value=reason;
  form.hidden=false;thanks.hidden=true;
  $('contacto').scrollIntoView({behavior:'smooth',block:'start'});
  setTimeout(()=>{const t=$('cEmail').value?$('cMsg'):$('cEmail');t.focus({preventScroll:true})},500);
}
DZ.openContact=openContact;
document.querySelectorAll('.reasons button').forEach(b=>b.addEventListener('click',()=>{
  $('cType').value=b.dataset.r;document.querySelectorAll('.reasons button').forEach(x=>x.classList.toggle('on',x===b));$('cMsg').focus();
}));

form.addEventListener('submit',async e=>{
  e.preventDefault();
  if($('cHp').value)return;
  const email=$('cEmail').value.trim(), text=$('cMsg').value.trim(), name=$('cName').value.trim(), type=$('cType').value;
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){line('Escribe un correo válido para poder responderte.',true);$('cEmail').focus();return}
  if(text.length<5){line('Escribe tu mensaje.',true);$('cMsg').focus();return}
  const btn=$('cSend');btn.disabled=true;btn.textContent='Enviando…';line('');
  try{
    await DZ.sendMail({
      subject:'📩 ['+type+'] '+(name||email),
      fields:{Motivo:type,Nombre:name||'—',Correo:email,Mensaje:text},
      replyTo:email,
      autoresponse:'Hola'+(name?' '+name:'')+': hemos recibido tu mensaje en DEPURAZAPA ('+type+'). Te responderemos lo antes posible a este correo. Gracias por escribirnos. — Equipo DEPURAZAPA'
    });
    form.hidden=true;thanks.hidden=false;form.reset();
  }catch(err){line(err.message||'No se pudo enviar.',true)}
  finally{btn.disabled=false;btn.textContent='Enviar mensaje'}
});
$('cAgain').addEventListener('click',()=>{thanks.hidden=true;form.hidden=false;$('cMsg').focus()});

/* enlace de correo directo, armado al vuelo para que no lo recojan los robots */
const a=$('mailAlt'), addr=DZ.mailAddress();
if(addr){a.href='mailto:'+addr+'?subject='+encodeURIComponent('Contacto DEPURAZAPA')}else a.hidden=true;
})();
