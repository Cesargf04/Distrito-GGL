/* Narrador original de Distrito GGL. Usa las voces del navegador, sin API ni pago. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DistritoNarrator=api;})(globalThis,function(){
'use strict';
function phrases(s,prev,tiles){
 if(!s||!s.players?.length)return '';
 const p=s.players[s.current],r=s.lastRoll,old=prev?.players||[];
 if(s.phase==='over')return '¡Felicidades, '+(s.players[s.winner]?.name||'ganador')+'! Has conquistado Distrito GGL.';
 const jailed=s.players.find(x=>x.detained&&!old[x.id]?.detained);
 if(jailed&&prev)return '¡Qué mal, '+jailed.name+'! Vas a la cárcel. Tendrás que pagar, usar un pase o sacar dobles.';
 if(s.players.some(x=>x.out&&!old[x.id]?.out)&&prev){let x=s.players.find(x=>x.out&&!old[x.id]?.out);return 'Lo sentimos, '+x.name+'. Has caído en quiebra.';}
 if(s.current!==prev?.current)return 'Es el turno de '+p.name+'. ¡Buena suerte!';
 let o=s.lastOutcome,actor=s.players[r?.id]||p;
 if(r?.seq===s.seq){
  let [a,b]=r.dice, opening=a===b?'¡Dobles! Sacaste '+a+' y '+b+'. ':'Sacaste '+(a+b)+'. ';
  if(actor.detained)return opening+'Todavía estás en la cárcel.';
  if(s.phase==='buy')return opening+'Llegaste a '+tiles[actor.pos].name+'. ¿Quieres comprar esta propiedad?';
  if(s.lastCard?.seq===r.seq)return opening+s.lastCard.title+'.';
  if(o?.delta<0)return opening+'Debes pagar '+Math.abs(o.delta)+' dólares.';
  if(o?.delta>0)return opening+'¡Excelente! Recibiste '+o.delta+' dólares.';
  return opening+'Llegaste a '+tiles[actor.pos].name+'.'+(s.extra?' Puedes lanzar otra vez.':'');
 }
 if(o?.seq===s.seq&&o.type==='buy')return '¡Excelente, '+p.name+'! Ahora eres dueño de '+tiles[p.pos].name+'.';
 if(s.lastAuction?.seq===s.seq){let a=s.lastAuction;return a.winner===null?'La subasta ha cerrado sin ofertas.':'¡Vendido! '+s.players[a.winner].name+' se lleva '+tiles[a.asset].name+' por '+a.amount+' dólares. ¡Excelente compra!';}
 if(s.phase==='auction'){
  if(prev?.phase!=='auction')return '¡Que comience la subasta de '+tiles[s.auction.asset].name+'! ¿Quién ofrece más?';
  let e=s.auction.history?.at(-1);if(e?.seq===s.seq)return e.type==='bid'?'¡'+e.amount+' dólares de '+s.players[e.player].name+'! ¿Alguien ofrece más?':s.players[e.player].name+' se retira. La subasta continúa.';
 }
 if(s.phase==='debt'&&prev?.phase!=='debt')return 'Cuidado, '+p.name+'. Tienes un pago pendiente.';
 if(s.phase==='trade'&&prev?.phase!=='trade')return 'Tenemos una oferta de intercambio.';
 if(old[p.id]?.detained&&!p.detained)return '¡En libertad! Puedes volver a recorrer la ciudad.';
 return '';
}
function selectVoice(voices){return voices.find(v=>/^es[-_]NI$/i.test(v.lang))||voices.find(v=>/^es[-_]MX$/i.test(v.lang))||voices.find(v=>/^es[-_]419$/i.test(v.lang))||voices.find(v=>/^es[-_](US|CO|AR|CL|PE|CR|GT|SV|HN|PA|DO|VE|EC)/i.test(v.lang))||voices.find(v=>/^es/i.test(v.lang))||null;}
class Narrator{
 constructor(host=globalThis,onSpeaking=()=>{}){this.host=host;this.onSpeaking=onSpeaking;this.speechToken=0;this.voiceTimer=null;this.enabled=true;this.last=null;this.spoken=-1;this.supported=!!(host.speechSynthesis&&host.SpeechSynthesisUtterance);}
 say(text){if(!text||!this.enabled||!this.supported)return;const token=++this.speechToken;this.host.clearTimeout?.(this.voiceTimer);try{let speech=this.host.speechSynthesis;let u=new this.host.SpeechSynthesisUtterance(text),voice=selectVoice(speech.getVoices());u.lang=voice?.lang||'es-MX';if(voice)u.voice=voice;u.rate=.94;u.pitch=1;u.volume=.9;
  const done=()=>{if(token!==this.speechToken)return;this.host.clearTimeout?.(this.voiceTimer);this.voiceTimer=null;this.onSpeaking(false);};
  speech.cancel();this.onSpeaking(true);u.onstart=()=>{if(token===this.speechToken)this.onSpeaking(true);};u.onend=done;u.onerror=done;
  // Si el motor de voz no emite onend, recuperamos el volumen mediante un límite de seguridad.
  this.voiceTimer=this.host.setTimeout?.(done,Math.min(40000,Math.max(5000,text.length*90+2000)));speech.speak(u);
 }catch{if(token===this.speechToken){this.host.clearTimeout?.(this.voiceTimer);this.voiceTimer=null;this.onSpeaking(false);}}}
 stop(){this.speechToken++;this.host.clearTimeout?.(this.voiceTimer);this.voiceTimer=null;try{this.host.speechSynthesis?.cancel();}catch{}this.onSpeaking(false);}
 start(s,resume=false){this.last=s;this.spoken=s.seq;this.say(resume?'Continuamos la partida de Distrito GGL. Turno de '+s.players[s.current].name+'.':'¡Bienvenidos a Distrito GGL, de Grupo González Lara! Construyan su ciudad, negocien y conquisten nuevos distritos. '+s.players[s.current].name+', tienes el primer turno. ¡Que comience la partida!');}
 update(s,tiles){if(!s||this.spoken===s.seq)return;let text=phrases(s,this.last,tiles);this.last=s;this.spoken=s.seq;this.say(text);}
 toggle(){this.enabled=!this.enabled;if(this.enabled)this.say('Narrador activado.');else this.stop();return this.enabled;}
}
return {Narrator,phrases,selectVoice};
});
