/* Distrito GGL 3D — motor de gráficos por software con perspectiva, iluminación y mallas originales.
   No necesita WebGL, bibliotecas gráficas ni descargas externas. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.Distrito3D=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const Gesture=typeof module==='object'&&module.exports?require('./gesture'):globalThis.DistritoGesture;
const Art=typeof module==='object'&&module.exports?require('./art'):globalThis.DistritoArt;
const Physics=typeof module==='object'&&module.exports?require('./physics'):globalThis.DistritoPhysics;
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,b)=>a.map(x=>x*b),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/(Math.hypot(...a)||1));
const shades=new Map(),sun=norm([-0.72,0.82,.5]);
function shade(hex,f){if(!hex.startsWith('#'))return hex;let key=hex+':'+Math.round(f*35);if(shades.has(key))return shades.get(key);let n=parseInt(hex.slice(1),16),r=clamp(Math.round((n>>16)*f),0,255),g=clamp(Math.round((n>>8&255)*f),0,255),b=clamp(Math.round((n&255)*f),0,255),c='rgb('+r+','+g+','+b+')';shades.set(key,c);return c;}
const palette={coral:'#ec796b',mint:'#6ac4a0',gold:'#ecbd57',violet:'#a18be1',blue:'#609edb',pink:'#df91c7',teal:'#45bebc',navy:'#7185d4'};
const smooth=t=>t*t*(3-2*t);
function loc(id){if(id<=8)return [8-id*2,8];if(id<=16)return [-8,8-(id-8)*2];if(id<=24)return [-8+(id-16)*2,-8];return [8,-8+(id-24)*2];}
function inward(id){return id<8?[0,-1]:id<16?[1,0]:id<24?[0,1]:[-1,0];}
function orient(id){return id<8?0:id<16?Math.PI/2:id<24?Math.PI:Math.PI*1.5;}
function rotate(v,a){return [v[0]*Math.cos(a)-v[2]*Math.sin(a),v[1],v[0]*Math.sin(a)+v[2]*Math.cos(a)];}
function face(list,p,c,opts={}){const n=norm(cross(sub(p[1],p[0]),sub(p[2],p[0])));const center=p.reduce((a,v)=>add(a,v),[0,0,0]).map(v=>v/p.length);list.push({p,center,c:opts.unlit?c:shade(c,.42+.82*Math.max(0,dot(n,sun))),normal:n,tex:opts.tex,flat:opts.flat,stroke:opts.stroke,hit:opts.hit});}
function ground(list,x,z,w,d,y,c,opts={}){let p=[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,0,d/2],[-w/2,0,d/2]].map(v=>add(rotate(v,opts.angle||0),[x,y,z]));face(list,p,c,{...opts,unlit:true,flat:true});}
function box(list,x,y,z,w,h,d,c,angle=0,opts={}){
 let vs=[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]].map(v=>add(rotate(v,angle),[x,y,z]));
 for(const [j,indices] of [[0,[4,7,6,5]],[1,[3,2,6,7]],[2,[1,0,4,5]],[3,[2,1,5,6]],[4,[0,3,7,4]]]){let color=j===0?(opts.top||c):c;face(list,indices.map(i=>vs[i]),color,{stroke:opts.stroke,tex:j===0?opts.topTex:(j===1||j===2?opts.frontTex:opts.sideTex)});}
}
function cylinder(list,x,y,z,r,h,c,sides=10,rt=r){
 const bottom=[],top=[]; for(let i=0;i<sides;i++){let a=i*TAU/sides;bottom.push([x+Math.cos(a)*r,y,z+Math.sin(a)*r]);top.push([x+Math.cos(a)*rt,y+h,z+Math.sin(a)*rt]);}
 for(let i=0;i<sides;i++){let j=(i+1)%sides;face(list,[bottom[j],bottom[i],top[i],top[j]],c);}
 face(list,[...top].reverse(),c);
}
function sphere(list,x,y,z,rx,ry,rz,c,segments=8,rings=5){let vs=[];for(let j=0;j<=rings;j++){let a=-Math.PI/2+j*Math.PI/rings,row=[];for(let i=0;i<segments;i++){let b=i*TAU/segments;row.push([x+Math.cos(a)*Math.cos(b)*rx,y+Math.sin(a)*ry,z+Math.cos(a)*Math.sin(b)*rz]);}vs.push(row);}
 for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){let k=(i+1)%segments;let p=[vs[j][k],vs[j][i],vs[j+1][i],vs[j+1][k]];if(j===0)p=[vs[j][i],vs[j+1][i],vs[j+1][k]];if(j===rings-1)p=[vs[j][k],vs[j][i],vs[j+1][i]];face(list,p,c);}
}
function roof(list,x,y,z,w,h,d,c,angle=0,tex){let v=[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,0,d/2],[-w/2,0,d/2],[0,h,-d/2],[0,h,d/2]].map(v=>add(rotate(v,angle),[x,y,z]));for(let inds of [[0,3,5,4],[2,1,4,5],[1,0,4],[3,2,5]])face(list,inds.map(i=>v[i]),c,{tex:inds.length===4?tex:undefined});}
function castShadow(list,x,z,w,d,h){let y=.040,dx=h*.54,dz=-h*.38;let p=[[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2+dx,y,z-d/2+dz],[x+w/2+dx,y,z+d/2+dz],[x-w/2,y,z+d/2],[x-w/2,y,z-d/2]];face(list,p,'rgba(28,39,43,.26)',{flat:true,unlit:true});}
function lineShadow(list,x,z,w,d,alpha=.17){for(let j=0;j<3;j++){let f=1-j*.23,p=[];for(let i=0;i<16;i++){let a=i*TAU/16;p.push([x+.12+Math.cos(a)*w*.5*f,.041+j*.0001,z+.08+Math.sin(a)*d*.5*f]);}face(list,p,'rgba(20,35,40,'+(alpha*(.31+j*.16))+')',{flat:true,unlit:true});}}
function quadWindow(o,x,y,z,w,h,axis,color='#306278'){if(axis==='z'){face(o,[[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z]],color,{unlit:true,flat:true});}
 else face(o,[[x,y,z-w/2],[x,y,z+w/2],[x,y+h,z+w/2],[x,y+h,z-w/2]],color,{unlit:true,flat:true});}
function wallTexture(make,w,h,style,color){
 const W=414,H=Math.max(250,Math.round(414*h/w)),c=make(W,H),g=c.getContext('2d');
 let base=g.createLinearGradient(0,0,W,H);base.addColorStop(0,shade(color,.85));base.addColorStop(.40,color);base.addColorStop(1,shade(color,1.1));g.fillStyle=base;g.fillRect(0,0,W,H);const plaster=Art.material(make,'estuco',w,h,.8);if(plaster){g.globalAlpha=style==='tower'?.16:.35;g.drawImage(plaster,0,0,W,H);g.globalAlpha=1;}
 let floors=Math.max(1,Math.round(h/.46)),cols=Math.max(2,Math.floor(w/.38)),floorH=H/floors,cw=W/cols;
 if(style!=='tower'){for(let row=0;row<H;row+=9){g.fillStyle='rgba(81,58,44,.12)';g.fillRect(0,row,W,1);for(let k=(row/9)%2?18:0;k<W;k+=36)g.fillRect(k,row,1,9);}}
 for(let floor=0;floor<floors;floor++){
 let y=floor*floorH;g.fillStyle=style==='tower'?'#62818a':'#ddc6a0';g.fillRect(0,y+2,W,Math.max(2,floorH*.055));g.fillStyle='rgba(55,49,45,.23)';g.fillRect(0,y+floorH*.06,W,2);
 for(let i=0;i<cols;i++){let x=(i+.5)*cw,ww=cw*.64,hh=floorH*.62,wy=y+floorH*.24;
 g.fillStyle='rgba(32,41,49,.28)';g.fillRect(x-ww/2+3,wy-2,ww,hh+4);g.fillStyle=style==='tower'?'#9fc1c6':'#f3e2b9';g.fillRect(x-ww/2,wy,ww,hh);
 let glass=g.createLinearGradient(x-ww/2,wy,x+ww/2,wy+hh);glass.addColorStop(0,'#244357');glass.addColorStop(.45,'#47798e');glass.addColorStop(.58,'#3a5d76');glass.addColorStop(1,'#8aafbc');g.fillStyle=glass;g.fillRect(x-ww/2+3,wy+3,ww-6,hh-6);
 g.fillStyle='rgba(231,245,237,.35)';g.fillRect(x-ww/2+6,wy+hh*.53,ww*.32,hh*.13);g.fillStyle='#b0c4c1';g.fillRect(x-1,wy+3,2,hh-6);g.fillRect(x-ww/2+3,wy+hh*.48,ww-6,2);
 if(style==='house'||style==='market'){g.fillStyle='#9d664c';g.fillRect(x-ww/2-5,wy-1,4,hh+1);g.fillRect(x+ww/2+1,wy-1,4,hh+1);}
 if(style!=='tower'){g.fillStyle='#cdaa86';g.fillRect(x-ww/2-3,wy-3,ww+6,5);}
 }
 }
 g.fillStyle='rgba(255,245,214,.36)';g.fillRect(0,H-6,W,6);g.fillStyle='rgba(20,35,39,.2)';g.fillRect(0,0,W,8);return c;
}
function facade(o,x,z,w,d,h,style,color,make){
 box(o,x,.08,z,w,h,d,color,0,{top:'#ead7b9',frontTex:wallTexture(make,w,h,style,color),sideTex:wallTexture(make,d,h,style,color)});
 // Puerta, marco y marquesina individual en la fachada principal.
 box(o,x,.085,z+d/2+.022,.35,.43,.046,'#dbc49f');box(o,x,.095,z+d/2+.052,.23,.33,.022,'#385f71');
 box(o,x,.49,z+d/2+.12,.53,.055,.28,style==='tower'?'#d8e7db':'#c88967');
 box(o,x,.032,z+d/2+.18,.56,.047,.37,'#c6bca1');
 if(style==='tower'){box(o,x,.08+h,z,w*.8,.12,d*.8,'#8bbec5');box(o,x,.20+h,z,w*.39,.20,d*.42,'#d2e1de');
 // Molduras y aletas de los edificios de cristal.
 for(let dx of [-1,1])box(o,x+dx*(w/2-.03),.15,z+d/2+.025,.07,h-.06,.055,'#dee7dc');
 if(h>2.5){box(o,x,.4+h,z,.055,.38,.055,'#e1cfad');box(o,x,.74+h,z,.22,.05,.045,'#efbd71');}
 }
 else if(style==='terminal'){
 box(o,x,.08+h,z,w+.14,.10,d+.14,'#f4e0bb');
 // Terminal de arquitectura contemporánea: cubierta escalonada y tragaluces.
 for(let j=0;j<5;j++){let dx=(j-2)*w*.16,hh=.10+(.32-Math.abs(j-2)*.10);box(o,x+dx,.18+h,z,w*.17,hh,d*.90,'#527f91',0,{top:'#96c5c9'});}
 for(let dx of [-1,1]){box(o,x+dx*w*.35,.085,z+d/2+.20,.15,.72,.14,'#e8d5b0');}
 box(o,x,.82,z+d/2+.20,w+.12,.11,.43,'#dfb478');
 }
 else if(style==='market'){
 roof(o,x,.08+h,z,w+.18,.40,d+.18,'#bd6f54',0,Art.material(make,'tejas',w/2,d,.55));
 // Marquesina rayada del mercado, con columnas y puestos.
 for(let j=0;j<7;j++){let dx=(j-3)*w/7;box(o,x+dx,.71,z+d/2+.24,w/7+.012,.055,.47,j%2?'#efc97c':'#f8edce');}
 for(let dx of [-1,1])cylinder(o,x+dx*w*.43,.04,z+d/2+.40,.035,.66,'#946e4f',6);
 for(let j=0;j<3;j++){box(o,x+(j-1)*.40,.08,z+d/2+.28,.30,.23,.25,'#b28e60');box(o,x+(j-1)*.40,.31,z+d/2+.28,.22,.07,.17,['#eac16d','#78ae75','#d47d62'][j]);}
 }
 else if(style==='house'){roof(o,x,.08+h,z,w+.16,.43,d+.16,color==='#f3c9a3'?'#b7684b':'#377f83',0,Art.material(make,'tejas',w/2,d,.55));box(o,x+w*.31,.15+h,z-.2,.17,.45,.19,'#b47356');}
 else{box(o,x,.08+h,z,w+.12,.11,d+.12,'#efdebd');box(o,x-.26,.19+h,z+.1,.36,.15,.34,'#92af9f');
 for(let dx of [-1,1]){box(o,x+dx*w*.25,.70,z+d/2+.10,.54,.08,.26,'#e6d8b8');box(o,x+dx*w*.25,.78,z+d/2+.18,.52,.15,.04,'#a4b4aa');}
 }
}
function tree(o,x,z,size=1,palm=false,t=0){let sc=size;if(palm){cylinder(o,x,.03,z,.065*sc,.8*sc,'#b69364',7);let y=.82*sc;for(let i=0;i<6;i++){let a=i*TAU/6+t*.05,p=[x+Math.cos(a)*.45*sc,y-.13*sc,z+Math.sin(a)*.45*sc],u=[x+Math.cos(a-.35)*.23*sc,y+.09*sc,z+Math.sin(a-.35)*.23*sc],v=[x+Math.cos(a+.35)*.23*sc,y+.09*sc,z+Math.sin(a+.35)*.23*sc];face(o,[[x,y+.06,z],u,p,v],'#61a467',{flat:true});}}else{cylinder(o,x,.02,z,.052*sc,.34*sc,'#8c6b48',6);sphere(o,x,.49*sc,z,.29*sc,.40*sc,.28*sc,'#326d3e',12,8);sphere(o,x+.09*sc,.60*sc,z-.05*sc,.22*sc,.29*sc,.23*sc,'#6ca346',11,7);sphere(o,x-.13*sc,.66*sc,z+.04*sc,.16*sc,.22*sc,.18*sc,'#97b75b',8,4);}}
function lamp(o,x,z){cylinder(o,x,.03,z,.025,.62,'#637d78',5);box(o,x,.64,z,.14,.12,.14,'#fff1bd');box(o,x,.76,z,.17,.035,.17,'#4b6d6c');}
function car(o,x,y,z,angle,color,scale=.8){let s=scale;box(o,x,y+.04*s,z,.46*s,.14*s,.87*s,color,angle);box(o,x,y+.18*s,z,.40*s,.21*s,.49*s,'#315d73',angle,{top:'#a9d3d6'});box(o,x,y+.37*s,z,.34*s,.045*s,.32*s,color,angle);for(let a of [-1,1])for(let b of [-1,1]){let v=rotate([a*.24*s,0,b*.28*s],angle);box(o,x+v[0],y,z+v[2],.10*s,.14*s,.22*s,'#233e43',angle);}let lampOffset=rotate([0,0,.44*s],angle);box(o,x+lampOffset[0],y+.11*s,z+lampOffset[2],.35*s,.045*s,.035*s,'#fff2bc',angle);}
/* Piezas de colección originales: perfiles curvos, mallas de revolución y
   reflejos de acero. No son modelos descargados ni réplicas de otro juego. */
function metalMesh(list,points,faces,origin,angle,tint='#c5d4da'){
 let world=points.map(v=>add(rotate(v,angle),origin)),normals=points.map(()=>[0,0,0]),base=parseInt(tint.slice(1),16),rgb=[base>>16,base>>8&255,base&255];
 for(let f of faces){let p=f.map(i=>world[i]),n=cross(sub(p[1],p[0]),sub(p[2],p[0]));for(let i of f)normals[i]=add(normals[i],n);}
 normals=normals.map(norm);
 for(let f of faces){let p=f.map(i=>world[i]);face(list,p,tint,{unlit:true});list.at(-1).metal={rgb,normals:f.map(i=>normals[i])};}
}
function metalLight(n,view,rgb){let reflected=sub(mul(n,2*dot(n,view)),view),sky=clamp(reflected[1]*.5+.5,0,1),strip=Math.pow(Math.max(0,dot(reflected,norm([-.7,.65,.32]))),12),strip2=Math.pow(Math.max(0,dot(reflected,norm([.8,.22,-.45]))),22),horizon=Math.exp(-Math.pow((reflected[1]+.09)*5.1,2));let k=.32+.56*sky+.45*strip+.38*strip2-.19*horizon;return rgb.map((v,i)=>clamp(Math.round(v*k+(i===2?13:5)*sky),0,255));}
function ringMesh(list,profile,origin,angle,tint,along='y',segments=28){
 let pts=[],faces=[];for(let [at,rx,ry,offset=0] of profile){for(let i=0;i<segments;i++){let a=i*TAU/segments,ca=Math.cos(a),sa=Math.sin(a);pts.push(along==='y'?[rx*ca,at,ry*sa+offset]:along==='z'?[rx*ca,ry*sa+offset,at]:[at,rx*ca,ry*sa+offset]);}}
 for(let j=0;j<profile.length-1;j++)for(let i=0;i<segments;i++){let k=(i+1)%segments,faceids=[j*segments+i,(j+1)*segments+i,(j+1)*segments+k,j*segments+k];faces.push(along==='y'?faceids:faceids.slice().reverse());}
 if(along==='y'){faces.push(Array.from({length:segments},(_,i)=>i));faces.push(Array.from({length:segments},(_,i)=>(profile.length-1)*segments+segments-1-i));}
 else{faces.push(Array.from({length:segments},(_,i)=>segments-1-i));faces.push(Array.from({length:segments},(_,i)=>(profile.length-1)*segments+i));}
 metalMesh(list,pts,faces,origin,angle,tint);
}
function buildToken(o,x,y,z,id,col,angle){
 // El color pertenece al jugador, no a la escultura metálica.
 const origin=[x,y,z],steel='#cfdae1',dark='#73838e',bronze='#d7be91',move=v=>add(rotate(v,angle),origin);
 // Sin pedestal: las piezas descansan sobre la casilla.
 if(id===0){
  // Roadster art déco propio: fuselaje curvo, nariz larga, asiento y ruedas macizas.
  const shell=[[-.48,.085,.055,.20],[-.44,.19,.11,.21],[-.35,.235,.15,.23],[-.18,.25,.15,.24],[.04,.245,.12,.21],[.20,.235,.145,.23],[.38,.19,.135,.22],[.52,.12,.095,.20],[.55,.055,.045,.20]];
  ringMesh(o,shell,origin,angle,steel,'z',28);
  // La abertura del asiento y el respaldo están modelados en relieve, no con una imagen.
  let seat=move([0,.30,-.12]);sphere(o,...seat,.147,.07,.158,'#3b3029',20,10);
  let back=move([0,.34,-.25]);sphere(o,...back,.162,.109,.072,'#7a5540',20,10);
  for(let sign of [-1,1]){for(let zz of [-.29,.34]){
   let pos=move([sign*.265,.17,zz]);ringMesh(o,[[-.06,.105,.105],[-.045,.144,.144],[.04,.144,.144],[.063,.108,.108]],pos,angle,dark,'x',24);ringMesh(o,[[-.063,.070,.070],[-.058,.096,.096],[.058,.096,.096],[.065,.070,.070]],pos,angle,steel,'x',24);}
   let pos=move([sign*.12,.26,.45]);sphere(o,...pos,.047,.047,.032,'#f5dba7',12,6);
  }
  let grille=move([0,.205,.54]);sphere(o,...grille,.10,.078,.034,'#22353a',20,10);
 for(let i=-3;i<=3;i++){let p=move([i*.022,.205,.568]);box(o,p[0],p[1]-.039,p[2],.010,.078*(1-Math.abs(i)*.09),.012,'#d5dce0',angle);}
 for(let sign of [-1,1])for(let i=0;i<5;i++){let p=move([sign*.19,.26,.10+i*.045]);box(o,p[0],p[1],p[2],.016,.04,.022,'#5a717b',angle);}
 let screen=move([0,.34,.08]);box(o,screen[0],screen[1],screen[2],.27,.105,.023,'#a3c9dc',angle);

 }else if(id===1){
  // Sombrero de gala con ala ondulada y corona de perfil redondeado.
  const p=[[.083,.36,.32],[.10,.40,.35],[.135,.40,.35],[.16,.34,.30],[.16,.24,.22],[.185,.20,.19],[.26,.195,.18],[.43,.205,.19],[.55,.25,.23],[.62,.245,.225],[.65,.22,.20]];
  ringMesh(o,p,origin,angle,steel,'y',36);
  ringMesh(o,[[.20,.205,.191],[.24,.205,.191],[.27,.203,.189]],origin,angle,dark,'y',36);
  ringMesh(o,[[.272,.205,.191],[.288,.205,.191]],origin,angle,bronze,'y',36);
 }else if(id===2){
  // Bota de exploración, horma curvada y suela gruesa originales.
  ringMesh(o,[[-.34,.11,.15,.23],[-.29,.16,.19,.25],[-.13,.18,.20,.26],[.10,.18,.135,.19],[.28,.17,.10,.17],[.40,.08,.07,.15]],origin,angle,steel,'z',28);
  let heel=move([0,.20,-.18]);ringMesh(o,[[0,.17,.18],[.15,.19,.19],[.38,.16,.16],[.49,.19,.17],[.52,.17,.15]],heel,angle,steel,'y',28);
  let sole=move([0,.10,.03]);ringMesh(o,[[0,.19,.37],[.06,.20,.39],[.09,.17,.35]],sole,angle,dark,'y',32);
 }else{
  // Velero de colección: casco de doble curvatura y vela metálica.
  ringMesh(o,[[-.43,.045,.055,.15],[-.28,.17,.11,.19],[0,.21,.13,.21],[.24,.145,.10,.20],[.43,.035,.05,.22]],origin,angle,steel,'z',28);
  const mast=move([0,.23,-.02]);cylinder(o,mast[0],mast[1],mast[2],.023,.57,bronze,12);
  let pts=[[0,.33,-.03],[0,.78,-.03],[.035,.49,.31],[.025,.35,.35],[-.025,.43,.16]];metalMesh(o,pts,[[0,1,2,4],[0,4,2,3],[4,2,1,0],[3,2,4,0]],origin,angle,steel);
 }
}
const tokenCache=new Map();
function token(o,x,y,z,id,col,angle){let key=id+'|'+col;if(!tokenCache.has(key)){let a=[];buildToken(a,0,0,0,id,col,0);tokenCache.set(key,a);}const origin=[x,y-(id===1?.065:0),z];for(let f of tokenCache.get(key)){o.push({...f,p:f.p.map(v=>add(rotate(v,angle),origin)),center:add(rotate(f.center,angle),origin),normal:rotate(f.normal,angle),metal:f.metal?{rgb:f.metal.rgb,normals:f.metal.normals.map(n=>rotate(n,angle))}:undefined});}}
// Superficie visual biselada: el cuerpo de colisión conserva su caja de seis caras.
function beveledDiceMesh(){let h=Physics.H,b=.029,a=h-b,faces=[];
 const addFace=(p,n=null)=>{let center=p.reduce((a,v)=>add(a,v),[0,0,0]).map(v=>v/p.length);if(dot(cross(sub(p[1],p[0]),sub(p[2],p[0])),center)<0)p=p.slice().reverse();faces.push({p,n});};
 for(let f of Physics.FACES){let axis=f.n.findIndex(v=>v!==0),p=f.ids.map(i=>Physics.V[i].map((v,j)=>Math.sign(v)*(j===axis?h:a)));addFace(p,f.value);}
 for(let axis=0;axis<3;axis++){let j=(axis+1)%3,k=(axis+2)%3;for(let sj of [-1,1])for(let sk of [-1,1])for(let t=0;t<4;t++){let uv=(r,e)=>{let p=[0,0,0];p[axis]=e*a;p[j]=sj*(a+b*Math.cos(r));p[k]=sk*(a+b*Math.sin(r));return p;},r=t*Math.PI/8,r2=(t+1)*Math.PI/8;addFace([uv(r,-1),uv(r,1),uv(r2,1),uv(r2,-1)]);}}
 for(let sx of [-1,1])for(let sy of [-1,1])for(let sz of [-1,1]){let sign=[sx,sy,sz],pts=[0,1,2].map(i=>sign.map((s,j)=>s*(i===j?h:a)));addFace(pts);}
 return faces;
}
const dieMesh=beveledDiceMesh();
class Scene{
 constructor(canvas,tiles,opts={}){
 this.canvas=canvas;this.ctx=canvas.getContext('2d');this.tiles=tiles;this.make=opts.makeCanvas||((w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c;});this.onSelect=opts.onSelect||(()=>{});this.canThrow=opts.canThrow||(()=>false);this.onThrow=opts.onThrow||(()=>{});this.drag=null;this.readyHits=[];this.diceReady=false;this.onSettled=opts.onSettled||(()=>{});this.onFrame=opts.onFrame||(()=>{});this.clock=opts.now||null;this.onMode=opts.onMode||(()=>{});this.colliders=[];this.staticGround=[];this.staticObjects=[];this.base=[];this.shadows=[];this.labels=[];this.hit=[];this.props={};this.state=null;this.selected=0;this.follow=true;this.yaw=.23;this.pitch=.94;this.zoom=36;this.target=[0,0,0];this.goal={yaw:.23,pitch:.94,zoom:36,target:[0,0,0]};this.lastTime=0;this.anim=null;this.effect=null;this.loopId=0;this.animating=false;this.autorun=opts.autorun!==false;this.reduced=opts.reduced||false;this.lastSeq=-1;this.createCity();if(canvas.addEventListener)this.bind();if(this.autorun)this.start();
 }
 createCity(){let b=this.base,g=this.staticGround,o=this.staticObjects,sh=this.shadows;const mat=(k,w,d,r)=>Art.material(this.make,k,w,d,r);
 // El relieve de una isla urbana en tonos arena y turquesa.
 box(b,0,-1.0,0,19.7,.5,19.7,'#3d5756');box(b,0,-.52,0,19.15,.43,19.15,'#8a6039',0,{frontTex:mat('madera',19.15,.43,2.4),sideTex:mat('madera',19.15,.43,2.4)});box(b,0,-.10,0,18.7,.1,18.7,'#e5d4b2');
 ground(g,0,0,13.9,13.9,.012,'#87ab64');
 ground(g,0,0,13.7,13.7,.018,'#79a56b',{tex:mat('cesped',13.7,13.7,1.35)});
 // Paseo interior alrededor de la ciudad, carreteras y banquetas.
 for(let z of [-6.45,6.45]){ground(g,0,z,13.7,.72,.022,'#d7cdb4',{tex:mat('piedra',13.7,.72,1.05)});ground(g,0,z,13.7,.48,.027,'#536d75',{tex:mat('asfalto',13.7,.48,1.2)});for(let x=-6;x<6.5;x+=.64)ground(g,x,z,.28,.028,.031,'#e9d9a7');}
 for(let x of [-6.45,6.45]){ground(g,x,0,.72,12.25,.022,'#d7cdb4',{tex:mat('piedra',.72,12.25,1.05)});ground(g,x,0,.48,12.25,.027,'#536d75',{tex:mat('asfalto',.48,12.25,1.2)});for(let z=-6;z<6.5;z+=.64)ground(g,x,z,.028,.28,.031,'#e9d9a7');}
 ground(g,0,0,13,.84,.024,'#d7cdb4',{tex:mat('piedra',13,.84,1.05)});ground(g,0,0,13,.62,.028,'#536d75',{tex:mat('asfalto',13,.62,1.2)});ground(g,0,0,.84,13,.025,'#d7cdb4',{tex:mat('piedra',.84,13,1.05)});ground(g,0,0,.62,13,.030,'#536d75',{tex:mat('asfalto',.62,13,1.2)});
 for(let i=-6;i<6.5;i+=.55){if(Math.abs(i)>.6){ground(g,i,0,.29,.035,.034,'#f4e6c7');ground(g,0,i,.035,.29,.034,'#f4e6c7');}}
 // Cuatro barrios, patios de baldosas y vegetación.
 for(let a of [-1,1])for(let b of [-1,1]){ground(g,3.3*a,3.3*b,5.45,5.45,.020,'#91b466');ground(g,3.3*a,3.3*b,4.8,4.7,.024,'#adbda0',{tex:mat('piedra',4.8,4.7,1.4)});}
 // Distrito cultural y residencial.
 let buildings=[
 [-4.8,4.55,1.74,1.40,1.10,'market','#f3c9a3'],[-2.15,4.75,1.65,1.35,1.20,'house','#f4dfb5'],[-4.55,2.12,1.83,1.72,1.70,'flat','#dba98b'],[-2.08,2.16,1.4,1.4,2.22,'tower','#9dcdd1'],
 [4.48,4.65,1.74,1.33,1.22,'terminal','#e7c8ad'],[2.05,4.50,1.65,1.72,1.48,'flat','#b9b5d4'],[4.55,2.21,1.66,1.60,2.50,'tower','#80b8bf'],[2.10,2.10,1.45,1.34,1.70,'flat','#e3b688'],
 [-4.62,-4.60,1.76,1.7,2.85,'tower','#a0c1d1'],[-2.15,-4.70,1.55,1.45,3.48,'tower','#b0ccd3'],[-4.50,-2.15,1.75,1.6,1.55,'flat','#e6c48c'],[-2.12,-2.05,1.5,1.35,2.43,'tower','#b5afc9'],
 [4.68,-4.72,1.76,1.55,1.24,'house','#f4dfb5'],[2.12,-4.70,1.50,1.45,2.62,'tower','#9ecac7'],[4.57,-2.1,1.78,1.58,1.45,'flat','#dfad8e']
 ];
 for(let [x,z,w,d,h,kind,c] of buildings){this.colliders.push({min:[x-w/2,.063,z-d/2],max:[x+w/2,h+.08,z+d/2]});
 // Las cubiertas se representan por volúmenes sencillos, alineados con las mallas.
 let roofBox=(xx,zz,ww,dd,lo,hi)=>this.colliders.push({min:[xx-ww/2,lo,zz-dd/2],max:[xx+ww/2,hi,zz+dd/2]});
 if(kind==='tower'){roofBox(x,z,w*.8,d*.8,h+.08,h+.20);roofBox(x,z,w*.39,d*.42,h+.20,h+.40);}
 else if(kind==='terminal'){roofBox(x,z,w+.14,d+.14,h+.08,h+.18);for(let j=0;j<5;j++)roofBox(x+(j-2)*w*.16,z,w*.17,d*.90,h+.18,h+.60-Math.abs(j-2)*.10);}
 else if(kind==='market'||kind==='house'){let rh=kind==='market'?.40:.43;for(let j=0;j<5;j++)roofBox(x,z,(w+.16)*(1-j*.19),d+.16,h+.08+rh*j/5,h+.08+rh*(j+1)/5);}
 else{roofBox(x,z,w+.12,d+.12,h+.08,h+.19);roofBox(x-.26,z+.1,.36,.34,h+.19,h+.34);}
 castShadow(sh,x,z,w,d,h);lineShadow(sh,x+.17,z+.15,w+.3,d+.3,.23);facade(o,x,z,w,d,h,kind,c,this.make);}
 // Jardín con fuente y pérgola.
 ground(g,2.08,-2.03,2.12,2.12,.031,'#8ab879',{tex:mat('cesped',2.12,2.12,1.1)});ground(g,2.08,-2.03,.3,2.12,.034,'#e0d6b3');ground(g,2.08,-2.03,2.12,.30,.034,'#e0d6b3');
 cylinder(o,2.08,.035,-2.03,.68,.13,'#e8d3b5',16);cylinder(o,2.08,.165,-2.03,.58,.027,'#65c5ca',16);cylinder(o,2.08,.18,-2.03,.12,.19,'#eadbc0',10);cylinder(o,2.08,.34,-2.03,.26,.08,'#e7d0ae',12);
 // Medallón cívico en el cruce.
 cylinder(o,0,.035,0,.38,.08,'#e0c293',12);cylinder(o,0,.115,0,.30,.04,'#4c8f91',12);
 cylinder(o,0,.155,0,.08,.27,'#ead6a7',8);sphere(o,0,.47,0,.13,.13,.13,'#f0bf67',8,4);
 // Palmeras y árboles, faroles y pequeños detalles.
 const trees=[[-5.8,3.37],[-3.35,5.55],[-1.05,5.45],[1.06,5.55],[3.36,5.72],[5.82,3.43],[-5.78,1.03],[-3.31,1.02],[3.32,1.04],[5.75,1.03],[-5.8,-3.35],[-3.38,-5.73],[-1.04,-5.5],[1.04,-5.55],[3.38,-5.7],[5.78,-3.33],[-5.75,-1.05],[-3.35,-1],[3.48,-1.08],[5.8,-1.05],[1.3,-1.36],[2.9,-2.75],[-1.02,3.44],[1,3.43]];
 trees.forEach(([x,z],i)=>{lineShadow(sh,x,z,.48,.46,.12);tree(o,x,z,.78+(i%3)*.13,i%4===0);});
 // Pasos peatonales ilustrados sobre el cruce y bancos del parque.
 for(let j=0;j<5;j++){let d=-.26+j*.13;for(let z of [-.57,.57])ground(g,d,z,.07,.30,.039,'#e9e5d6');for(let x of [-.57,.57])ground(g,x,d,.30,.07,.039,'#e9e5d6');}
 for(let x of [1.32,2.86]){box(o,x,.09,-2.03,.13,.08,.42,'#b38359');box(o,x,.04,-2.18,.15,.09,.05,'#607d75');box(o,x,.04,-1.88,.15,.09,.05,'#607d75');}
 for(let x of [-5.9,-.65,.65,5.9])for(let z of [-5.9,-.65,.65,5.9])if(Math.abs(x)>.7||Math.abs(z)>.7)lamp(o,x,z);
 for(let s of [-1,1]){for(let i=0;i<4;i++){let x=s*(3.45+i*.19);box(o,x,.075,s*3.4,.12,.10,.55,'#bd9873');} }
 // Etiquetas de rutas y casillas originales, con geometría elevada.
 for(let tile of this.tiles){let [x,z]=loc(tile.id),a=orient(tile.id);ground(g,x,z,1.965,1.965,.05,'#c7be9f');ground(g,x,z,1.88,1.88,.054,'#f6efd8');let texture=this.tileTexture(tile);ground(g,x,z,1.84,1.84,.056,'#f6efd8',{tex:texture,angle:a,hit:tile.id});this.labels.push({id:tile.id,x,z,a,texture});}
 // Marcas costeras para dar profundidad a la isla.
 for(let i=0;i<12;i++){let a=i*TAU/12,x=9.25*Math.sin(a),z=9.25*Math.cos(a);if(Math.abs(x)<8.9&&Math.abs(z)<8.9)continue;}
 }
 tileTexture(t){const c=this.make(320,320),g=c.getContext('2d'),col=palette[t.group]||({start:'#2b8c77',rest:'#779d77',card:'#bb913d',tax:'#a67254',hub:'#49677a',service:'#427d95',detain:'#a95047'}[t.type]||'#88a6a3'),key=Art.tile(t);
 let bg=g.createLinearGradient(0,0,320,320);bg.addColorStop(0,'#fffaf0');bg.addColorStop(1,'#e6dec8');g.fillStyle=bg;g.fillRect(0,0,320,320);let paper=Art.material(this.make,'papel',1.84,1.84,1.84);if(paper){g.globalAlpha=.28;g.drawImage(paper,0,0,320,320);g.globalAlpha=1;}g.strokeStyle='#b7ab91';g.lineWidth=3;g.strokeRect(3,3,314,314);
 g.fillStyle=col;g.fillRect(8,8,304,key?27:45);g.fillStyle='#fff9e9';g.fillRect(9,9,302,2);
 g.fillStyle='#142a31';g.textAlign='center';g.font='bold '+(key?'25':'29')+'px Arial';let lines=[],line='';for(let w of t.name.toUpperCase().split(' ')){let n=line?line+' '+w:w;if(g.measureText(n).width>286&&line){lines.push(line);line=w;}else line=n;}if(line)lines.push(line);
 let start=key?65:91;lines.slice(0,3).forEach((l,i)=>g.fillText(l,160,start+i*29));
 if(key){let iy=lines.length>2?133:lines.length===2?102:78,price=t.price||t.fee||t.type==='start';Art.draw(g,key,41,iy,238,price?236-iy:310-iy);}
 g.font='bold 32px Arial';g.fillStyle='#182d34';let value=t.price?'$'+t.price:t.fee?'$'+t.fee:t.type==='start'?'+$200':'';g.fillText(value,160,294);
 return c;
 }
 refreshArt(){this.staticGround=[];this.staticObjects=[];this.shadows=[];this.base=[];this.labels=[];this.colliders=[];this.createCity();}
 heldTime(t=this.lastTime){return this.drag?Math.max(0,t-(this.drag.started??t))*(this.reduced?.42:1):0;}
 readyPoses(t=this.lastTime){if(!this.state||this.animating||!(this.state.phase==='roll'||(this.state.phase==='manage'&&this.state.extra)))return null;let tile=this.state.players[this.state.current].pos,coords=Gesture.centers(tile,this.drag?.origin);return coords.map(([x,z],i)=>[x,this.drag?.origin?0.94:.46,z,...Gesture.grabQuaternion(this.heldTime(t),i)]);}
 worldAt(x,y,cam=this.cam(),height=.94){let d=add(cam.f,add(mul(cam.r,(x-this.width*.5)/cam.focal),mul(cam.u,(this.height*.40-y)/cam.focal)));if(Math.abs(d[1])<.00001)return null;let t=(height-cam.p[1])/d[1];if(t<0)return null;let p=add(cam.p,mul(d,t));return [p[0],p[2]];}
 bind(){let c=this.canvas,down=null,moved=false;const xy=e=>{let r=c.getBoundingClientRect();return [(e.clientX-r.left)*this.width/r.width,(e.clientY-r.top)*this.height/r.height];};
 const overDie=(x,y)=>this.readyHits.some(h=>x>=h[0]&&x<=h[2]&&y>=h[1]&&y<=h[3]);
 const release=e=>{if(this.drag&&this.drag.pointer===e.pointerId){let a=this.drag,heldMs=this.heldTime();this.drag=null;if(c.style)c.style.cursor='grab';if(this.canThrow()){let result=Gesture.fromGesture(a.samples,a.tile,a.origin);this.onThrow({...result,heldMs});}down=null;return true;}return false;};
 c.addEventListener('pointerdown',e=>{if(e.button!==undefined&&e.button!==0)return;const [x,y]=xy(e);if(this.canThrow()&&overDie(x,y)){e.preventDefault();let tile=this.state.players[this.state.current].pos,origin=Gesture.clampOrigin(null,tile),world=this.worldAt(x,y);if(!world)return;this.drag={pointer:e.pointerId,tile,origin,started:this.lastTime,off:[origin[0]-world[0],origin[1]-world[1]],samples:[{x:origin[0],z:origin[1],t:e.timeStamp}]};this.goal={yaw:this.yaw,pitch:this.pitch,zoom:this.zoom,target:this.target.slice()};if(c.style)c.style.cursor='grabbing';c.setPointerCapture?.(e.pointerId);return;}down={x:e.clientX,y:e.clientY,pointer:e.pointerId};moved=false;c.setPointerCapture?.(e.pointerId);});
 c.addEventListener('pointermove',e=>{const [x,y]=xy(e);if(this.drag){if(this.drag.pointer!==e.pointerId)return;e.preventDefault();let world=this.worldAt(x,y);if(world){let a=this.drag,origin=Gesture.clampOrigin([world[0]+a.off[0],world[1]+a.off[1]],a.tile);a.origin=origin;a.samples.push({x:origin[0],z:origin[1],t:e.timeStamp});if(a.samples.length>40)a.samples.shift();}return;}if(!down){if(c.style)c.style.cursor=this.canThrow()&&overDie(x,y)?'grab':'default';return;}if(down.pointer!==e.pointerId)return;let dx=e.clientX-down.x,dy=e.clientY-down.y;if(Math.abs(dx)+Math.abs(dy)>2){moved=true;this.setFollow(false);this.goal.yaw-=dx*.007;this.goal.pitch=clamp(this.goal.pitch+dy*.005,.43,1.42);}down={x:e.clientX,y:e.clientY,pointer:e.pointerId};});
 c.addEventListener('pointerup',e=>{if(release(e))return;if(!moved&&down&&down.pointer===e.pointerId){let [x,y]=xy(e);let hit=this.hit.find(h=>inside(x,y,h.p));if(hit){this.selected=hit.id;this.onSelect(hit.id);}}down=null;});
 const cancel=()=>{this.drag=null;down=null;if(c.style)c.style.cursor='default';};c.addEventListener('pointercancel',cancel);c.addEventListener('lostpointercapture',cancel);
 c.addEventListener('wheel',e=>{e.preventDefault();if(!this.drag)this.zoomBy(e.deltaY>0?1.12:.89);},{passive:false});
 c.addEventListener('keydown',e=>{if(e.key===' '&&this.canThrow()){e.preventDefault();this.onThrow({});}else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();this.orbit(e.key==='ArrowLeft'?-1:1);}else if(e.key==='+'||e.key==='-'){e.preventDefault();this.zoomBy(e.key==='+'?.85:1.15);}});
 }
 setFollow(v){this.follow=v;this.onMode(v?'seguir':'libre');}
 orbit(d){this.setFollow(false);this.goal.yaw+=d*Math.PI/5;}
 zoomBy(f){this.setFollow(false);this.goal.zoom=clamp(this.goal.zoom*f,9,49);}
 panorama(){this.setFollow(false);this.goal={yaw:.23,pitch:.94,zoom:36,target:[0,0,0]};this.onMode('panorama');}
 focusTile(id,close=true){let [x,z]=loc(id);let yaw=Math.atan2(x,z);this.goal={yaw:this.yaw+Math.atan2(Math.sin(yaw-this.yaw),Math.cos(yaw-this.yaw)),pitch:close?.58:.94,zoom:close?11.8:36,target:close?[x*.91,.18,z*.91]:[0,0,0]};}
 followTurn(){this.setFollow(true);if(this.state)this.focusTile(this.state.players[this.state.current].pos,true);}
 overviewFollow(){this.setFollow(true);this.goal={yaw:.23,pitch:.94,zoom:36,target:[0,0,0]};}
 collisionBoxes(state){let boxes=this.colliders.slice();for(let i=0;i<state.assets.length;i++){let a=state.assets[i];if(!a?.level)continue;let [x,z]=loc(i),iv=inward(i),n=a.level===5?1:a.level;for(let j=0;j<n;j++){let d=(j-(n-1)/2)*.35,xx=x+iv[0]*1.14+(iv[1]!==0?d:0),zz=z+iv[1]*1.14+(iv[0]!==0?d:0),half=a.level===5?.24:.16;boxes.push({min:[xx-half,.04,zz-half],max:[xx+half,a.level===5?1.14:.52,zz+half]});}}return boxes;}
 setSelected(id){this.selected=id;}
 reset(state){this.drag=null;this.readyHits=[];this.state=null;this.anim=null;this.effect=null;this.animating=false;this.lastSeq=-1;this.selected=0;this.yaw=.23;this.pitch=.94;this.zoom=36;this.target=[0,0,0];this.overviewFollow();if(state)this.update(state,state.players[state.current].pos);}
 update(s,selected){let old=this.state;this.selected=selected;this.state=s;if(!old||old.id!==s.id){this.lastSeq=s.seq;this.anim=null;this.animating=false;return;}if(s.seq===this.lastSeq)return;this.drag=null;this.anim=null;this.animating=false;this.lastSeq=s.seq;
 let roll=s.lastRoll?.seq===s.seq,actor=roll?s.lastRoll.id:null,moving=s.players.find(p=>old.players[p.id]?.pos!==p.pos);
 if(roll||moving){let p=moving||s.players[actor],from=old.players[p.id].pos,to=p.pos,d=(to-from+32)%32,steps=d>0&&d<=12&&!p.detained?Array.from({length:d+1},(_,i)=>(from+i)%32):[from,to];if(s.lastPathSeq===s.seq&&Array.isArray(s.lastPath)&&s.lastPath.length){steps=[from];for(let seg of s.lastPath.filter(x=>x.id===p.id)){let dist=(seg.to-seg.from+32)%32;if(seg.kind==='walk'&&dist<=12){for(let k=1;k<=dist;k++)steps.push((seg.from+k)%32);}else if(steps.at(-1)!==seg.to){steps.push(seg.to);}}if(steps.length===1)steps.push(to);}let now=this.clock?this.clock():(this.lastTime||0),physics=roll?s.lastRoll.physics:null,rollMs=roll?(physics?physics.duration+1400:(this.reduced?2200:3300)):0,travelMs=moving?(this.reduced?700:Math.min(3200,steps.length*285)):0,duration=rollMs+travelMs;this.anim={start:now,duration,roll,rollMs,physics,player:p.id,steps,from,to};this.animating=duration>0;if(physics)this.setFollow(true);if(this.follow){this.focusTile(from,true);if(physics){this.goal.pitch=1.08;this.goal.zoom=7.9;this.goal.target=[...loc(from).slice(0,1),.5,loc(from)[1]];}}}
 for(let i=0;i<s.assets.length;i++){let a=s.assets[i],b=old.assets[i];if(a&&b&&(a.owner!==null&&a.owner!==b.owner||a.level>b.level)){this.effect={tile:i,start:this.clock?this.clock():(this.lastTime||0),color:s.players[a.owner]?.color||'#f6ce7d',level:a.level};if(this.follow)this.focusTile(i,true);break;}}
 if(!roll&&!moving&&s.current!==old.current&&this.follow)this.focusTile(s.players[s.current].pos,true);
 }
 // La reproducción es sólo visual: recibir un estado más reciente puede saltar el recorrido.
 catchUp(s,selected=this.selected){this.state=s;this.selected=selected;this.lastSeq=s.seq;this.anim=null;this.animating=false;this.drag=null;this.readyHits=[];this.effect=null;if(this.follow)this.focusTile(s.players[s.current].pos,true);}
 settleAnimation(){if(!this.anim&&!this.animating)return false;let a=this.anim;this.anim=null;this.animating=false;if(this.follow&&a)this.focusTile(a.to,true);this.onSettled();return true;}
 start(){if(this.loopId)return;const loop=t=>{this.loopId=requestAnimationFrame(loop);if(this.canvas.clientWidth!==0&&this.canvas.clientHeight!==0&&(!this.lastTime||t-this.lastTime>=27))this.frame(t);};this.loopId=requestAnimationFrame(loop);}
 stop(){if(this.loopId&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(this.loopId);this.loopId=0;}
 resize(){let c=this.canvas,dpr=typeof devicePixelRatio==='number'?Math.min(devicePixelRatio,1.6):1;let w=c.clientWidth?Math.round(c.clientWidth*dpr):c.width,h=c.clientHeight?Math.round(c.clientHeight*dpr):c.height;if(w!==c.width||h!==c.height){c.width=w;c.height=h;}this.width=w;this.height=h;}
 cam(){let cp=Math.cos(this.pitch),p=add(this.target,[Math.sin(this.yaw)*cp*this.zoom,Math.sin(this.pitch)*this.zoom,Math.cos(this.yaw)*cp*this.zoom]);let f=norm(sub(this.target,p)),r=norm(cross(f,[0,1,0])),u=cross(r,f);const focal=Math.min(this.width,this.height)*(this.width<this.height?1.73:1.47);return {p,f,r,u,focal};}
 project(v,cam){let d=sub(v,cam.p),z=dot(d,cam.f);if(z<.15)return null;let k=cam.focal/z;return [this.width*.5+dot(d,cam.r)*k,this.height*.40-dot(d,cam.u)*k,z];}
 drawFace(f,cam){let points=f.p.map(v=>this.project(v,cam));if(points.some(p=>!p))return;let g=this.ctx;g.beginPath();g.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)g.lineTo(points[i][0],points[i][1]);g.closePath();let metalColor=null;if(f.metal){let v=norm(sub(cam.p,f.center)),colors=f.metal.normals.map(n=>metalLight(n,v,f.metal.rgb)),light=colors.map(c=>c[0]+c[1]+c[2]),lo=light.indexOf(Math.min(...light)),hi=light.indexOf(Math.max(...light)),css=a=>'rgb('+a.join(',')+')';metalColor=css(colors.reduce((a,c)=>add(a,c),[0,0,0]).map(x=>Math.round(x/colors.length)));if(light[hi]-light[lo]>9&&lo!==hi&&Math.hypot(points[lo][0]-points[hi][0],points[lo][1]-points[hi][1])>.7){let h=g.createLinearGradient(points[lo][0],points[lo][1],points[hi][0],points[hi][1]);h.addColorStop(0,css(colors[lo]));h.addColorStop(1,css(colors[hi]));g.fillStyle=h;}else g.fillStyle=metalColor;}else g.fillStyle=f.c;g.fill();if(metalColor){g.strokeStyle=metalColor;g.lineWidth=.45;g.stroke();}if(f.tex){let c=f.tex,a=points[0],b=points[1],e=points[2],d=points[3];const tri=(p,q,r,A,B,C,D,E,F)=>{g.save();g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.lineTo(r[0],r[1]);g.closePath();g.clip();g.transform(A,B,C,D,E,F);g.drawImage(c,0,0);g.restore();};tri(a,b,d,(b[0]-a[0])/c.width,(b[1]-a[1])/c.width,(d[0]-a[0])/c.height,(d[1]-a[1])/c.height,a[0],a[1]);tri(e,d,b,(e[0]-d[0])/c.width,(e[1]-d[1])/c.width,(e[0]-b[0])/c.height,(e[1]-b[1])/c.height,d[0]+b[0]-e[0],d[1]+b[1]-e[1]);}if(f.tex&&!f.flat){let intensity=Math.max(0,dot(f.normal,sun));g.beginPath();g.moveTo(points[0][0],points[0][1]);for(let j=1;j<points.length;j++)g.lineTo(points[j][0],points[j][1]);g.closePath();g.fillStyle='rgba(20,32,41,'+(.27*(1-intensity))+')';g.fill();}if(f.stroke){g.strokeStyle=f.stroke;g.lineWidth=.7;g.stroke();}if(f.hit!==undefined)this.hit.push({id:f.hit,p:points});}
 drawObjects(list,cam){let arr=[];for(let f of list){let center=f.center;if(!f.flat&&dot(f.normal,sub(cam.p,center))<=0)continue;let depth=dot(sub(center,cam.p),cam.f);if(depth>.2)arr.push([depth,f]);}arr.sort((a,b)=>b[0]-a[0]);for(let [,f]of arr)this.drawFace(f,cam);}
 backdrop(t){let g=this.ctx,w=this.width,h=this.height;let grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#9ec8de');grad.addColorStop(.40,'#7caaa9');grad.addColorStop(1,'#28576c');g.fillStyle=grad;g.fillRect(0,0,w,h);let glow=g.createRadialGradient(w*.32,h*.16,0,w*.32,h*.16,w*.8);glow.addColorStop(0,'rgba(255,224,171,.72)');glow.addColorStop(1,'rgba(255,246,211,0)');g.fillStyle=glow;g.fillRect(0,0,w,h);
 let halo=g.createRadialGradient(w*.49,h*.64,0,w*.49,h*.64,Math.min(w,h)*.57);halo.addColorStop(0,'rgba(20,73,78,.22)');halo.addColorStop(1,'rgba(20,73,78,0)');g.fillStyle=halo;g.fillRect(0,0,w,h);
 // Reflejos de la superficie alrededor de la isla.
 g.strokeStyle='rgba(221,249,232,.23)';g.lineWidth=1.2;for(let i=0;i<36;i++){let x=((i*91.23+t*.007)%w),y=(i*49.3%h);g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+24,y+Math.sin(i+t*.0006)*4,x+47+(i%3)*12,y);g.stroke();}
 }
 dynamic(t){let o=[],sh=[],g=[],s=this.state,sec=this.reduced?0:t/1000; // tránsito alrededor del centro
 for(let i=0;i<5;i++){let phase=(sec*(.48+i*.038)+i*9.7)%50.4,side=Math.floor(phase/12.6),q=phase%12.6-6.3,x,z,a;if(side===0){x=q;z=6.43;a=Math.PI/2;}if(side===1){x=6.43;z=-q;a=0;}if(side===2){x=-q;z=-6.43;a=-Math.PI/2;}if(side===3){x=-6.43;z=q;a=Math.PI;}lineShadow(sh,x,z,.34,.55,.12);car(o,x,.05,z,a,['#eac073','#e7d7b5','#6ba8bb','#d77b70','#f1eee0'][i],.55);}
 // Pequeños vehículos en las avenidas interiores.
 for(let i=0;i<2;i++){let q=((sec*.62+i*5.5)%11.6)-5.8,x=i===0?q:-.17,z=i===0?.18:q;car(o,x,.04,z,i===0?Math.PI/2:0,i===0?'#f2e6c9':'#d98b77',.48);}
 // Peatones pequeños que recorren las aceras.
 for(let i=0;i<6;i++){let ph=((sec*.22+i*1.79)%9.5)-4.75,x=i%2===0?ph:(i%3===0?-5.85:5.85),z=i%2===0?(i%3===0?-5.86:5.86):ph,step=Math.sin(sec*8+i)*.028;
 cylinder(o,x,.20,z,.055,.12,['#e5c17a','#7cb2ad','#b184a7','#dc9782'][i%4],6);
 sphere(o,x,.36,z,.055,.063,.055,'#dfbb91',6,3);
 box(o,x-.028,.07,z+step,.036,.14,.036,'#405d65');box(o,x+.028,.07,z-step,.036,.14,.036,'#405d65');
 }
 // Agua en movimiento.
 for(let i=0;i<9;i++){let a=i*TAU/9,ph=(sec*.75+i*.17)%1,r=.06+ph*.41,y=.43+Math.sin(ph*Math.PI)*.54;sphere(o,2.08+Math.cos(a)*r,y,-2.03+Math.sin(a)*r,.036,.046,.036,'#b7f5eb',5,3);}
 // Aerostato turístico original, con balanceo.
 let bx=-4.6+Math.sin(sec*.19)*2.0,bz=-4.8+Math.cos(sec*.17)*1.45,by=4.8+Math.sin(sec*.8)*.13;sphere(o,bx,by,bz,.62,.80,.62,'#eaa95d',10,6);sphere(o,bx+.20,by+.05,bz,.38,.74,.59,'#e1c58a',9,5);box(o,bx,by-.96,bz,.24,.20,.24,'#b27f58');for(let dx of [-1,1])box(o,bx+dx*.09,by-.83,bz,.02,.21,.02,'#786d58');
 if(s){
 for(let i=0;i<s.assets.length;i++){let a=s.assets[i];if(!a||a.owner===null)continue;let [x,z]=loc(i),iv=inward(i),col=s.players[a.owner].color;let xx=x+iv[0]*.82,zz=z+iv[1]*.82;ground(g,x,z,1.85,1.85,.060,'rgba(255,255,255,0)',{stroke:col});ground(g,xx,zz,iv[0]!==0?.18:1.65,iv[1]!==0?.18:1.65,.062,col);
 // Los modelos de mejoras crecen en la orilla interior de cada propiedad.
 if(a.level){let buildX=x+iv[0]*1.14,buildZ=z+iv[1]*1.14;let n=a.level===5?1:a.level;for(let j=0;j<n;j++){let d=(j-(n-1)/2)*.35,px=buildX+(iv[1]!==0?d:0),pz=buildZ+(iv[0]!==0?d:0);let grow=this.effect?.tile===i?clamp((t-this.effect.start)/470,.12,1):1;
 box(o,px,.04,pz,a.level===5?.48:.28,(a.level===5?.98:.31)*grow,a.level===5?.48:.30,col);if(a.level!==5)roof(o,px,.04+.31*grow,pz,.32,.17*grow,.35,'#fff0c5');else box(o,px,.04+.98*grow,pz,.37,.12,.37,'#fff0c5');}}
 else {cylinder(o,xx,.08,zz,.027,.42,'#e9d5a9',6);let dx=iv[1]*.28,dz=-iv[0]*.28;face(o,[[xx,.46,zz],[xx+dx,.46,zz+dz],[xx+dx,.28,zz+dz],[xx,.28,zz]],col,{flat:true});}}
 let current=s.players[s.current];for(let p of s.players){if(p.out)continue;let [x,z]=loc(p.pos),hop=0,a=this.anim;if(a&&a.player===p.id&&t<a.start+a.duration){let elapsed=t-a.start-a.rollMs;if(elapsed<=0){[x,z]=loc(a.from);}else{let frac=clamp(elapsed/Math.max(1,a.duration-a.rollMs),0,1)*(a.steps.length-1),i=Math.min(a.steps.length-2,Math.floor(frac)),v=frac-i,q=loc(a.steps[i]),r=loc(a.steps[i+1]);x=lerp(q[0],r[0],smooth(v));z=lerp(q[1],r[1],smooth(v));hop=this.reduced?0:Math.sin(v*Math.PI)*.38;if(this.follow&&elapsed>100){this.goal.zoom=11.8;this.goal.pitch=.60;let yaw=Math.atan2(x,z);this.goal.yaw=this.yaw+Math.atan2(Math.sin(yaw-this.yaw),Math.cos(yaw-this.yaw));this.goal.target=[x*.91,.18,z*.91];}}}
 let offsets=[[-.36,-.31],[.36,-.31],[-.36,.31],[.36,.31]],off=offsets[p.id];x+=off[0];z+=off[1];lineShadow(sh,x,z,.65,.60,.28);token(o,x,.068+hop,z,p.id,p.color,orient(p.pos));if(p.id===current.id){let pulse=.38+Math.sin(sec*4)*.05;ground(g,x,z,pulse*2,pulse*2,.066,'rgba(255,202,105,.22)');}}
 // Dados de seis caras en el mismo mundo que los edificios y las fichas.
 if(this.anim?.physics&&t-this.anim.start<this.anim.rollMs){
   let poses=Physics.sample(this.anim.physics,t-this.anim.start);
   for(let a of poses)this.renderDie(o,sh,a);
   if(this.follow){let a=poses[0],b=poses[1],dist=Math.hypot(a[0]-b[0],a[2]-b[2]);this.goal.target=[(a[0]+b[0])/2,Math.max(.25,(a[1]+b[1])/2-.15),(a[2]+b[2])/2];this.goal.pitch=1.25;this.goal.zoom=clamp(5.6+dist*.95,7.0,15);}
 }
 // Dados disponibles en el tablero también antes de lanzar.
 let ready=this.readyPoses(t);if(ready){for(let a of ready)this.renderDie(o,sh,a);}
 // Ficha seleccionada: contorno luminoso.
 let [sx,sz]=loc(this.selected);ground(g,sx,sz,1.91,1.91,.064,'rgba(255,209,105,.10)',{stroke:'#fff2b0'});
 if(this.effect&&t-this.effect.start<1800){let elapsed=(t-this.effect.start)/1800,[x,z]=loc(this.effect.tile);for(let j=0;j<20;j++){let a=j*TAU/20,r=elapsed*(.7+j%3*.33),y=.35+Math.sin(elapsed*Math.PI)*1.8+(j%4)*.20;box(o,x+Math.cos(a)*r,y,z+Math.sin(a)*r,.075,.1,.075,['#ecc36f','#fff1bc',this.effect.color,'#87d7c5'][j%4],sec+j);}}
 }
 return {o,sh,g};
 }
 renderDie(o,sh,a){const [x,y,z]=a,q=a.slice(3);lineShadow(sh,x,z,.74,.74,.25);for(let f of dieMesh){let points=f.p.map(v=>add(Physics.rotate(q,v),[x,y,z]));if(f.n)face(o,points,'#fff4df',{tex:this.dieTexture(f.n)});else{let n=norm(cross(sub(points[1],points[0]),sub(points[2],points[0])));face(o,points,shade('#eee4d0',.76+.24*Math.max(0,dot(n,sun))),{unlit:true});}}}
 die(o,x,y,z,n,ax,az){let r=.41,vs=[[-r,-r,-r],[r,-r,-r],[r,-r,r],[-r,-r,r],[-r,r,-r],[r,r,-r],[r,r,r],[-r,r,r]],rot=v=>{let [a,b,c]=v;let q=b*Math.cos(ax)-c*Math.sin(ax),k=b*Math.sin(ax)+c*Math.cos(ax);return [x+a*Math.cos(az)-q*Math.sin(az),y+a*Math.sin(az)+q*Math.cos(az),z+k];},sides=[[4,7,6,5],[3,2,6,7],[1,0,4,5],[2,1,5,6],[0,3,7,4],[0,1,2,3]],other=[1,2,3,4,5,6].filter(k=>k!==n&&k!==7-n),front=other[0],right=other.find(k=>k!==front&&k!==7-front),nums=[n,front,7-front,right,7-right,7-n];for(let j=0;j<sides.length;j++){let pts=sides[j].map(i=>vs[i]);let tex=this.dieTexture(nums[j]);face(o,pts.map(rot),'#fff0d1',{tex});}}
 dieTexture(n){if(!this.props['d'+n]){let c=this.make(192,192),g=c.getContext('2d'),grad=g.createLinearGradient(0,0,192,192);grad.addColorStop(0,'#fffef5');grad.addColorStop(.48,'#f8f1df');grad.addColorStop(1,'#b6ab96');g.fillStyle=grad;g.fillRect(0,0,192,192);g.strokeStyle='#d7cbb2';g.lineWidth=4;g.strokeRect(3,3,186,186);
 let map={1:[[.5,.5]],2:[[.28,.28],[.72,.72]],3:[[.28,.28],[.5,.5],[.72,.72]],4:[[.28,.28],[.72,.28],[.28,.72],[.72,.72]],5:[[.28,.28],[.72,.28],[.5,.5],[.28,.72],[.72,.72]],6:[[.28,.25],[.28,.5],[.28,.75],[.72,.25],[.72,.5],[.72,.75]]};
 for(let [a,b] of map[n]||map[1]){let x=a*192,y=b*192,r=14,well=g.createRadialGradient(x-3,y-4,1,x,y,r);well.addColorStop(0,'#4c6065');well.addColorStop(.65,'#121e24');well.addColorStop(1,'#02060b');g.fillStyle=well;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();}this.props['d'+n]=c;}return this.props['d'+n];}
 frame(t){this.resize();if(!this.width||!this.height)return;let dt=this.lastTime?Math.min(60,t-this.lastTime):17;this.lastTime=t;let k=this.reduced?1:1-Math.pow(.001,dt/1000);this.yaw=lerp(this.yaw,this.goal.yaw,k);this.pitch=lerp(this.pitch,this.goal.pitch,k);this.zoom=lerp(this.zoom,this.goal.zoom,k);this.target=this.target.map((v,i)=>lerp(v,this.goal.target[i],k));
 let cam=this.cam(),d=this.dynamic(t);this.backdrop(this.reduced?0:t);this.hit=[];this.drawObjects(this.base,cam);for(let f of this.staticGround)this.drawFace(f,cam);for(let f of this.shadows)this.drawFace(f,cam);for(let f of d.sh)this.drawFace(f,cam);for(let f of d.g)this.drawFace(f,cam);this.drawObjects([...this.staticObjects,...d.o],cam);
 this.readyHits=[];let ready=this.readyPoses(t);if(ready&&this.canThrow()){for(let a of ready){let pts=Physics.V.map(v=>this.project(add(Physics.rotate(a.slice(3),v),a.slice(0,3)),cam)).filter(Boolean);if(pts.length){let px=pts.map(v=>v[0]),py=pts.map(v=>v[1]),pad=Math.max(8,this.width/100),x0=Math.min(...px),x1=Math.max(...px),y0=Math.min(...py),y1=Math.max(...py);this.readyHits.push([x0-pad,y0-pad,x1+pad,y1+pad]);}}}

 this.onFrame(this.anim,t);if(this.anim&&t>=this.anim.start+this.anim.duration)this.settleAnimation();
 if(this.effect&&t-this.effect.start>=1800)this.effect=null;
 }
}
function inside(x,y,p){let yes=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;}
function portrait(canvas,id){let s=Object.create(Scene.prototype);s.canvas=canvas;s.ctx=canvas.getContext('2d');s.width=canvas.width;s.height=canvas.height;s.yaw=.70;s.pitch=.55;s.zoom=1.9;s.target=[0,.36,0];const g=s.ctx;g.fillStyle='#f5eddb';g.fillRect(0,0,s.width,s.height);let faces=[];token(faces,0,0,0,id,'#ad96ec',.1);s.drawObjects(faces,s.cam());return canvas;}
return {Scene,loc,palette,portrait};
});
