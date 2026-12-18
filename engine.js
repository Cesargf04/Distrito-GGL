/* Distrito GGL — Motor independiente del navegador. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DG=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const tiles=[
 ['start','Salida'],['property','Barrio del Sol','coral',70,10],['card','Pulso urbano'],['property','Paseo de los Ceibos','coral',90,14],['tax','Tasa municipal',100],['hub','Ferrocarril Norte',180],['property','Mercado de Jade','mint',110,18],['property','Plaza del Lago','mint',130,22],['rest','Cárcel / de visita'],
 ['property','Calle Ámbar','gold',150,26],['card','Oportunidad'],['property','Avenida del Café','gold',170,30],['service','Energía Central',140],['property','Distrito Nube','violet',190,34],['hub','Ferrocarril Este',180],['property','Jardines de Luna','violet',210,38],['rest','Parque Central'],
 ['property','Puerto Cobalto','blue',230,42],['card','Pulso urbano'],['property','Bahía Marina','blue',250,46],['tax','Obras públicas',120],['hub','Ferrocarril Sur',180],['property','Circuito Coral','pink',270,50],['property','Plaza Aurora','pink',290,54],['detain','Ve a la cárcel'],
 ['property','Altos del Viento','teal',310,58],['service','Agua Capital',140],['property','Colinas Esmeralda','teal',330,62],['card','Oportunidad'],['hub','Ferrocarril Oeste',180],['property','Distrito Diamante','navy',350,66],['property','Gran Horizonte','navy',390,78]
].map((a,id)=>{const [type,name,x,y,z]=a;return {id,type,name,group:type==='property'?x:null,price:type==='property'?y:(['hub','service'].includes(type)?x:0),base:type==='property'?z:0,fee:type==='tax'?x:0,build:type==='property'?Math.ceil(y/100)*40:0};});
const COLORS=['#f8b84b','#6ee7df','#ff829a','#a99dff'], ICONS=['Auto clásico','Sombrero','Bota','Velero'];
const cards=[
 {title:'Bono de innovación',amount:120},{title:'Mantenimiento del local',amount:-65},{title:'Festival de la ciudad',amount:90},{title:'Multa por estacionamiento',amount:-45},{title:'Nuevo recorrido',to:0},{title:'Inspección extraordinaria',detain:true},{title:'Pase de movilidad',pass:true},{title:'Visita a la cárcel',to:8},{title:'Premio de diseño',amount:150},{title:'Renovación urbana',amount:-100},{title:'Visita a Gran Horizonte',to:31},{title:'Regreso a la plaza',to:16}
];
const clone=x=>JSON.parse(JSON.stringify(x)), money=x=>Number.isInteger(x)&&x>=0, ownable=t=>['property','service','hub'].includes(t.type);
function assert(v,msg){if(!v)throw Error(msg);}
function shuffle(a,rng){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function create(names,opts={},rng=Math.random){
 assert(Array.isArray(names)&&names.length>=2&&names.length<=4,'Se necesitan 2 a 4 jugadores.');
 const s={v:1,jailAt:8,id:Date.now().toString(36),players:names.map((n,i)=>({id:i,name:String(typeof n==='string'?n:n.name).trim().slice(0,22)||'Jugador '+(i+1),bot:typeof n==='object'&&!!n.bot,cash:1500,pos:0,passes:0,detained:false,wait:0,out:false,color:COLORS[i],icon:ICONS[i]})),assets:tiles.map(t=>ownable(t)?{owner:null,level:0,mortgaged:false}:null),current:0,round:1,phase:'roll',dice:[1,1],doubles:0,extra:false,deck:shuffle(cards.map((_,i)=>i),rng),discard:[],log:[],auction:null,lastAuction:null,debt:null,trade:null,lastMove:null,lastRoll:null,lastCard:null,lastOutcome:null,lastPath:[],lastPathSeq:null,winner:null,seq:0,limit:opts.limit||0};
 log(s,'¡Comienza la expansión! Todos reciben $1,500.');return s;
}
function log(s,str){s.log.unshift(str);s.log=s.log.slice(0,45);}
function alive(s){return s.players.filter(p=>!p.out);}
function groups(t){return tiles.filter(x=>x.type==='property'&&x.group===t.group);}
function complete(s,id,t){return groups(t).every(x=>s.assets[x.id].owner===id&&!s.assets[x.id].mortgaged);}
function worth(s,p){return p.cash+tiles.reduce((n,t)=>{let a=s.assets[t.id];return n+(a&&a.owner===p.id?(a.mortgaged?Math.floor(t.price/2):t.price)+a.level*Math.floor(t.build/2):0);},0);}
function rent(s,i){const t=tiles[i],a=s.assets[i];if(!a||a.owner===null||a.mortgaged)return 0;
 if(t.type==='hub'){let c=tiles.filter(x=>x.type==='hub'&&s.assets[x.id].owner===a.owner&&!s.assets[x.id].mortgaged).length;return 25*2**(c-1);}
 if(t.type==='service'){let c=tiles.filter(x=>x.type==='service'&&s.assets[x.id].owner===a.owner&&!s.assets[x.id].mortgaged).length;return s.dice.reduce((a,b)=>a+b,0)*(c===2?10:4);}
 return a.level?Math.round(t.base*[0,3,7,14,23,35][a.level]):t.base*(complete(s,a.owner,t)?2:1);
}
function checkWinner(s){let live=alive(s);if(live.length<=1){s.phase='over';s.winner=live[0]?.id??null;log(s,live.length?'Victoria: '+live[0].name+' domina la ciudad.':'La partida terminó.');return true;}return false;}
function finish(s){s.phase='manage';}
function charge(s,id,amount,to=null,why='Pago',resume='manage'){let p=s.players[id];if(p.cash>=amount){p.cash-=amount;if(to!==null&&!s.players[to].out)s.players[to].cash+=amount;log(s,p.name+' paga $'+amount+' · '+why+'.');s.phase=resume;}else{s.debt={id,amount,to,why,resume};s.phase='debt';log(s,p.name+' necesita cubrir $'+amount+' por '+why+'.');}}
function resolveDebt(s){let d=s.debt;if(!d)return;let p=s.players[d.id];if(p.cash>=d.amount){s.debt=null;charge(s,d.id,d.amount,d.to,d.why,d.resume);}}
function move(s,p,dest,passStart=true,kind='walk'){let from=p.pos;if(s.lastPathSeq!==s.seq){s.lastPath=[];s.lastPathSeq=s.seq;}s.lastPath.push({id:p.id,from,to:dest,kind});if(passStart&&dest<from){p.cash+=200;log(s,p.name+' recibe $200 por completar la vuelta.');}p.pos=dest;s.lastMove={id:p.id,from,to:dest,seq:s.seq};}
function detain(s,p){move(s,p,8,false,'event');p.detained=true;p.wait=0;s.extra=false;s.doubles=0;finish(s);log(s,p.name+' va a la cárcel.');}
function land(s,depth=0){let p=s.players[s.current],t=tiles[p.pos],a=s.assets[p.pos];if(depth>3){finish(s);return;}
 log(s,p.name+' llega a '+t.name+'.');
 if(ownable(t)){if(a.owner===null){s.phase='buy';return;}if(a.owner!==p.id&&rent(s,t.id)>0){charge(s,p.id,rent(s,t.id),a.owner,'alquiler de '+t.name);return;}finish(s);return;}
 if(t.type==='detain'){detain(s,p);return;} if(t.type==='tax'){charge(s,p.id,t.fee,null,t.name);return;}
 if(t.type==='card'){if(!s.deck.length){s.deck=shuffle(s.discard,Math.random);s.discard=[];}let ci=s.deck.shift(),c=cards[ci];s.discard.push(ci);s.lastCard={title:c.title,seq:s.seq};log(s,'✦ '+c.title+'.');
 if(c.detain){detain(s,p);return;}if(c.pass){p.passes++;log(s,p.name+' recibe un pase de movilidad.');finish(s);return;}if(c.amount>0){p.cash+=c.amount;log(s,p.name+' recibe $'+c.amount+'.');finish(s);return;}if(c.amount<0){charge(s,p.id,-c.amount,null,c.title);return;}if(c.to!==undefined){move(s,p,c.to,true,'event');land(s,depth+1);return;}}
 finish(s);
}
function auctionStart(s,asset){let ids=alive(s).map(p=>p.id);let start=ids.indexOf(s.current);ids=[...ids.slice(start),...ids.slice(0,start)];s.lastAuction=null;s.auction={asset,active:ids,bid:0,leader:null,turn:ids[0],history:[]};s.phase='auction';log(s,'Subasta abierta: '+tiles[asset].name+'.');}
function auctionNext(s,previous){let a=s.auction;
 if(!a.active.length||(a.active.length===1&&a.leader===a.active[0])){if(a.leader!==null){let p=s.players[a.leader];p.cash-=a.bid;s.assets[a.asset].owner=p.id;log(s,p.name+' gana la subasta por $'+a.bid+'.');}else log(s,'La subasta terminó sin ofertas.');s.lastAuction={seq:s.seq,asset:a.asset,winner:a.leader,amount:a.bid,history:a.history||[]};s.auction=null;finish(s);return;}
 for(let i=1;i<=s.players.length;i++){let n=(previous+i)%s.players.length;if(a.active.includes(n)&&n!==a.leader){a.turn=n;return;}}
}
function next(s){if(checkWinner(s))return;let old=s.current,i=old;do{i=(i+1)%s.players.length;}while(s.players[i].out);if(i<=old)s.round++;if(s.limit&&s.round>s.limit){s.winner=alive(s).sort((a,b)=>worth(s,b)-worth(s,a))[0].id;s.phase='over';log(s,'Fin por rondas: gana '+s.players[s.winner].name+'.');return;}s.current=i;s.phase='roll';s.extra=false;s.doubles=0;s.lastCard=null;s.lastOutcome=null;log(s,'Turno de '+s.players[i].name+'.');}
function actor(s){return s.phase==='auction'?s.auction.turn:s.phase==='trade'?s.trade.to:s.phase==='debt'?s.debt.id:s.current;}
function management(s,id,action,i){let p=s.players[id],t=tiles[i],a=s.assets[i];assert(t&&a&&a.owner===id,'Esta propiedad no te pertenece.');let gs=t.type==='property'?groups(t):[t];
 if(action==='build'){assert(s.phase==='manage','Construye después de resolver la casilla.');assert(t.type==='property'&&complete(s,id,t),'Necesitas el distrito completo sin hipotecas.');assert(a.level<5&&a.level===Math.min(...gs.map(x=>s.assets[x.id].level)),'Construye de manera uniforme (máximo 5).');assert(p.cash>=t.build,'Saldo insuficiente.');p.cash-=t.build;a.level++;log(s,p.name+' mejora '+t.name+' a nivel '+a.level+'.');}
 if(action==='sell'){assert(a.level>0&&a.level===Math.max(...gs.map(x=>s.assets[x.id].level)),'Vende mejoras de manera uniforme.');a.level--;p.cash+=Math.floor(t.build/2);log(s,p.name+' vende una mejora en '+t.name+'.');}
 if(action==='mortgage'){assert(!a.mortgaged&&gs.every(x=>!s.assets[x.id].level),'Vende todas las mejoras del distrito primero.');a.mortgaged=true;p.cash+=Math.floor(t.price/2);log(s,p.name+' hipoteca '+t.name+'.');}
 if(action==='redeem'){let cost=Math.ceil(Math.floor(t.price/2)*1.1);assert(a.mortgaged&&p.cash>=cost,'No puedes levantar esta hipoteca.');a.mortgaged=false;p.cash-=cost;log(s,p.name+' recupera '+t.name+'.');}
 resolveDebt(s);
}
function validateTrade(s,t){assert(t&&Number.isInteger(t.to)&&t.to>=0&&t.to<s.players.length&&t.to!==t.from,'Elige otro jugador.');let f=s.players[t.from],r=s.players[t.to];assert(f&&!f.out&&r&&!r.out&&money(t.giveCash)&&money(t.takeCash)&&f.cash>=t.giveCash&&r.cash>=t.takeCash,'El dinero de la oferta no está disponible.');for(let [ids,owner] of [[t.give,t.from],[t.take,t.to]]){assert(Array.isArray(ids)&&new Set(ids).size===ids.length,'Oferta inválida.');for(let i of ids){let a=s.assets[i],tile=tiles[i];assert(a&&a.owner===owner&&!a.mortgaged&&!a.level&&(tile.type!=='property'||groups(tile).every(x=>!s.assets[x.id].level)),'Solo pueden intercambiarse propiedades sin mejoras en el distrito ni hipoteca.');}}assert(t.give.length+t.take.length+t.giveCash+t.takeCash>0,'La oferta está vacía.');}
function reduce(state,action,id,rng=Math.random){if(action?.type==='reroll'){assert(state.phase==='manage'&&state.extra&&state.current===id&&!state.players[id].detained,'No corresponde otro lanzamiento.');return reduce(reduce(state,{type:'end'},id,rng),{type:'roll'},id,rng);}let s=clone(state),p=s.players[id],a=action||{};assert(p&&!p.out&&s.phase!=='over','No puedes actuar en esta partida.');assert(actor(s)===id,'No es tu turno.');s.seq++;
 switch(a.type){
 case 'roll':{assert(s.phase==='roll','No puedes lanzar ahora.');s.lastCard=null;s.dice=[1+Math.floor(rng()*6),1+Math.floor(rng()*6)];s.lastRoll={seq:s.seq,id,dice:[...s.dice]};let dbl=s.dice[0]===s.dice[1],sum=s.dice[0]+s.dice[1];log(s,p.name+' lanza '+s.dice.join(' + ')+'.');
 if(p.detained){p.wait++;if(dbl){p.detained=false;p.wait=0;s.extra=false;}else if(p.wait<3){s.extra=false;finish(s);break;}else{p.detained=false;p.wait=0;s.extra=false;charge(s,id,50,null,'salida de la cárcel','releaseMove');if(s.phase==='debt')break;}}
 else {s.doubles=dbl?s.doubles+1:0;s.extra=dbl;if(s.doubles===3){detain(s,p);break;}}
 move(s,p,(p.pos+sum)%tiles.length);land(s);break;}
 case 'release':assert(s.phase==='roll'&&p.detained,'No estás detenido.');if(a.pass){assert(p.passes>0,'No tienes pases.');p.passes--;}else{assert(p.cash>=50,'Necesitas $50.');p.cash-=50;}p.detained=false;p.wait=0;log(s,p.name+' sale de la cárcel.');break;
 case 'buy':{assert(s.phase==='buy','No hay compra pendiente.');let t=tiles[p.pos];assert(s.assets[t.id].owner===null&&p.cash>=t.price,'Saldo insuficiente.');p.cash-=t.price;s.assets[t.id].owner=id;log(s,p.name+' compra '+t.name+' por $'+t.price+'.');finish(s);break;}
 case 'decline':assert(s.phase==='buy','No hay compra pendiente.');auctionStart(s,p.pos);break;
 case 'bid':{assert(s.phase==='auction','No hay subasta.');let v=a.amount;assert(money(v)&&v>=s.auction.bid+10&&v<=p.cash,'Oferta mínima $'+(s.auction.bid+10)+'; revisa tu saldo.');s.auction.bid=v;s.auction.leader=id;(s.auction.history??=[]).push({seq:s.seq,type:"bid",player:id,amount:v});s.auction.history=s.auction.history.slice(-12);log(s,p.name+' ofrece $'+v+'.');auctionNext(s,id);break;}
 case 'passBid':assert(s.phase==='auction','No hay subasta.');s.auction.active=s.auction.active.filter(x=>x!==id);(s.auction.history??=[]).push({seq:s.seq,type:"pass",player:id});s.auction.history=s.auction.history.slice(-12);log(s,p.name+' se retira de la subasta.');auctionNext(s,id);break;
 case 'end':assert(s.phase==='manage','Resuelve la acción pendiente.');if(s.extra&&!p.detained){s.phase='roll';s.extra=false;log(s,p.name+' vuelve a lanzar por sacar dobles.');}else next(s);break;
 case 'build':case 'sell':case 'mortgage':case 'redeem':assert(['manage','debt'].includes(s.phase),'No puedes administrar ahora.');management(s,id,a.type,a.asset);break;
 case 'bankrupt':{assert(s.phase==='debt','Solo se declara quiebra por una deuda.');let d=s.debt;for(let t of tiles){let asset=s.assets[t.id];if(asset&&asset.owner===id){p.cash+=asset.level*Math.floor(t.build/2);asset.level=0;asset.owner=d.to; if(d.to===null)asset.mortgaged=false;}}if(d.to!==null)s.players[d.to].cash+=p.cash;p.cash=0;p.out=true;s.debt=null;log(s,p.name+' se declara en quiebra.');next(s);break;}
 case 'trade':{assert(s.phase==='manage','Negocia durante la administración.');let t={from:id,to:a.to,give:a.give,take:a.take,giveCash:a.giveCash,takeCash:a.takeCash};validateTrade(s,t);s.trade=t;s.phase='trade';log(s,p.name+' propone un intercambio a '+s.players[t.to].name+'.');break;}
 case 'acceptTrade':{assert(s.phase==='trade','No hay oferta pendiente.');let t=s.trade;validateTrade(s,t);let f=s.players[t.from],r=s.players[t.to];f.cash+=t.takeCash-t.giveCash;r.cash+=t.giveCash-t.takeCash;t.give.forEach(i=>s.assets[i].owner=t.to);t.take.forEach(i=>s.assets[i].owner=t.from);s.trade=null;finish(s);log(s,'Intercambio completado.');break;}
 case 'rejectTrade':assert(s.phase==='trade','No hay oferta pendiente.');s.trade=null;finish(s);log(s,'Intercambio rechazado.');break;
 default:throw Error('Acción desconocida.');
 }
 if(s.phase==='releaseMove'){const q=s.players[s.current];move(s,q,(q.pos+s.dice[0]+s.dice[1])%tiles.length);land(s);}
 if(['roll','buy','build','sell','mortgage','redeem','acceptTrade','bid','passBid'].includes(a.type)){
  let before=state.log[0],cut=s.log.indexOf(before);if(cut<0)cut=Math.min(5,s.log.length);
  let messages=s.log.slice(0,Math.max(1,cut)).reverse();
  s.lastOutcome={seq:s.seq,type:a.type,player:id,from:state.players[id].pos,to:s.players[id].pos,delta:s.players[id].cash-state.players[id].cash,messages};
 }
 return s;
}
function botAction(s){let id=actor(s),p=s.players[id];if(s.phase==='roll')return p.detained&&p.passes>0?{type:'release',pass:true}:{type:'roll'};
 if(s.phase==='buy'){let t=tiles[p.pos];return {type:p.cash>=t.price+180?'buy':'decline'};}
 if(s.phase==='auction'){let a=s.auction,n=a.bid+10;return n<=Math.min(tiles[a.asset].price+20,p.cash-170)?{type:'bid',amount:n}:{type:'passBid'};}
 if(s.phase==='trade'){let t=s.trade,v=ids=>ids.reduce((n,i)=>n+tiles[i].price,0);return {type:t.giveCash+v(t.give)>=t.takeCash+v(t.take)?'acceptTrade':'rejectTrade'};}
 let mine=tiles.filter(t=>s.assets[t.id]?.owner===id);
 if(s.phase==='debt'){let sell=mine.find(t=>s.assets[t.id].level>0&&s.assets[t.id].level===Math.max(...groups(t).map(x=>s.assets[x.id].level)));if(sell)return {type:'sell',asset:sell.id};let mortgage=mine.find(t=>!s.assets[t.id].mortgaged&&(t.type!=='property'||groups(t).every(x=>!s.assets[x.id].level)));return mortgage?{type:'mortgage',asset:mortgage.id}:{type:'bankrupt'};}
 if(s.phase==='manage'){let redeem=mine.find(t=>s.assets[t.id].mortgaged&&p.cash>650);if(redeem)return {type:'redeem',asset:redeem.id};let build=mine.find(t=>t.type==='property'&&complete(s,id,t)&&s.assets[t.id].level<5&&s.assets[t.id].level===Math.min(...groups(t).map(x=>s.assets[x.id].level))&&p.cash>t.build+500);return build?{type:'build',asset:build.id}:{type:'end'};}
}
return {tiles,cards,create,reduce,actor,botAction,rent,worth,ownable,groups,complete};
});
