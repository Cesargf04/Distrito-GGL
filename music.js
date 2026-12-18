/* Distrito GGL: banda sonora adaptable; las pistas locales no se incluyen. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DistritoMusic=api;})(globalThis,function(){
'use strict';
const TRACKS=Object.freeze({
 menu:{name:'Menú principal',file:'inicio.mp3',original:'Main Menu.mp3'},
 city:{name:'Ciudad en juego',file:'ciudad.mp3',original:'Freeway Version 1.mp3'},
 roll:{name:'Lanzamiento de dados',file:'dados.mp3',original:'Roll The Dice.mp3'},
 intense:{name:'Subastas y tensión',file:'tension.mp3',original:'Beach Version 2 (Intense).mp3'},
 defeat:{name:'Derrota y fin de partida',file:'derrota.mp3',original:'Game Over.mp3'}
});
const norm=name=>String(name||'').trim().toLowerCase();
function identify(name){let n=norm(name);return Object.keys(TRACKS).find(k=>n===norm(TRACKS[k].file)||n===norm(TRACKS[k].original))||null;}
function chooseTrack(s,ctx={}){
 if(!s)return 'menu';
 if(s.phase==='over')return ctx.viewerId!=null&&s.winner===ctx.viewerId?'menu':'defeat';
 if(ctx.defeat)return 'defeat';
 if(ctx.rolling)return 'roll';
 if(s.phase==='auction'||s.phase==='debt'||ctx.auctionResult||s.players?.[s.current]?.detained)return 'intense';
 if(s.phase==='roll'||(s.phase==='manage'&&s.extra))return 'roll';
 return 'city';
}
class MusicDirector {
 constructor(o={}){
  this.host=o.host||globalThis;this.createAudio=o.createAudio||(()=>new this.host.Audio());this.now=o.now||(()=>Date.now());this.after=o.after||((fn,ms)=>setTimeout(fn,ms));this.cancel=o.cancel||clearTimeout;
  this.onStatus=o.onStatus||(()=>{});this.enabled=o.enabled!==false;this.volume=Number.isFinite(o.volume)?Math.max(0,Math.min(1,o.volume)):.30;this.ducked=false;this.desired='menu';this.playing=null;this.pendingKey=null;this.status=this.enabled?'ready':'off';this.handles=new Map();this.sources=new Map();this.urls=new Map();this.fade=null;this.timer=null;this.ticket=0;this.unlocked=false;this.prev=null;this.context={};this.defeatUntil=0;this.defeatTimer=null;this.missing=new Set();this.audioContext=null;
 }
 notify(status){this.status=status;this.onStatus(this.snapshot());}
 snapshot(){return {enabled:this.enabled,volume:this.volume,status:this.status,desired:this.desired,playing:this.playing,imported:[...this.sources.keys()],missing:[...this.missing]};}
 getGain(h){return h.volume||0;}
 setGain(h,v){v=Math.max(0,Math.min(1,v));h.volume=v;try{if(h.gain){h.audio.volume=1;h.gain.gain.value=v;}else h.audio.volume=v;}catch{}}
 targetVolume(){return this.enabled?this.volume*(this.ducked?.28:1):0;}
 gainNode(h){
  // Web Audio permite regular la música incluso cuando el navegador móvil limita audio.volume.
  if(h.gain||!this.audioContext)return;
  try{const vol=this.getGain(h),source=this.audioContext.createMediaElementSource(h.audio),gain=this.audioContext.createGain();source.connect(gain);gain.connect(this.audioContext.destination);h.gain=gain;this.setGain(h,vol);}catch{}
 }
 unlock(){
  this.unlocked=true;
  try{const C=this.host.AudioContext||this.host.webkitAudioContext;if(C){this.audioContext ||= new C();this.audioContext.resume()?.catch?.(()=>{});for(let h of this.handles.values())this.gainNode(h);}}catch{}
  if(this.enabled&&(this.status==='blocked'||this.status==='ready'||this.status==='loading'&&!this.playing))this.playDesired();
 }
 getHandle(key){
  if(this.handles.has(key))return this.handles.get(key);
  const audio=this.createAudio(),h={key,audio,gain:null,active:false,started:false};audio.preload='metadata';audio.loop=key!=='defeat';audio.src=this.sources.get(key)||'assets/music/'+TRACKS[key].file;
  this.setGain(h,0);this.gainNode(h);this.handles.set(key,h);
  audio.addEventListener?.('error',()=>{if(this.handles.get(key)!==h)return;this.missing.add(key);if(this.desired===key&&this.enabled){this.ticket++;this.pendingKey=null;this.stopHandle(h);this.playing=null;this.fadeTo(null,220);this.notify('missing');}});
  audio.addEventListener?.('ended',()=>{if(this.handles.get(key)!==h||this.desired!==key)return;if(key==='defeat'){h.active=false;this.playing=null;this.notify('ended');}});
  return h;
 }
 stopHandle(h){try{h.audio.pause();}catch{}h.active=false;this.setGain(h,0);}
 fadeTo(key,ms=650){
  if(this.timer!==null){this.cancel(this.timer);this.timer=null;}
  const start=this.now(),from=new Map([...this.handles.values()].map(h=>[h,this.getGain(h)]));this.fade={key,start,ms,from};
  const tick=()=>{if(!this.fade)return;const t=Math.min(1,Math.max(0,(this.now()-start)/Math.max(1,ms))),ease=t*t*(3-2*t);
   for(let h of this.handles.values()){const end=h.key===key?this.targetVolume():0;const first=from.get(h)||0;this.setGain(h,first+(end-first)*ease);}
   if(t>=1){for(let h of this.handles.values())if(h.key!==key&&h.key!==this.pendingKey)this.stopHandle(h);this.fade=null;this.timer=null;}else this.timer=this.after(tick,35);
  };tick();
 }
 async playDesired(){
  if(!this.enabled)return;
  const key=this.desired;if(!TRACKS[key])return;
  if(this.missing.has(key)){this.ticket++;this.pendingKey=null;this.fadeTo(null,220);this.playing=null;this.notify('missing');return;}
  const version=++this.ticket;this.pendingKey=key;this.notify('loading');
  try{
   const h=this.getHandle(key);if(h.audio.ended)h.audio.currentTime=0;
   h.active=true;
   let p=h.audio.play();if(p&&typeof p.then==='function')await p;
   // Si una transición más reciente ganó, no se permite empezar una pista obsoleta.
   if(version!==this.ticket||this.desired!==key||!this.enabled){if(this.desired!==key||!this.enabled)this.stopHandle(h);return;}
   this.pendingKey=null;h.started=true;this.missing.delete(key);this.playing=key;this.fadeTo(key,650);this.notify('playing');
  }catch(e){
   if(version!==this.ticket)return;this.pendingKey=null;
   let h=this.handles.get(key);if(h)this.stopHandle(h);
   this.playing=null;this.fadeTo(null,220);
   if(e?.name==='NotAllowedError'){this.notify('blocked');}else{this.missing.add(key);this.notify('missing');}
  }
 }
 setTrack(key){if(!TRACKS[key])key='menu';if(key===this.desired&&['playing','loading','ended','missing','blocked'].includes(this.status))return;const change=key!==this.desired;this.desired=key;if(change&&key==='defeat'){let h=this.handles.get(key);if(h)try{h.audio.currentTime=0;}catch{}}
  if(!this.enabled){this.notify('off');return;}this.notify('loading');this.playDesired();}
 setEnabled(on){
  on=!!on;if(this.enabled===on)return;this.enabled=on;
  if(!on){this.ticket++;this.pendingKey=null;this.playing=null;this.fadeTo(null,200);this.notify('off');}
  else{this.notify('ready');this.playDesired();}
 }
 setVolume(v){if(!Number.isFinite(v))return;this.volume=Math.max(0,Math.min(1,v));this.fadeTo(this.enabled?this.playing:null,180);this.onStatus(this.snapshot());}
 duck(on){if(this.ducked===!!on)return;this.ducked=!!on;this.fadeTo(this.enabled?this.playing:null,220);}
 sync(s,ctx={}){
  if(!s||this.prev?.id!==s.id){this.defeatUntil=0;if(this.defeatTimer!==null){this.cancel(this.defeatTimer);this.defeatTimer=null;}}
  else if(this.prev.seq!==s.seq&&s.phase!=='over'){
   const out=s.players?.find(p=>p.out&&!this.prev.out.includes(p.id)&&(ctx.viewerId==null||ctx.viewerId===p.id));
   if(out){this.defeatUntil=this.now()+12000;if(this.defeatTimer!==null)this.cancel(this.defeatTimer);this.defeatTimer=this.after(()=>{this.defeatTimer=null;this.defeatUntil=0;this.setTrack(chooseTrack(this.latest,{...this.context,defeat:false}));},12000);}
  }
  this.latest=s;this.context=ctx;this.prev=s?{id:s.id,seq:s.seq,out:s.players.filter(p=>p.out).map(p=>p.id)}:null;
  this.setTrack(chooseTrack(s,{...ctx,defeat:this.defeatUntil>this.now()}));
 }
 importFiles(files){
  const accepted=[],ignored=[];
  for(const f of files||[]){const key=identify(f.name);if(!key){ignored.push(f.name);continue;}const url=this.host.URL.createObjectURL(f),old=this.handles.get(key);
   if(old){this.stopHandle(old);try{old.audio.removeAttribute('src');old.audio.load();}catch{}this.handles.delete(key);}
   if(this.urls.has(key))this.host.URL.revokeObjectURL(this.urls.get(key));this.urls.set(key,url);this.sources.set(key,url);this.missing.delete(key);if(!accepted.includes(key))accepted.push(key);
  }
  if(accepted.includes(this.desired)&&this.enabled){this.ticket++;this.playing=null;this.notify('ready');this.playDesired();}else this.onStatus(this.snapshot());
  return {accepted,ignored};
 }
 retry(){if(!this.enabled)return;this.missing.delete(this.desired);const h=this.handles.get(this.desired);if(h&&!this.sources.has(this.desired)){this.stopHandle(h);try{h.audio.load();}catch{}}this.notify('ready');this.playDesired();}
 destroy(){this.ticket++;if(this.timer!==null)this.cancel(this.timer);if(this.defeatTimer!==null)this.cancel(this.defeatTimer);for(const h of this.handles.values())this.stopHandle(h);for(const url of this.urls.values())this.host.URL.revokeObjectURL(url);try{this.audioContext?.close()?.catch?.(()=>{});}catch{}this.handles.clear();this.urls.clear();}
}
return {TRACKS,identify,chooseTrack,MusicDirector};
});
