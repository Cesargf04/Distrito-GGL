/* Distrito GGL — dados rígidos con seis caras físicas, impulsos y colisiones.
   El resultado se obtiene de la orientación final, nunca se predetermina. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DistritoPhysics=api;})(globalThis,function(){
'use strict';
const Gesture=typeof module==='object'&&module.exports?require('./gesture'):globalThis.DistritoGesture;
const H=.36, FLOOR=.063, LIMIT=9.12, DT=1/160, I=1/(2*H*H/3);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,k)=>a.map(v=>v*k), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], len=a=>Math.hypot(...a), norm=a=>mul(a,1/(len(a)||1));
const V=[[-H,-H,-H],[H,-H,-H],[H,-H,H],[-H,-H,H],[-H,H,-H],[H,H,-H],[H,H,H],[-H,H,H]];
const FACES=[{value:1,n:[0,1,0],ids:[4,7,6,5]},{value:2,n:[0,0,1],ids:[3,2,6,7]},{value:5,n:[0,0,-1],ids:[1,0,4,5]},{value:3,n:[1,0,0],ids:[2,1,5,6]},{value:4,n:[-1,0,0],ids:[0,3,7,4]},{value:6,n:[0,-1,0],ids:[0,1,2,3]}];
function qmul(a,b){return [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];}
function rotate(q,v){let u=q.slice(0,3),t=mul(cross(u,v),2);return add(add(v,mul(t,q[3])),cross(u,t));}
function axis(a,t){a=norm(a);return [...mul(a,Math.sin(t/2)),Math.cos(t/2)];}
function top(q){return FACES.reduce((a,b)=>rotate(q,b.n)[1]>rotate(q,a.n)[1]?b:a);}
function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6d2b79f5)|0;let t=Math.imul(s^s>>>15,1|s);t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)/4294967296;};}
function loc(id){if(id<=8)return [8-id*2,8];if(id<=16)return [-8,8-(id-8)*2];if(id<=24)return [-8+(id-16)*2,-8];return [8,-8+(id-24)*2];}
function options(o={}){let tile=clamp(Math.floor(Number(o.tile)||0),0,31);return {seed:Number(o.seed)>>>0,tile,power:clamp(Number.isFinite(+o.power)?+o.power:.65,.22,1),angle:clamp(Number.isFinite(+o.angle)?+o.angle:0,-180,180),origin:Gesture.clampOrigin(o.origin,tile),dragged:Array.isArray(o.origin),heldMs:Array.isArray(o.origin)&&Number.isFinite(o.heldMs)?clamp(o.heldMs,0,3600000):null};}
function impulse(b,r,n,e,friction){
 const vel=add(b.v,cross(b.w,r)),vn=dot(vel,n);if(vn>=0)return 0;
 const k=cross(r,n),j=-(1+(vn<-.8?e:0))*vn/(1+I*dot(k,k)),p=mul(n,j);
 b.v=add(b.v,p);b.w=add(b.w,mul(cross(r,p),I));
 const tang=sub(vel,mul(n,vn)),speed=len(tang);if(speed>1e-6){const t=mul(tang,1/speed),kt=cross(r,t),fj=Math.min(friction*j,speed/(1+I*dot(kt,kt))),f=mul(t,-fj);b.v=add(b.v,f);b.w=add(b.w,mul(cross(r,f),I));}return j;
}
function plane(b,n,offset,e,f){let rs=V.map(v=>rotate(b.q,v)),lowest=rs.reduce((a,r)=>dot(add(b.p,r),n)<dot(add(b.p,a),n)?r:a),pen=offset-dot(add(b.p,lowest),n);if(pen<=0)return 0;
 b.p=add(b.p,mul(n,pen+.0001));let j=0;for(let r of rs){if(dot(r,n)-dot(lowest,n)<.035)j+=impulse(b,r,n,e,f);}return j;
}
function obstacle(b,c){let rs=V.map(v=>rotate(b.q,v)),contact=null;
 for(let r of rs){let p=add(b.p,r);if(p.some((v,i)=>v<c.min[i]||v>c.max[i]))continue;
  // Contact with the nearest exterior plane. A floor-facing face is never used.
  let best=null;for(let i=0;i<3;i++)for(let d of [-1,1]){if(i===1&&d===-1)continue;let depth=d===1?c.max[i]-p[i]:p[i]-c.min[i];if(!best||depth<best.depth){let n=[0,0,0];n[i]=d;best={r,n,depth};}}
  if(best&&(!contact||best.depth>contact.depth))contact=best;
 }
 if(!contact)return 0;
 b.p=add(b.p,mul(contact.n,contact.depth+.002));return impulse(b,contact.r,contact.n,.51,.50);
}
function pair(a,b){const diff=sub(b.p,a.p),dist=len(diff),rad=H*1.61;if(dist>=2*rad||dist<1e-8)return 0;const n=mul(diff,1/dist),pen=2*rad-dist;a.p=sub(a.p,mul(n,pen/2+.001));b.p=add(b.p,mul(n,pen/2+.001));let ra=mul(n,rad),rb=mul(n,-rad);let v=dot(sub(add(b.v,cross(b.w,rb)),add(a.v,cross(a.w,ra))),n);if(v>=0)return 0;const j=-v*.75,p=mul(n,j);a.v=sub(a.v,p);b.v=add(b.v,p);const tangent=sub(sub(b.v,a.v),mul(n,dot(sub(b.v,a.v),n)));const t=mul(tangent,.05);a.v=add(a.v,t);b.v=sub(b.v,t);a.w=add(a.w,mul(cross(ra,t),I));b.w=sub(b.w,mul(cross(rb,t),I));return j;}
function pose(b){return [...b.p,...b.q].map(x=>+x.toFixed(5));}
function simulate(input={}){
 const o=options(input),rand=rng(o.seed),[x,z]=loc(o.tile),base=Math.atan2(-x,-z),angle=base+o.angle*Math.PI/180,dir=[Math.sin(angle),0,Math.cos(angle)],side=[dir[2],0,-dir[0]],speed=4.7+o.power*6.4;
 const colliders=(input.colliders||[]).filter(c=>c&&c.min?.length===3&&c.max?.length===3);
 const starts=Gesture.centers(o.tile,o.origin);
 const bs=[-1,1].map((sign,i)=>({p:[clamp(starts[i][0],-8.65,8.65),o.dragged?.94:1.12,clamp(starts[i][1],-8.65,8.65)],v:add(mul(dir,speed*(.88+rand()*.20)),[side[0]*(sign*.3+(rand()-.5)*1.1),1.6+rand()*2.0,side[2]*(sign*.3+(rand()-.5)*1.1)]),q:axis([rand()-.5,rand()-.5,rand()-.5],rand()*Math.PI*2),w:[(rand()-.5)*24,sign*(6+rand()*9),(rand()-.5)*25]}));
 if(o.heldMs!==null)bs.forEach((b,i)=>b.q=Gesture.grabQuaternion(o.heldMs,i));
 const frames=[bs.map(pose)],impacts=[],hits={building:0,dice:0,board:0};let lastSound=-1,steps=0,quiet=0;
 function hit(kind,j){if(j<.10)return;hits[kind]++;let ms=Math.round(steps*DT*1000);if(j>.36&&ms-lastSound>80){impacts.push({ms,power:+Math.min(j,8).toFixed(2),kind});lastSound=ms;}}
 for(steps=1;steps<=160*5.6;steps++){
  for(let b of bs){b.v[1]-=13.5*DT;b.p=add(b.p,mul(b.v,DT));let speedW=len(b.w);if(speedW>1e-8)b.q=norm(qmul(axis(b.w,speedW*DT),b.q));b.v=mul(b.v,.9985);b.w=mul(b.w,.996);
   hit('board',plane(b,[0,1,0],FLOOR,.42,.62));for(let n of [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]])hit('board',plane(b,n,-LIMIT,.48,.45));
   for(let c of colliders)if(b.p.every((v,i)=>v>c.min[i]-.65&&v<c.max[i]+.65))hit('building',obstacle(b,c));
   const baseY=Math.min(...V.map(v=>rotate(b.q,v)[1]+b.p[1]));let supported=baseY<FLOOR+.025||colliders.some(c=>Math.abs(baseY-c.max[1])<.045&&b.p[0]>c.min[0]-.15&&b.p[0]<c.max[0]+.15&&b.p[2]>c.min[2]-.15&&b.p[2]<c.max[2]+.15);
   if(supported){b.v[0]*=.986;b.v[2]*=.986;b.w=mul(b.w,.98);}
  }
  hit('dice',pair(bs[0],bs[1]));
  if(steps%5===0)frames.push(bs.map(pose));
  if(steps>160*2.3&&bs.every(b=>len(b.v)<.21&&len(b.w)<.5)){if(++quiet>42)break;}else quiet=0;
 }
 // The solver can rest a cube leaning on an edge. Let it settle on its nearest
 // upper face; a short visual interpolation performs the last fraction of a turn.
 const start=bs.map(pose);if(steps%5!==0)frames.push(start);
 const values=bs.map(b=>top(b.q).value);
 const end=bs.map(b=>{let face=top(b.q),n=rotate(b.q,face.n),c=cross(n,[0,1,0]),angle=Math.acos(clamp(n[1],-1,1));let q=angle>1e-6?norm(qmul(axis(c,angle),b.q)):b.q;
  let y=FLOOR+H;for(let c of colliders)if(b.p[0]>=c.min[0]-.07&&b.p[0]<=c.max[0]+.07&&b.p[2]>=c.min[2]-.07&&b.p[2]<=c.max[2]+.07&&b.p[1]>c.max[1]-.18)y=Math.max(y,c.max[1]+H);
  return [...b.p.map((v,i)=>i===1?y:clamp(v,-LIMIT+H,LIMIT-H)),...q];});
 for(let i=1;i<=10;i++){let t=i/10;frames.push(start.map((a,j)=>interpolate(a,end[j],t*t*(3-2*t)).map(v=>+v.toFixed(5))));}
 return {values,frames,frameMs:DT*5*1000,duration:Math.round((frames.length-1)*DT*5*1000),impacts,hits,options:o};
}
function interpolate(a,b,t){let pos=a.slice(0,3).map((v,i)=>v+(b[i]-v)*t),qa=a.slice(3),qb=b.slice(3),sign=dot(qa,qb)<0?-1:1,q=norm(qa.map((v,i)=>v+(qb[i]*sign-v)*t));return [...pos,...q];}
function sample(sim,ms){const i=clamp(ms/sim.frameMs,0,sim.frames.length-1),a=Math.floor(i),b=Math.min(sim.frames.length-1,a+1);return sim.frames[a].map((p,j)=>interpolate(p,sim.frames[b][j],i-a));}
return {simulate,sample,options,rotate,top,V,FACES,loc,H};
});
