'use strict';
const assert=require('node:assert/strict'),G=require('../engine'),N=require('../narrator'),J=require('../gesture'),P=require('../physics'),{Scene}=require('../scene');
let n=0;function test(name,f){f();console.log('✓ '+name);n++;}
function opening(names=['César','Ericka']){let s=G.create(names);s.phase='buy';s.players[0].pos=1;return G.reduce(s,{type:'decline'},0);}
test('Los dados sostenidos giran aunque el puntero no se mueva',()=>{
 const fake={state:G.create(['César','Ericka']),animating:false,drag:{origin:J.base(0).center,started:1000},lastTime:1000,heldTime:Scene.prototype.heldTime};
 const a=Scene.prototype.readyPoses.call(fake,1000),b=Scene.prototype.readyPoses.call(fake,1400),c=Scene.prototype.readyPoses.call(fake,1800);
 for(let i=0;i<2;i++){assert.deepEqual(a[i].slice(0,3),b[i].slice(0,3));assert.notDeepEqual(a[i].slice(3),b[i].slice(3));assert.notDeepEqual(b[i].slice(3),c[i].slice(3));assert(Math.abs(Math.hypot(...c[i].slice(3))-1)<1e-9);}assert.notDeepEqual(b[0].slice(3),b[1].slice(3));
});
test('Al soltar ambos dados conservan la orientación del último cuadro',()=>{
 let heldMs=1400,sim=P.simulate({seed:42,tile:0,origin:J.base(0).center,heldMs});
 for(let i=0;i<2;i++){let q=J.grabQuaternion(heldMs,i);assert(sim.frames[0][i].slice(3).every((v,k)=>Math.abs(v-q[k])<.00001));assert.equal(P.top(sim.frames.at(-1)[i].slice(3)).value,sim.values[i]);}
});
test('La duración del giro se valida y no rompe las poses',()=>{for(let heldMs of [NaN,Infinity,-20,1e30]){let opt=P.options({origin:[7,7],heldMs});assert(opt.heldMs===null||opt.heldMs>=0&&opt.heldMs<=3600000);}assert.equal(P.options({heldMs:2000}).heldMs,null);});
test('La subasta registra pujas y retiros con su secuencia, gana quien lidera',()=>{
 let a=opening(['César','Ericka','Rival']);assert.deepEqual(a.auction.history,[]);let b=G.reduce(a,{type:'bid',amount:20},0);assert.deepEqual(b.auction.history.at(-1),{seq:b.seq,type:'bid',player:0,amount:20});
 let c=G.reduce(b,{type:'bid',amount:40},1);let d=G.reduce(c,{type:'passBid'},2);assert.equal(d.auction.history.at(-1).type,'pass');let r=G.reduce(d,{type:'passBid'},0);
 assert.equal(r.phase,'manage');assert.equal(r.auction,null);assert.equal(r.lastAuction.winner,1);assert.equal(r.lastAuction.amount,40);assert.equal(r.lastAuction.seq,r.seq);assert.equal(r.assets[1].owner,1);assert.equal(r.players[1].cash,1460);assert.equal(r.players[0].cash,1500);
});
test('Subasta sin ofertas conserva el inmueble disponible',()=>{let a=opening(),b=G.reduce(a,{type:'passBid'},0),r=G.reduce(b,{type:'passBid'},1);assert.equal(r.lastAuction.winner,null);assert.equal(r.lastAuction.amount,0);assert.equal(r.assets[1].owner,null);assert.equal(r.phase,'manage');});
test('Apertura, puja, retiro y venta generan narraciones específicas',()=>{
 let a=opening(['César','Ericka','Rival']);assert.match(N.phrases(a,{...a,phase:'buy'},G.tiles),/subasta/);
 let b=G.reduce(a,{type:'bid',amount:30},0);assert.match(N.phrases(b,a,G.tiles),/30 dólares de César/);
 let c=G.reduce(b,{type:'passBid'},1);assert.match(N.phrases(c,b,G.tiles),/Ericka se retira/);let r=G.reduce(c,{type:'passBid'},2);assert.match(N.phrases(r,c,G.tiles),/¡Vendido! César/);
});
test('Partidas 3.2 con subasta en curso siguen funcionando',()=>{let a=opening();delete a.auction.history;delete a.lastAuction;let b=G.reduce(a,{type:'bid',amount:20},0),r=G.reduce(b,{type:'passBid'},1);assert.equal(r.lastAuction.winner,0);assert.equal(r.lastAuction.history.length,2);});
test('Las pujas inválidas siguen rechazadas por el motor',()=>{let a=opening();assert.throws(()=>G.reduce(a,{type:'bid',amount:9},0));assert.throws(()=>G.reduce(a,{type:'bid',amount:1501},0));assert.throws(()=>G.reduce(a,{type:'bid',amount:50},1));});
console.log(n+' pruebas de la actualización 3.3 correctas.');
