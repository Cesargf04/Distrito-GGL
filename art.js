/* Ilustraciones originales de las casillas. Carga local, compatible con GitHub Pages. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DistritoArt=api;})(globalThis,function(){
'use strict';
const keys=['banco','tren','energia','agua','carcel','visita','salida','evento','parque','auto','sombrero','dados','asfalto','cesped','piedra','madera','tejas','estuco','agua-textura','papel'],images={},materials=new Map();
function tile(t){if(t.id===8)return 'visita';if(t.type==='start')return 'salida';if(t.type==='tax')return 'banco';if(t.type==='hub')return 'tren';if(t.type==='service')return t.id===12?'energia':'agua';if(t.type==='detain')return 'carcel';if(t.type==='rest')return 'parque';if(t.type==='card')return 'evento';return null;}
const url=key=>'assets/'+key+'.webp';
function load(){if(typeof Image==='undefined')return Promise.resolve();return Promise.all(keys.map(k=>new Promise(resolve=>{const im=new Image();im.onload=()=>{images[k]=im;resolve();};im.onerror=resolve;im.src=url(k);})));}
// Vista de emergencia: ilustración Canvas original sin depender de tipografías ni emojis.
function fallback(g,k,x,y,w,h){g.save();g.transform(w/100,0,0,h/100,x,y);g.fillStyle='#f4efdf';g.fillRect(0,0,100,100);const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);},disk=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();},poly=(p,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(...p[0]);for(let a of p.slice(1))g.lineTo(...a);g.closePath();g.fill();};
 if(k==='banco'){poly([[8,35],[50,12],[92,35]],'#8d7851');rect(12,35,76,7,'#57696b');for(let i of [19,36,53,70])rect(i,42,10,34,'#b3a17e');rect(10,76,80,8,'#7c6e58');}
 else if(k==='tren'){rect(12,43,62,24,'#385e72');rect(58,32,24,35,'#527c89');rect(62,37,14,14,'#b6d8dd');rect(22,27,10,18,'#876d4d');for(let i of [24,48,72])disk(i,71,9,'#303943');rect(8,83,85,3,'#7f7768');}
 else if(k==='energia'){disk(50,38,21,'#e5b853');rect(40,56,20,13,'#aa8e56');rect(42,69,16,6,'#6b6b68');for(let i=0;i<8;i++){let a=i*Math.PI/4;disk(50+31*Math.cos(a),38+31*Math.sin(a),2,'#ba9454');}}
 else if(k==='agua'){rect(24,25,53,29,'#6999aa');rect(30,53,7,30,'#687e85');rect(64,53,7,30,'#687e85');poly([[50,58],[37,73],[50,85],[63,73]],'#459bc0');}
 else if(k==='carcel'||k==='visita'){rect(18,27,64,51,'#a9a29a');rect(30,35,40,43,'#37474e');for(let i of [36,47,58])rect(i,35,4,43,'#c4ccd1');if(k==='visita'){disk(21,44,6,'#d8a17b');rect(16,51,10,20,'#407d81');disk(81,44,6,'#d8a17b');rect(76,51,10,20,'#ad7653');}}
 else if(k==='salida'){rect(18,26,9,51,'#6e8377');rect(73,26,9,51,'#6e8377');poly([[31,44],[53,44],[53,34],[76,50],[53,66],[53,56],[31,56]],'#258466');}
 else if(k==='evento'){rect(26,19,43,59,'#9b7850');rect(33,25,43,59,'#dfb977');disk(54,55,13,'#466f76');poly([[54,40],[58,55],[54,70],[50,55]],'#f4e9ca');}
 else if(k==='parque'){disk(25,35,17,'#5b9459');disk(72,35,20,'#41884e');rect(22,50,5,28,'#796249');rect(69,51,6,28,'#796249');disk(50,75,16,'#72c0c4');}
 else {rect(25,25,50,50,'#c9c9c0');}
 g.restore();}
function draw(g,key,x,y,w,h){if(images[key]){const im=images[key],r=Math.min(w/im.width,h/im.height),iw=im.width*r,ih=im.height*r;g.drawImage(im,x+(w-iw)/2,y+(h-ih)/2,iw,ih);}else fallback(g,key,x,y,w,h);}
function material(make,key,w=1,d=1,repeat=1){if(!images[key])return undefined;let tag=[key,w,d,repeat].join('|');if(materials.has(tag))return materials.get(tag);let W=Math.max(48,Math.min(1536,Math.round(w*130))),H=Math.max(48,Math.min(1536,Math.round(d*130))),c=make(W,H),g=c.getContext('2d'),im=images[key],nx=Math.max(1,Math.round(w/repeat)),ny=Math.max(1,Math.round(d/repeat));for(let x=0;x<nx;x++)for(let y=0;y<ny;y++)g.drawImage(im,x*W/nx,y*H/ny,W/nx+.25,H/ny+.25);materials.set(tag,c);return c;}
return {tile,url,load,draw,material,keys};
});
