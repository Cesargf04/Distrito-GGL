/* Secuencia de dados: reloj propio, resultado real del motor de reglas y cubos HTML 3D.
   La cámara y la geometría de la ciudad no pueden ocultar los dados. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DistritoCinema=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const ORIENT={1:[0,0],6:[0,180],3:[0,-90],4:[0,90],2:[-90,0],5:[90,0]};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const smooth=v=>v*v*(3-2*v);
function stage(anim,time,reduced=false){
 if(!anim)return {type:'idle',progress:1};
 const elapsed=Math.max(0,time-anim.start);
 if(elapsed>=anim.duration)return {type:'idle',progress:1};
 if(anim.roll&&elapsed<anim.rollMs){const spinMs=anim.physics?anim.physics.duration:reduced?0:Math.min(1950,anim.rollMs*.60);const reveal=elapsed>=spinMs;return {type:reveal?'result':'rolling',progress:spinMs?clamp(elapsed/spinMs,0,1):1,elapsed};}
 return {type:'travel',progress:clamp((elapsed-anim.rollMs)/Math.max(1,anim.duration-anim.rollMs),0,1),elapsed};
}
function diceTransform(n,progress,index,reduced=false){
 let [rx,ry]=ORIENT[n]||ORIENT[1],p=clamp(progress,0,1),q=smooth(p),turnX=index===0?3:4,turnY=index===0?-4:3;
 // Los giros siempre terminan en la cara correspondiente al valor del motor.
 let x=rx+(1-q)*turnX*360,y=ry+(1-q)*turnY*360;
 let tiltX=-12,tiltY=index===0?-18:14;
 let bounce=reduced?0:Math.abs(Math.sin(p*Math.PI*3))*((1-p)*54);
 let slide=(1-q)*(index===0?-120:120);
 return {cube:'rotateX('+tiltX+'deg) rotateY('+tiltY+'deg) rotateX('+x+'deg) rotateY('+y+'deg)',wrap:'translate3d('+slide+'px,'+(-bounce)+'px,0) rotateZ('+((1-q)*(index===0?-15:18))+'deg)'};
}
class Director{
 constructor(doc,opts={}){this.doc=doc;this.reduced=!!opts.reduced;this.$=id=>doc.getElementById(id);this.prev='idle';this.animRef=null;for(let id of ['diceA','diceB'])this.$(id).innerHTML=[1,2,3,4,5,6].map(n=>'<div class="die-face" data-face="'+n+'">'+Array.from({length:9},(_,i)=>'<i'+(PIPS[n].includes(i)?' class="pip"':'')+'></i>').join('')+'</div>').join('');}
 toggle(id,visible){this.$(id).classList.toggle('hidden',!visible);}
 reset(){this.prev='idle';this.animRef=null;this.toggle('rollStage',false);this.toggle('travelStage',false);this.toggle('physicalRollHUD',false);}
 render(anim,time,state,tiles){
 let f=stage(anim,time,this.reduced);
 const rolling=f.type==='rolling'||f.type==='result',physical=!!anim?.physics;
 this.toggle('rollStage',rolling&&!physical);this.toggle('physicalRollHUD',rolling&&physical);
 this.toggle('travelStage',f.type==='travel');
 this.toggle('decisionPanel',f.type==='idle');
 if(f.type==='idle'){this.prev=f.type;return f;}
 let p=state.players[anim.player],dice=state.lastRoll?.dice||state.dice,[a,b]=dice;
 if(rolling&&physical){
  this.$('physHeading').textContent=f.type==='result'?'¡Los dados se detuvieron!':'Dados en movimiento';
  this.$('physResult').textContent=f.type==='result'?a+' + '+b+' = '+(a+b):'Rodando sobre la ciudad…';
  const hits=anim.physics.impacts.filter(i=>i.ms<=f.elapsed&&i.kind==='building').length;
  this.$('physDetails').textContent=f.type==='result'?(a===b?'¡Dobles! ':'')+(anim.physics.hits.building?'Hubo choques contra edificios.':'Sin choques contra edificios.'):(hits?'¡Choque con un edificio!':'Rebotes y giros en tiempo real');
  return f;
 }
 if(f.type==='rolling'||f.type==='result'){
  this.$('rollPlayer').textContent='Turno de '+p.name;
  this.$('rollHeadline').textContent=f.type==='rolling'?'Lanzando los dados…':'¡Resultado!';
  [a,b].forEach((n,i)=>{let t=diceTransform(n,f.progress,i,this.reduced),c=this.$(i===0?'diceA':'diceB');c.style.transform=t.cube;c.parentElement.style.transform=t.wrap;});
  this.$('diceEquation').textContent=f.type==='rolling'?'• • •':a+' + '+b+' = '+(a+b);
  this.$('diceExplanation').textContent=f.type==='rolling'?'Espera a que los dados se detengan.':a===b?'¡Dobles! '+(p.detained?'Estás en cárcel.':state.extra?'Tendrás otro lanzamiento.':'Resuelve el cárcel.'):'Avanzas '+(a+b)+' casillas según el resultado.';
 }else{
  this.$('travelTitle').textContent=p.name+' en movimiento';
  let total=anim.steps.length-1,i=Math.min(total,Math.floor(f.progress*total));
  this.$('travelText').textContent=anim.from===anim.to?'Resolviendo el turno…':'Recorrido '+Math.min(i,total)+' de '+total+' · '+tiles[anim.to].name;
  this.$('travelProgress').style.width=Math.round(f.progress*100)+'%';
 }
 this.prev=f.type;return f;
 }
}
return {Director,stage,diceTransform,PIPS,ORIENT};
});
