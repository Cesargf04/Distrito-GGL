/* Interacción de dados por Pointer Events, ratón y pantalla táctil.
   Este módulo no depende del DOM. El anfitrión valida el lanzamiento. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DistritoGesture=api;})(globalThis,function(){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function base(tile){let [x,z]=tile<=8?[8-tile*2,8]:tile<=16?[-8,8-(tile-8)*2]:tile<=24?[-8+(tile-16)*2,-8]:[8,-8+(tile-24)*2];let yaw=Math.atan2(-x,-z),forward=[Math.sin(yaw),Math.cos(yaw)],side=[forward[1],-forward[0]];return {tile:[x,z],yaw,forward,side,center:[x+forward[0]*1.12,z+forward[1]*1.12]};}
function clampOrigin(origin,tile){let b=base(tile),a=Array.isArray(origin)&&origin.length===2&&origin.every(Number.isFinite)?origin:b.center;let dx=a[0]-b.center[0],dz=a[1]-b.center[1],d=Math.hypot(dx,dz);if(d>2.7){dx*=2.7/d;dz*=2.7/d;}return [clamp(b.center[0]+dx,-8.25,8.25),clamp(b.center[1]+dz,-8.25,8.25)];}
function fromGesture(samples,tile,origin){let b=base(tile),last=samples.at(-1),first=samples[0],start=last&&samples.find(p=>p.t>=last.t-155)||first;let dx=last&&start?last.x-start.x:0,dz=last&&start?last.z-start.z:0,seconds=Math.max(.05,((last?.t||0)-(start?.t||0))/1000);if(Math.hypot(dx,dz)<.10&&first&&last){dx=last.x-first.x;dz=last.z-first.z;seconds=Math.max(.1,(last.t-first.t)/1000);}let d=Math.hypot(dx,dz),speed=d/seconds;if(d<.08){dx=b.forward[0];dz=b.forward[1];speed=4.5;}let angle=Math.atan2(dx,dz)-b.yaw;angle=Math.atan2(Math.sin(angle),Math.cos(angle))*180/Math.PI;return {origin:clampOrigin(origin,tile),power:clamp(speed/10,.22,1),angle};}
function centers(tile,origin=null){let b=base(tile),c=clampOrigin(origin,tile);return [-1,1].map(sign=>[c[0]+b.side[0]*sign*.49,c[1]+b.side[1]*sign*.49]);}
// Orientación continua en el aire. Se conserva al pasar al motor físico.
function grabQuaternion(ms,index=0){
 const t=clamp(Number.isFinite(ms)?ms:0,0,3600000)/1000, sign=index? -1:1;
 const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
 const axis=(i,v)=>{let q=[0,0,0,Math.cos(v/2)];q[i]=Math.sin(v/2);return q;};
 return qmul(qmul(axis(1,(index?-.27:.17)+sign*t*3.8),axis(0,sign*t*(index?5.1:6.3))),axis(2,t*(index?2.8:-2.5)));
}
return {base,clampOrigin,fromGesture,centers,grabQuaternion};
});
