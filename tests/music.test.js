'use strict';
const assert=require('node:assert/strict'),M=require('../music'),G=require('../engine'),N=require('../narrator');
let total=0;
class Clock{
 constructor(){this.t=0;this.id=0;this.jobs=new Map();}
 after=(f,ms)=>{let id=++this.id;this.jobs.set(id,{f,at:this.t+ms});return id;};
 cancel=(id)=>this.jobs.delete(id);
 advance(ms){let end=this.t+ms;while(true){let next=[...this.jobs].filter(([,v])=>v.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;this.t=next[1].at;this.jobs.delete(next[0]);next[1].f();}this.t=end;}
}
class AudioFake{
 constructor(){this.volume=1;this.paused=true;this.currentTime=0;this.listeners={};this.playCount=0;this.ended=false;this.errorName=null;}
 addEventListener(k,f){this.listeners[k]=f;}
 play(){this.playCount++;if(this.errorName)return Promise.reject(Object.assign(new Error('play denied'),{name:this.errorName}));this.paused=false;return Promise.resolve();}
 pause(){this.paused=true;}
 removeAttribute(){this.src='';}
 load(){}
}
const flush=()=>new Promise(r=>setImmediate(r));
const make=()=>{let c=new Clock(),audios=[],revoked=[],url=0;const m=new M.MusicDirector({host:{URL:{createObjectURL:()=>('blob:track-'+ ++url),revokeObjectURL:u=>revoked.push(u)}},now:()=>c.t,after:c.after,cancel:c.cancel,createAudio:()=>{let a=new AudioFake();audios.push(a);return a;}});return {m,c,audios,revoked};};
async function test(t,f){await f();console.log('✓ '+t);total++;}
(async()=>{
 await test('Reconoce los cinco nombres originales y los cinco nombres organizados',()=>{for(let [k,t] of Object.entries(M.TRACKS)){assert.equal(M.identify(t.original),k);assert.equal(M.identify(t.file),k);}assert.equal(M.identify('otro.mp3'),null);});
 await test('Selecciona menú, dados, ambiente, subasta, deuda, cárcel y final',()=>{let s=G.create(['César','Ericka']);assert.equal(M.chooseTrack(null),'menu');assert.equal(M.chooseTrack(s),'roll');s.phase='manage';assert.equal(M.chooseTrack(s),'city');assert.equal(M.chooseTrack(s,{rolling:true}),'roll');s.phase='auction';assert.equal(M.chooseTrack(s),'intense');s.phase='debt';assert.equal(M.chooseTrack(s),'intense');s.phase='manage';s.players[0].detained=true;assert.equal(M.chooseTrack(s),'intense');s.players[0].detained=false;assert.equal(M.chooseTrack(s,{auctionResult:true}),'intense');s.phase='over';s.winner=1;assert.equal(M.chooseTrack(s),'defeat');assert.equal(M.chooseTrack(s,{viewerId:0}),'defeat');assert.equal(M.chooseTrack(s,{viewerId:1}),'menu');});
 await test('Transición suave pausa la pista anterior y retoma su posición',async()=>{let {m,c}=make();m.setTrack('menu');await flush();c.advance(700);let a=m.handles.get('menu').audio;assert.equal(m.playing,'menu');assert(a.volume>.29);a.currentTime=22;m.setTrack('city');await flush();let b=m.handles.get('city').audio;c.advance(350);assert(a.volume>0&&b.volume>0);c.advance(400);assert(a.paused);assert(!b.paused);m.setTrack('menu');await flush();c.advance(700);assert.equal(a.currentTime,22);assert(!a.paused&&b.paused);m.destroy();});
 await test('La voz baja y luego restaura el volumen sin reiniciar la canción',async()=>{let {m,c}=make();m.setTrack('city');await flush();c.advance(700);let a=m.handles.get('city').audio;a.currentTime=42;m.duck(true);c.advance(250);assert(a.volume<.10);m.duck(false);c.advance(250);assert(a.volume>.29);assert.equal(a.currentTime,42);m.destroy();});
 await test('Desactivar música la silencia sin afectar el resto del juego',async()=>{let {m,c}=make();m.setTrack('roll');await flush();c.advance(700);let a=m.handles.get('roll').audio;m.setEnabled(false);c.advance(250);assert(a.paused);assert.equal(m.status,'off');m.setEnabled(true);await flush();c.advance(700);assert(!a.paused);m.destroy();});
 await test('La restricción de reproducción automática se recupera con interacción',async()=>{let {m,c}=make();let h=m.getHandle('menu');h.audio.errorName='NotAllowedError';m.setTrack('menu');await flush();assert.equal(m.status,'blocked');h.audio.errorName=null;m.unlock();await flush();c.advance(700);assert.equal(m.status,'playing');m.destroy();});
 await test('Importar pistas locales sin subir archivos y recuperarse de un MP3 ausente',async()=>{let {m,c,revoked}=make();let h=m.getHandle('menu');h.audio.errorName='NotSupportedError';m.setTrack('menu');await flush();assert.equal(m.status,'missing');let result=m.importFiles([{name:'Main Menu.mp3'},{name:'Freeway Version 1.mp3'},{name:'dato.txt'}]);assert.deepEqual(result.accepted,['menu','city']);assert.deepEqual(result.ignored,['dato.txt']);await flush();c.advance(700);assert.equal(m.status,'playing');assert(m.handles.get('menu').audio.src.startsWith('blob:'));m.importFiles([{name:'inicio.mp3'}]);await flush();assert.equal(revoked.length,1);m.destroy();});
 await test('Una quiebra durante una partida activa la derrota temporalmente',async()=>{let {m,c}=make(),s=G.create(['A','B','C']);s.phase='manage';m.sync(s);await flush();let r=structuredClone(s);r.seq++;r.players[0].out=true;r.current=1;m.sync(r);await flush();assert.equal(m.desired,'defeat');assert.equal(m.handles.get('defeat').audio.loop,false);c.advance(12050);await flush();assert.equal(m.desired,'city');m.destroy();});
 await test('Salida al menú cancela una derrota temporal y restaura la música de inicio',async()=>{let {m,c}=make(),s=G.create(['A','B','C']);m.sync(s);let r=structuredClone(s);r.seq++;r.players[1].out=true;m.sync(r);await flush();m.sync(null);await flush();c.advance(13000);assert.equal(m.desired,'menu');m.destroy();});
 await test('El narrador informa inicio y final de voz sin silenciar permanentemente',()=>{let flow=[],utterance,c=new Clock();let host={speechSynthesis:{cancel(){},speak(u){utterance=u;},getVoices(){return[]}},SpeechSynthesisUtterance:function(text){this.text=text;},setTimeout:c.after,clearTimeout:c.cancel};let n=new N.Narrator(host,x=>flow.push(x));n.say('Hola César');assert.equal(flow.at(-1),true);utterance.onend();assert.equal(flow.at(-1),false);n.say('Hola Ericka');n.stop();assert.equal(flow.at(-1),false);});
 console.log(total+' pruebas de música correctas.');
})().catch(e=>{console.error(e);process.exitCode=1;});
