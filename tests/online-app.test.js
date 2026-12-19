'use strict';
/* Ejecuta las dos instancias reales de app.js con DOM y transporte simulados.
   No necesita acceso a Internet ni abrir ventanas. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),{EventEmitter}=require('node:events'),{webcrypto}=require('node:crypto');
const registry=new Map();let peerNo=0,drop=false;
class Channel extends EventEmitter{
 constructor(owner,other){super();this.owner=owner;this.peer=other;this.open=false;}
 send(raw){if(!this.open)throw Error('Canal cerrado');if(drop&&this.owner.startsWith('distrito-ggl-v35-'))return;setImmediate(()=>{if(this.other.open)this.other.emit('data',raw);});}
 close(){if(!this.open)return;this.open=this.other.open=false;setImmediate(()=>{this.emit('close');this.other.emit('close');});}
}
class Peer extends EventEmitter{
 constructor(id){super();this.id=typeof id==='string'?id:'guest-'+(++peerNo);this.open=false;this.channels=[];registry.set(this.id,this);setImmediate(()=>{this.open=true;this.emit('open',this.id);});}
 connect(id){const host=registry.get(id),a=new Channel(this.id,id),b=new Channel(id,this.id);a.other=b;b.other=a;this.channels.push(a);host.channels.push(b);setImmediate(()=>{host.emit('connection',b);a.open=b.open=true;a.emit('open');b.emit('open');});return a;}
 destroy(){this.destroyed=true;this.open=false;this.channels.forEach(c=>c.close());registry.delete(this.id);}
 reconnect(){this.open=true;this.emit('open');}
}
function store(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))};}
function elem(){const classes=new Set(),no=()=>{},grad={addColorStop:no};const g=new Proxy({createLinearGradient:()=>grad,createRadialGradient:()=>grad,measureText:s=>({width:String(s).length*8})},{get:(o,k)=>o[k]??no});return {style:{setProperty:no},classList:{add:(...a)=>a.forEach(x=>classes.add(x)),remove:(...a)=>a.forEach(x=>classes.delete(x)),contains:x=>classes.has(x),toggle:(x,b=!classes.has(x))=>{b?classes.add(x):classes.delete(x);return b;}},parentElement:{style:{}},dataset:{},value:'',innerHTML:'',textContent:'',clientWidth:0,clientHeight:0,width:0,height:0,getContext:()=>g,setAttribute:no,addEventListener:no,removeEventListener:no,appendChild:no,remove:no,querySelector:()=>elem(),querySelectorAll:()=>[],getBoundingClientRect:()=>({width:0,height:0,left:0,top:0}),showModal(){this.open=true;},close(){this.open=false;}};}
function client(name){
 const els=new Map(),get=id=>{if(!els.has(id))els.set(id,elem());return els.get(id);};
 for(const [k,v] of Object.entries({humanCount:'2',botCount:'0',roundLimit:'0',onlineBots:'0',onlineName:name}))get(k).value=v;
 const doc={getElementById:get,querySelectorAll:()=>[],querySelector:s=>s==='.leftside'?get(s):null,createElement:elem,body:elem(),head:elem(),documentElement:{requestFullscreen:async()=>{}},addEventListener(){},visibilityState:'visible'};
 const ctx=vm.createContext({Peer,document:doc,console,crypto:webcrypto,performance,localStorage:store(),sessionStorage:store(),URL,URLSearchParams,location:{href:'https://example.test/Distrito-GGL/',search:'',protocol:'https:'},navigator:{clipboard:{writeText:async()=>{}}},setTimeout:(f,n)=>{const t=setTimeout(f,n);t.unref();return t;},clearTimeout,requestAnimationFrame:()=>1,cancelAnimationFrame(){},scrollTo(){},matchMedia:()=>({matches:false}),confirm:()=>true,prompt:()=>'',addEventListener(){},devicePixelRatio:1});
 ctx.window=ctx;ctx.self=ctx;
 for(const f of ['engine.js','art.js','physics.js','gesture.js','scene.js','cinema.js','narrator.js','music.js','online.js','app.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),ctx,{filename:f});
 return {get,run:s=>vm.runInContext(s,ctx)};
}
async function flush(){for(let i=0;i<20;i++)await new Promise(setImmediate);}
(async()=>{
 const host=client('César'),guest=client('Ericka');
 await host.run('hostRoom()');await flush();guest.get('joinCode').value=host.run('roomCode');await guest.run('joinRoom()');await flush();
 host.run('launchHost()');await flush();assert(host.run('started'));assert(guest.run('started'));assert.equal(guest.run('myId'),1);
 host.run("state.current=1;state.phase='manage';state.extra=true;state.players[1].pos=22;state.seq++;scene.catchUp(state,22);sync()");await flush();
 guest.run("scene.settleAnimation()");
 assert.match(guest.get('actions').innerHTML,/Lanzar otra vez/);assert(guest.run('canAct()'));
 drop=true;host.run("state=G.reduce(state,{type:'reroll'},1,()=>0);sync()");await flush();drop=false;
 assert(host.run('state.players[1].detained'));assert(host.run('scene.animating'));assert(guest.run('state.extra'));
 guest.run("act({type:'reroll'})");await flush();assert.equal(guest.run('state.seq'),host.run('state.seq'));assert(guest.run('state.players[1].detained'));assert.equal(guest.run('pending'),null);assert.match(guest.get('actions').innerHTML,/Terminar turno/);assert(guest.run('canAct()'));
 console.log('✓ Dos aplicaciones: una actualización de cárcel perdida se recupera al recibir una acción antigua.');
 guest.run("act({type:'end'})");await flush();assert.equal(host.run('state.current'),0);assert.equal(guest.run('state.current'),0);assert.equal(guest.run('pending'),null);
 console.log('✓ Dos aplicaciones: el anfitrión acepta terminar turno mientras aún anima la jugada anterior.');
 guest.run('link.close()');await flush();assert.equal(host.run('members[1].online'),false);assert.equal(host.run('state.players[1].bot'),false);guest.run('clearTimeout(reconnectTimer);reconnectTimer=0;connectGuest()');await flush();assert(host.run('members[1].online'));assert(guest.run('guestReady'));assert.equal(guest.run('state.seq'),host.run('state.seq'));
 console.log('✓ Dos aplicaciones: reconexión de Ericka sin convertirla en rival automatizado.');
 host.run("state.current=1;state.phase='manage';state.extra=false;state.seq++;scene.catchUp(state);sync()");await flush();guest.run('scene.settleAnimation()');assert(guest.run('canAct()'));drop=true;guest.run("act({type:'end'})");await flush();assert(guest.run('pending'));assert.equal(host.run('state.current'),0);const seq=host.run('state.seq');drop=false;guest.run('retryPending();requestSnapshot(true)');await flush();assert.equal(host.run('state.seq'),seq);assert.equal(guest.run('state.seq'),seq);assert.equal(guest.run('pending'),null);
 console.log('✓ Dos aplicaciones: confirmación perdida, reintento de la misma acción sin doble ejecución.');
 guest.run('resetRoom()');host.run('resetRoom()');
})().catch(err=>{console.error(err);process.exitCode=1;});
