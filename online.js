/* Distrito GGL 3.5: protocolo de sincronización, independiente del DOM. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DistritoOnline=api;})(globalThis,function(){
'use strict';
const VERSION=35,CHUNK=2800,MAX_PARTS=128,MAX_TEXT=CHUNK*MAX_PARTS;
let serial=0;
function pack(message){
 const data=JSON.stringify(message);if(data.length<=CHUNK)return [data];if(data.length>MAX_TEXT)throw Error('Mensaje demasiado grande.');
 const id=Date.now().toString(36)+'-'+(++serial).toString(36),n=Math.ceil(data.length/CHUNK);
 return Array.from({length:n},(_,i)=>JSON.stringify({__dgPart:1,id,i,n,text:data.slice(i*CHUNK,(i+1)*CHUNK)}));
}
function object(raw){try{const d=typeof raw==='string'?JSON.parse(raw):raw;return d&&typeof d==='object'&&!Array.isArray(d)?d:null;}catch{return null;}}
class Receiver{
 constructor(now=()=>Date.now()){this.now=now;this.parts=new Map();}
 push(raw){
  const d=object(raw);if(!d)return null;if(d.__dgPart!==1)return d;
  const {id,i,n,text}=d;if(typeof id!=='string'||id.length>64||!Number.isInteger(i)||!Number.isInteger(n)||n<2||n>MAX_PARTS||i<0||i>=n||typeof text!=='string'||text.length>CHUNK)return null;
  const now=this.now();for(let [k,v] of this.parts)if(now-v.at>30000)this.parts.delete(k);
  if(!this.parts.has(id)){if(this.parts.size>=12)this.parts.delete(this.parts.keys().next().value);this.parts.set(id,{n,at:now,received:0,text:Array(n)});}
  const p=this.parts.get(id);if(p.n!==n){this.parts.delete(id);return null;}
  if(p.text[i]===undefined){p.text[i]=text;p.received++;}
  if(p.received===n){this.parts.delete(id);return object(p.text.join(''));}
  return null;
 }
}
function snapshot(s,recover=false){
 if(!s?.lastRoll?.physics)return s;
 if(!recover&&s.lastRoll.seq===s.seq)return s;
 const {physics,...lastRoll}=s.lastRoll;return {...s,lastRoll};
}
function validSnapshot(s){return !!s&&s.v===1&&typeof s.id==='string'&&Number.isSafeInteger(s.seq)&&s.seq>=0&&Array.isArray(s.players)&&s.players.length>=2&&s.players.length<=4&&Array.isArray(s.assets)&&s.assets.length===32&&Number.isInteger(s.current)&&s.current>=0&&s.current<s.players.length&&['roll','buy','auction','manage','debt','trade','over'].includes(s.phase);}
function compare(current,next){if(!validSnapshot(next))return 'invalid';if(!current)return 'new';if(next.id!==current.id)return 'invalid';return next.seq<current.seq?'old':next.seq===current.seq?'same':'new';}
function canReplay(old,next,recover=false){if(recover||!old||old.id!==next.id)return false;if(next.seq===old.seq+1)return true;return next.seq===old.seq+2&&old.phase==='manage'&&old.extra&&next.lastRoll?.seq===next.seq;}
function validToken(token){return typeof token==='string'&&/^[a-f0-9]{32}$/.test(token);}
function makeToken(crypto){return [...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');}
function requestId(crypto){return makeToken(crypto);}
class Authority{
 constructor(){this.receipts=new Map();}
 clear(){this.receipts.clear();}
 execute(member,request,getState,apply){
  const s=getState(),id=request?.requestId;
  const fail=message=>({type:'ack',requestId:typeof id==='string'?id:'',ok:false,seq:getState()?.seq??-1,message});
  if(!member||!validToken(member.token)||!validToken(id)||!s)return fail('Solicitud no válida.'); 
  const key=member.token+':'+id;if(this.receipts.has(key))return this.receipts.get(key);
  let result;
  if(request.gameId!==s.id||request.baseSeq!==s.seq)result=fail('La partida avanzó. Actualizamos tu turno.');
  else if(!request.action||typeof request.action.type!=='string')result=fail('Jugada inválida.');
  else if(s.players[member.id]?.bot||s.players[member.id]?.out)result=fail('Este jugador no puede actuar.');
  else{
   try{apply(request.action,member.id);result={type:'ack',requestId:id,ok:true,seq:getState().seq};}
   catch(e){result=fail(e?.message||'No se pudo aplicar la jugada.');}
  }
  this.receipts.set(key,result);if(this.receipts.size>256)this.receipts.delete(this.receipts.keys().next().value);return result;
 }
}
function pendingResolved(p,s){return !!p&&!!s&&s.id===p.gameId&&s.seq>p.baseSeq;}
return {VERSION,CHUNK,pack,Receiver,snapshot,validSnapshot,compare,canReplay,validToken,makeToken,requestId,Authority,pendingResolved};
});
