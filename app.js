'use strict';
const $=id=>document.getElementById(id), G=window.DG, T=G.tiles, fmt=n=>'$'+Number(n).toLocaleString('es-NI'), esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), safeName=x=>String(x??'').trim().slice(0,22)||'Jugador';
const colors={coral:'#f48d86',mint:'#67c4a5',gold:'#efbf5c',violet:'#ad96ec',blue:'#78b7fa',pink:'#eea2d7',teal:'#54d2d3',navy:'#8798ff'};
const artKey=t=>DistritoArt.tile(t), artImg=(key,cls='tile-illustration')=>key?'<img class="'+cls+'" src="'+DistritoArt.url(key)+'" alt="" draggable="false">':'';
const phaseNames={roll:'Dados',buy:'Compra',auction:'Subasta',manage:'Gestión',debt:'Deuda',trade:'Intercambio',over:'Final'};
let dismissedAuctionSeq=-1,state=null,mode='local',selected=0,viewPlayer=null,botTimer=0,toastTimer=0,tokenLayer,renderedSeq=-1,previousDice='',peer=null,link=null,connections=[],members=[],myId=0,roomCode='',onlineRole=null,started=false,loadingPeer=null,guestName='',hostName='',chatEntries=[],audioCtx=null,muted=false;
let musicEnabled=true,musicVolume=.30;try{musicEnabled=localStorage.getItem('dg-music-off')!=='1';let saved=localStorage.getItem('dg-music-volume');if(saved!==null&&Number.isFinite(+saved))musicVolume=Math.max(0,Math.min(1,+saved));}catch{}
const music=new DistritoMusic.MusicDirector({host:window,enabled:musicEnabled,volume:musicVolume,onStatus:updateMusicUI});
const narrator=new DistritoNarrator.Narrator(window,speaking=>music.duck(speaking));
const STORE='distrito-ggl-v1';try{muted=localStorage.getItem('dg-muted')==='1';}catch{}
const show=(id,yes=true)=>$(id).classList.toggle('hidden',!yes);
function toast(msg){let old=document.querySelector('.toast');if(old)old.remove();let el=document.createElement('div');el.className='toast';el.setAttribute('role','alert');el.textContent=msg;document.body.appendChild(el);clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.remove(),4200);}
function message(msg,error=false){$('lobbyMsg').textContent=msg;$('lobbyMsg').classList.toggle('error',error);}
function network(msg){$('networkStatus').textContent='● '+msg;}
function sound(kind='click'){if(muted)return;try{
 audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();audioCtx.resume();let now=audioCtx.currentTime;
 if(kind==='roll'){
  // Pequeños impactos irregulares de los dados, generados localmente.
  for(let i=0;i<11;i++){let buf=audioCtx.createBuffer(1,Math.floor(audioCtx.sampleRate*.065),audioCtx.sampleRate),v=buf.getChannelData(0);for(let j=0;j<v.length;j++)v[j]=(Math.random()*2-1)*Math.exp(-j/(v.length*.13));let src=audioCtx.createBufferSource(),gain=audioCtx.createGain(),filter=audioCtx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=1450+i*35;src.buffer=buf;gain.gain.value=.18-i*.008;src.connect(filter);filter.connect(gain);gain.connect(audioCtx.destination);src.start(now+i*.14);}
 }
 if(kind==='auction-open'||kind==='auction-sold'||kind==='auction-empty'){
  // Golpe de madera amortiguado, generado por el navegador.
  let at=now,buf=audioCtx.createBuffer(1,Math.floor(audioCtx.sampleRate*.16),audioCtx.sampleRate),v=buf.getChannelData(0);
  for(let j=0;j<v.length;j++)v[j]=((Math.random()*2-1)*.6+Math.sin(j/audioCtx.sampleRate*2*Math.PI*145)*.4)*Math.exp(-j/(v.length*.085));
  let src=audioCtx.createBufferSource(),filter=audioCtx.createBiquadFilter(),g=audioCtx.createGain();src.buffer=buf;filter.type='lowpass';filter.frequency.value=1000;g.gain.value=.38;src.connect(filter);filter.connect(g);g.connect(audioCtx.destination);src.start(at);
 }
 let notes=kind==='roll'?[]:kind==='buy'?[400,540,720]:kind==='auction-bid'?[470,620]:kind==='auction-sold'?[450,600,750]:kind==='auction-open'?[250,375]:kind==='auction-empty'||kind==='auction-pass'?[]:[320];
 notes.forEach((n,i)=>{let o=audioCtx.createOscillator(),g=audioCtx.createGain(),at=now+i*.065;o.type='triangle';o.frequency.value=n;g.gain.setValueAtTime(.06,at);g.gain.exponentialRampToValueAtTime(.001,at+.11);o.connect(g);g.connect(audioCtx.destination);o.start(at);o.stop(at+.12)});
 }catch{}}
function impactSound(sim){if(muted||!sim)return;try{audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();audioCtx.resume();let now=audioCtx.currentTime;for(let impact of sim.impacts){if(impact.ms>sim.duration)continue;let buf=audioCtx.createBuffer(1,Math.floor(audioCtx.sampleRate*.08),audioCtx.sampleRate),v=buf.getChannelData(0);for(let i=0;i<v.length;i++)v[i]=(Math.random()*2-1)*Math.exp(-i/(v.length*.15));let src=audioCtx.createBufferSource(),gain=audioCtx.createGain(),filter=audioCtx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=impact.kind==='building'?850:1900;gain.gain.value=Math.min(.26,.055+impact.power*.026);src.buffer=buf;src.connect(filter);filter.connect(gain);gain.connect(audioCtx.destination);src.start(now+impact.ms/1000);}}catch{}}
$('voiceBtn').onclick=()=>{narrator.toggle();$('voiceBtn').setAttribute('aria-pressed',String(narrator.enabled));$('voiceBtn').textContent=narrator.enabled?'Voz':'Sin voz';};
if(!narrator.supported){$('voiceBtn').disabled=true;$('voiceBtn').title='Tu navegador no ofrece síntesis de voz';}
function setSound(){ $('soundBtn').textContent=muted?'Silencio':'Sonido';$('soundBtn').setAttribute('aria-pressed',String(!muted));}
setSound();$('soundBtn').onclick=()=>{muted=!muted;try{localStorage.setItem('dg-muted',muted?'1':'0')}catch{}setSound();sound();};
function musicStatusLabel(s){return ({playing:'Reproduciendo · '+(DistritoMusic.TRACKS[s.playing]?.name||''),loading:'Cargando música…',blocked:'Toca la pantalla para activar el audio.',missing:'Pista no disponible. Importa tus archivos MP3.',off:'Música desactivada.',ready:'Música lista.',ended:'Pista de finalización completada.'})[s.status]||'Música';}
function updateMusicUI(s){
 let b=$('musicBtn');if(b){b.textContent=s.enabled?'Música':'Sin música';b.setAttribute('aria-label','Ajustes de música: '+musicStatusLabel(s));b.setAttribute('title',musicStatusLabel(s));b.classList.toggle('music-playing',s.status==='playing');b.classList.toggle('music-off',!s.enabled);}
 let status=$('musicStatus');if(status)status.textContent=musicStatusLabel(s);
 let toggle=$('musicToggle');if(toggle){toggle.textContent=s.enabled?'Desactivar música':'Activar música';toggle.setAttribute('aria-pressed',String(s.enabled));}
 let list=$('musicTracks');if(list)list.innerHTML=Object.entries(DistritoMusic.TRACKS).map(([key,t])=>'<li><span>'+esc(t.name)+'</span><b>'+ (s.imported.includes(key)?'Cargada':s.playing===key?'Sonando':s.missing.includes(key)?'No encontrada':'Automática')+'</b></li>').join('');
}
function storeMusic(){try{localStorage.setItem('dg-music-off',music.enabled?'0':'1');localStorage.setItem('dg-music-volume',String(music.volume));}catch{}}
function syncMusic(){music.sync(state,{viewerId:onlineRole?myId:null,rolling:!!scene.animating&&!!scene.anim?.roll,auctionResult:state?.phase==='manage'&&state.lastAuction?.seq===state.seq&&dismissedAuctionSeq!==state.seq});}
$('musicBtn').onclick=()=>{music.unlock();modal('<h2>Música del juego</h2><p id="musicStatus" role="status"></p><div class="music-settings"><label for="musicVolume">Volumen de música <b id="musicPercent">'+Math.round(music.volume*100)+'%</b></label><input id="musicVolume" type="range" min="0" max="100" value="'+Math.round(music.volume*100)+'"><button id="musicToggle" class="secondary wide">Música</button><ul id="musicTracks" class="music-track-list"></ul><label for="musicFiles">Cargar tus cinco MP3</label><input id="musicFiles" type="file" accept=".mp3,audio/mpeg" multiple><p>Selecciona los archivos MP3 ya extraídos, juntos o de uno en uno. Permanecen en este navegador y no se envían a un servidor. En GitHub Pages cada jugador puede cargarlos desde su dispositivo; usa únicamente música con los permisos necesarios.</p><p id="musicImportInfo" role="status"></p><button id="musicRetry" class="secondary wide">Reintentar archivos locales</button></div>');
 $('musicVolume').oninput=()=>{music.setVolume(+$('musicVolume').value/100);$('musicPercent').textContent=Math.round(music.volume*100)+'%';storeMusic();};
 $('musicToggle').onclick=()=>{music.unlock();music.setEnabled(!music.enabled);storeMusic();};
 $('musicRetry').onclick=()=>{music.unlock();music.retry();};
 $('musicFiles').onchange=e=>{music.unlock();let result=music.importFiles(e.target.files);$('musicImportInfo').textContent=result.accepted.length+' pista(s) cargada(s).'+(result.ignored.length?' '+result.ignored.length+' archivo(s) no reconocido(s).':'');e.target.value='';};
 updateMusicUI(music.snapshot());
};
document.addEventListener('click',()=>{if(!music.unlocked||music.status==='blocked')music.unlock();},true);
document.addEventListener('keydown',()=>{if(!music.unlocked||music.status==='blocked')music.unlock();},true);
updateMusicUI(music.snapshot());music.setTrack('menu');
function modal(html,kind=''){$('modalContent').onchange=null;$('modal').classList.toggle('trade-dialog',kind==='trade');$('modalContent').innerHTML=html;if(!$('modal').open)$('modal').showModal();}
$('closeModal').onclick=()=>$('modal').close();
$('helpBtn').onclick=()=>modal('<h2>Cómo jugar</h2><p>Distrito GGL es un juego original de compraventa y estrategia. El objetivo es ser el último jugador solvente o tener el mayor patrimonio al acabar las rondas.</p><ol><li>Todos comienzan con $1,500. Lanza dos dados; completar una vuelta otorga $200.</li><li>Compra casillas libres o envíalas a subasta. Las propiedades ajenas generan alquiler. Si tienes un distrito completo sin hipotecar, duplica el alquiler base.</li><li>Al terminar el turno, administra tus propiedades. Mejora uniformemente las de un distrito completo: 4 edificios y una torre final. Puedes hipotecar sin mejoras y rescatar pagando el 110% del préstamo.</li><li>Los ferrocarriles cobran $25, $50, $100 o $200 según las que poseas sin hipoteca. Los servicios cobran 4× o 10× la suma de los dados.</li><li>Los dobles dan otro lanzamiento; tres seguidos llevan a la cárcel. Sal con un pase, pagando $50 o sacando dobles. Al tercer intento fallido se cobran $50 y avanzas.</li><li>Los eventos pueden darte dinero, cobrarte, cambiar tu recorrido o darte un pase. Si no puedes pagar, vende mejoras o hipoteca; declara quiebra solo si no deseas o no puedes cubrir la deuda.</li><li>Negocia dinero y propiedades sin hipoteca ni mejoras entre jugadores. En partidas rápidas, gana el mayor patrimonio al llegar al límite de rondas.</li></ol><h3>Controles de cámara</h3><p>Arrastra la ciudad para girarla, usa la rueda o los botones + y − para acercarte, y elige Panorama para ver todo el tablero. Activa Seguir turno para dejar que la cámara acompañe tu ficha.</p><h3>En línea</h3><p>El anfitrión crea una sala y comparte el enlace o código. Mantiene su pestaña abierta durante la partida. Las conexiones dependen de Internet y WebRTC. Si se pierde una actualización, usa el botón Sincronizar. Si un invitado pierde conexión, puede volver a entrar con el mismo navegador y código. Las partidas locales se guardan automáticamente en este navegador.</p>');
function namesFields(){let count=+$('humanCount').value,prev=[...document.querySelectorAll('#nameFields input')].map(x=>x.value);$('nameFields').innerHTML='<label>Nombres</label>'+Array.from({length:count},(_,i)=>'<div class="name-row"><i style="background:'+['#f8b84b','#6ee7df','#ff829a','#a99dff'][i]+'"></i><input maxlength="22" aria-label="Nombre del jugador '+(i+1)+'" value="'+esc(prev[i]??['César','Ericka','Jugador 3','Jugador 4'][i])+'"></div>').join('');let old=+$('botCount').value,min=count===1?1:0;$('botCount').innerHTML=Array.from({length:5-count-min},(_,i)=>'<option value="'+(i+min)+'">'+(i+min===0?'Sin rivales':(i+min)+' rival'+(i+min===1?'':'es'))+'</option>').join('');$('botCount').value=String(Math.min(4-count,Math.max(min,old||0)));}
$('humanCount').onchange=namesFields;namesFields();
function setMode(m){if(peer||onlineRole)return;mode=m;document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===m));show('localForm',m==='local');show('onlineForm',m!=='local');show('joinCodeField',m==='join');show('hostBotField',m==='host');show('roundField',m!=='join');$('startBtn').innerHTML=(m==='local'?'Comenzar partida':m==='host'?'Crear sala privada':'Conectar a sala')+' <span>→</span>';message('');checkSave();}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
function saved(){try{let s=JSON.parse(localStorage.getItem(STORE));return s&&s.v===1&&Array.isArray(s.players)&&s.players.length>=2&&s.phase!=='over'?s:null;}catch{return null;}}
function checkSave(){show('resumeBtn',mode==='local'&&!!saved());}
checkSave();
$('resumeBtn').onclick=()=>{let s=saved();if(s){onlineRole=null;startGame(s);}};
$('startBtn').onclick=async()=>{if(mode==='local'){const n=[...document.querySelectorAll('#nameFields input')].map(x=>({name:safeName(x.value)}));for(let i=0;i<+$('botCount').value;i++)n.push({name:'Rival '+(i+1),bot:true});try{startGame(G.create(n,{limit:+$('roundLimit').value}));}catch(e){message(e.message,true);}}else if(mode==='host')await hostRoom();else await joinRoom();};
function loadPeer(){if(window.Peer)return Promise.resolve(window.Peer);if(loadingPeer)return loadingPeer;loadingPeer=new Promise((resolve,reject)=>{const urls=['https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js','https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js'];let i=0;function attempt(){if(i===urls.length){loadingPeer=null;reject(Error('No se pudo cargar el servicio de salas. Revisa tu conexión a Internet.'));return;}let script=document.createElement('script');let timer=setTimeout(()=>{script.remove();attempt()},9000);script.src=urls[i++];script.async=true;script.onload=()=>{clearTimeout(timer);window.Peer?resolve(window.Peer):attempt()};script.onerror=()=>{clearTimeout(timer);script.remove();attempt()};document.head.appendChild(script);}attempt();});return loadingPeer;}
function makeCode(){const abc='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',r=new Uint8Array(7);crypto.getRandomValues(r);return [...r].map(x=>abc[x%abc.length]).join('');}
const O=DistritoOnline, authority=new O.Authority(),receivers=new WeakMap();
let guestKey='',pending=null,guestReady=false,guestPulseTimer=0,reconnectTimer=0,connectTimer=0,guestConnecting=false,lastHeard=0,animationTimer=0,offlinePlayers=new Set();
const peerId=code=>'distrito-ggl-v35-'+code;
function busy(yes){$('startBtn').disabled=yes;document.querySelectorAll('[data-mode]').forEach(b=>b.disabled=yes);}
function makeRoomMessage(){let list=members.map((m,i)=>'<p>'+esc(m.name)+(i===0?' · anfitrión':'')+'</p>').join('');$('roomPanel').innerHTML='<h3>Sala privada</h3><div class="room-code">'+esc(roomCode)+'</div><button class="secondary" id="copyRoomLink">Copiar enlace</button><button class="secondary" id="copyRoomCode">Copiar código</button><p><b>'+members.length+'/4 conectados</b></p>'+list+(onlineRole==='host'?'<p class="empty">Cuando todos estén listos, inicia la partida.</p><button class="primary wide" id="launchGame" '+(members.length+Math.min(+$('onlineBots').value,4-members.length)<2?'disabled':'')+'>Iniciar partida →</button>':'<p class="empty">Esperando al anfitrión…</p>')+'<button class="danger wide" id="cancelRoom">Salir de la sala</button>';show('roomPanel');$('copyRoomLink').onclick=()=>copy(roomURL());$('copyRoomCode').onclick=()=>copy(roomCode);$('cancelRoom').onclick=()=>resetRoom();if($('launchGame'))$('launchGame').onclick=launchHost;}
$('onlineBots').onchange=()=>{if(onlineRole==='host'&&!started&&roomCode)makeRoomMessage();};
function roomURL(){let u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('sala',roomCode);return u.href;}
async function copy(text){try{await navigator.clipboard.writeText(text);toast('Copiado.');}catch{prompt('Copia este valor:',text);}}
function send(c,d){if(!c?.open)return false;try{for(let frame of O.pack(d))c.send(frame);return true;}catch(e){console.warn('No se pudo enviar un mensaje de sala',e);return false;}}
function readPacket(c,raw){let r=receivers.get(c);if(!r){r=new O.Receiver();receivers.set(c,r);}return r.push(raw);}
function broadcast(d){for(let c of connections)send(c,d);}
function sendSnapshot(c,recover=false){return !!state&&send(c,{type:'state',state:O.snapshot(state,recover),recover});}
function lobbySync(){broadcast({type:'lobby',members:members.map(m=>({name:m.name}))});makeRoomMessage();}
function syncPresence(){offlinePlayers=new Set(members.filter(m=>m.id!==0&&!m.online).map(m=>m.id));broadcast({type:'presence',offline:[...offlinePlayers]});if(state)renderActions();}
function rejectConnection(c,msg){send(c,{type:'error',message:msg});setTimeout(()=>{try{c.close();}catch{}},500);}
function bindHostConnection(c,currentPeer){
 let helloTimer=setTimeout(()=>{if(!members.some(m=>m.conn===c))try{c.close();}catch{}},20000);
 c.on('data',raw=>{
  if(peer!==currentPeer||onlineRole!=='host')return;let d=readPacket(c,raw);if(!d)return;
  let m=members.find(x=>x.conn===c);
  if(d.type==='hello'){
   if(d.version!==O.VERSION||!O.validToken(d.token)){rejectConnection(c,'Actualiza Distrito GGL a la versión 3.5 en ambos dispositivos.');return;}
   if(m){if(started)send(c,{type:'start',id:m.id,state:O.snapshot(state,true),recover:true});else lobbySync();return;}
   m=members.find(x=>x.token===d.token);
   if(!m&&started){rejectConnection(c,'Esta sala ya comenzó. Vuelve a entrar desde el mismo navegador.');return;}
   if(!m&&members.length>=4){rejectConnection(c,'La sala está llena.');return;}
   if(!m){m={name:safeName(d.name),token:d.token};members.push(m);}
   clearTimeout(helloTimer);const previous=m.conn;m.peer=c.peer;m.conn=c;m.online=true;connections=connections.filter(x=>x!==previous&&x!==c);connections.push(c);
   if(previous&&previous!==c)try{previous.close();}catch{}
   if(started){send(c,{type:'start',id:m.id,state:O.snapshot(state,true),recover:true});syncPresence();}else lobbySync();
   return;
  }
  if(!m||!started||!state)return;
  if(d.type==='sync'){
   if(d.force||d.gameId!==state.id||d.seq!==state.seq)sendSnapshot(c,true);
   else send(c,{type:'pong',gameId:state.id,seq:state.seq});
  }else if(d.type==='action'){
   const reply=authority.execute(m,d,()=>state,apply);send(c,reply);
   if(!reply.ok)sendSnapshot(c,true);
  }else if(d.type==='chat')hostChat(m.id,d.text);
 });
 c.on('close',()=>{
  clearTimeout(helloTimer);if(peer!==currentPeer||onlineRole!=='host')return;
  connections=connections.filter(x=>x!==c);let m=members.find(x=>x.conn===c);if(!m)return;
  m.conn=null;m.online=false;
  if(!started){members=members.filter(x=>x!==m);lobbySync();}
  else{toast(m.name+' perdió conexión. Conservamos su turno para que pueda volver.');syncPresence();}
 });
 c.on('error',e=>{console.warn('Error de conexión de invitado',e);});
}
async function hostRoom(){
 if(location.protocol==='file:'){message('Para salas en línea, abre el juego desde GitHub Pages o localhost.',true);return;}
 busy(true);message('Conectando con el servicio de salas…');
 try{const P=await loadPeer();hostName=safeName($('onlineName').value||'César');roomCode=makeCode();onlineRole='host';peer=new P(peerId(roomCode),{debug:0});let currentPeer=peer;
  const timer=setTimeout(()=>{if(peer===currentPeer&&!peer.open){resetRoom();message('No se pudo conectar. Intenta de nuevo.',true);}},18000);
  peer.on('open',()=>{if(peer!==currentPeer)return;clearTimeout(timer);if(!members.length){members=[{name:hostName,peer:'host',id:0,online:true}];message('Sala abierta. Comparte el código con tu pareja.');makeRoomMessage();}network('Sala '+roomCode);});
  peer.on('connection',c=>bindHostConnection(c,currentPeer));
  peer.on('disconnected',()=>{if(peer!==currentPeer||!onlineRole)return;try{if(!peer.destroyed)peer.reconnect();}catch{}});
  peer.on('error',e=>{if(peer!==currentPeer)return;clearTimeout(timer);if(!started){resetRoom();message('No se pudo crear la sala: '+(e.type||'conexión no disponible')+'.',true);}else toast('El servicio de conexión tiene dificultades. La partida sigue guardada en esta pestaña.');});
 }catch(e){resetRoom();message(e.message,true);}
}
function sessionToken(code){let key='dg35-room-'+code;try{let t=sessionStorage.getItem(key);if(O.validToken(t))return t;let token=O.makeToken(crypto);sessionStorage.setItem(key,token);return token;}catch{return O.makeToken(crypto);}}
function requestSnapshot(force=false){if(!started||onlineRole!=='guest'||!link?.open)return false;return send(link,{type:'sync',gameId:state?.id,seq:state?.seq,force});}
function retryPending(){if(pending&&guestReady&&link?.open){send(link,pending);}}
function guestPulse(){
 clearTimeout(guestPulseTimer);if(onlineRole!=='guest'||!started)return;
 if(link?.open){if(Date.now()-lastHeard>24000){const old=link;link=null;try{old.close();}catch{}guestReady=false;guestConnecting=false;scheduleReconnect();}else{retryPending();requestSnapshot(false);}}
 else scheduleReconnect();
 guestPulseTimer=setTimeout(guestPulse,3500);
}
function scheduleReconnect(){
 if(onlineRole!=='guest'||!started||reconnectTimer)return;
 guestReady=false;network('Reconectando sala '+roomCode);if(state)renderActions();
 reconnectTimer=setTimeout(async()=>{
  reconnectTimer=0;if(onlineRole!=='guest'||!started||link?.open||guestConnecting)return;
  try{if(peer?.open)connectGuest();else if(peer&&!peer.destroyed){if(peer.disconnected)peer.reconnect();scheduleReconnect();}else{const P=await loadPeer();if(onlineRole==='guest'&&started)openGuestPeer(P);}}
  catch{scheduleReconnect();}
 },2300);
}
function receiveSnapshot(next,recover=false){
 if(onlineRole!=='guest'||!started)return;
 let status=O.compare(state,next);if(status==='invalid'||status==='old')return;
 let old=state,wasReady=guestReady,hadPending=!!pending;guestReady=true;
 if(O.pendingResolved(pending,next))pending=null;
 if(status==='same'){
  if(recover){scene.catchUp(state,selected);director.reset();show('decisionPanel');safeRender();}
  else if(!wasReady||hadPending!==!!pending)renderActions();
  return;
 }
 const replay=O.canReplay(old,next,recover);state=next;
 if(!replay){scene.catchUp(state,state.players[state.current].pos);director.reset();show('decisionPanel');}
 else if(state.lastRoll?.seq===state.seq){if(state.lastRoll.physics)impactSound(state.lastRoll.physics);else sound('roll');}
 else if(state.lastOutcome?.seq===state.seq&&state.lastOutcome.type==='buy')sound('buy');
 safeRender();
}
function handleGuestMessage(d){
 lastHeard=Date.now();
 if(d.type==='lobby'&&!started){clearTimeout(connectTimer);members=d.members||[];makeRoomMessage();return;}
 if(d.type==='start'){
  if(!O.validSnapshot(d.state)||!Number.isInteger(d.id)||!d.state.players[d.id])return;
  clearTimeout(connectTimer);clearTimeout(reconnectTimer);reconnectTimer=0;myId=d.id;guestReady=true;
  if(started&&state?.id===d.state.id){receiveSnapshot(d.state,true);retryPending();toast('Sala sincronizada.');}
  else{pending=null;started=true;startGame(d.state);}
  network('Sala '+roomCode);guestPulse();return;
 }
 if(d.type==='state'&&started&&d.state){receiveSnapshot(d.state,!!d.recover);return;}
 if(d.type==='pong'&&started){if(d.gameId===state?.id&&d.seq===state?.seq&&!guestReady){guestReady=true;renderActions();}return;}
 if(d.type==='ack'&&started&&pending?.requestId===d.requestId){
  if(d.ok){if(state?.seq>=d.seq){pending=null;renderActions();}else requestSnapshot(true);}
  else{pending=null;if(d.seq!==state?.seq)guestReady=false;toast(d.message||'Se actualizó tu turno.');renderActions();requestSnapshot(true);}
  return;
 }
 if(d.type==='presence'&&started){offlinePlayers=new Set((d.offline||[]).filter(Number.isInteger));renderActions();return;}
 if(d.type==='chat'&&started){chatEntries.unshift({name:d.name,text:d.text});chatEntries=chatEntries.slice(0,35);updateChat();return;}
 if(d.type==='error'){toast(d.message);if(!started){resetRoom();message(d.message,true);}}
}
function connectGuest(){
 if(onlineRole!=='guest'||!peer?.open||guestConnecting||link?.open)return;
 guestConnecting=true;let c=peer.connect(peerId(roomCode),{reliable:true,serialization:'json'});link=c;
 clearTimeout(connectTimer);connectTimer=setTimeout(()=>{if(link!==c)return;try{c.close();}catch{}if(link===c){link=null;guestConnecting=false;if(started)scheduleReconnect();else{resetRoom();message('No se pudo entrar. Revisa el código y el anfitrión.',true);}}},18000);
 c.on('open',()=>{if(link!==c||onlineRole!=='guest')return;guestConnecting=false;lastHeard=Date.now();send(c,{type:'hello',version:O.VERSION,token:guestKey,name:guestName});network('Sala '+roomCode);if(!started)message('Conectado. Esperando al anfitrión.');});
 c.on('data',raw=>{if(link!==c||onlineRole!=='guest')return;const d=readPacket(c,raw);if(d)handleGuestMessage(d);});
 c.on('close',()=>{if(link!==c||onlineRole!=='guest')return;clearTimeout(connectTimer);link=null;guestReady=false;guestConnecting=false;
  if(started){toast('Reconectando sin perder tu turno…');scheduleReconnect();}else{resetRoom();message('La sala no está disponible. Revisa el código y vuelve a entrar.',true);}
 });
 c.on('error',()=>{if(link!==c)return;if(started){guestReady=false;try{c.close();}catch{}if(link===c){link=null;guestConnecting=false;scheduleReconnect();}}});
}
function openGuestPeer(P){
 let old=peer;const currentPeer=new P({debug:0});peer=currentPeer;if(old&&!old.destroyed)try{old.destroy();}catch{}
 let openTimer=setTimeout(()=>{if(peer!==currentPeer||peer.open)return;if(started){try{peer.destroy();}catch{}scheduleReconnect();}else{resetRoom();message('No se pudo establecer la conexión.',true);}},18000);
 peer.on('open',()=>{if(peer!==currentPeer||onlineRole!=='guest')return;clearTimeout(openTimer);connectGuest();});
 peer.on('disconnected',()=>{if(peer!==currentPeer)return;try{if(!peer.destroyed)peer.reconnect();}catch{}if(started&&!link?.open)scheduleReconnect();});
 peer.on('error',e=>{if(peer!==currentPeer)return;clearTimeout(openTimer);if(!started){resetRoom();message('No se encontró la sala ('+(e.type||'error')+').',true);}else if(!link?.open){guestReady=false;guestConnecting=false;scheduleReconnect();}});
}
async function joinRoom(){
 if(location.protocol==='file:'){message('Para salas en línea, abre el enlace de GitHub Pages.',true);return;}
 let code=$('joinCode').value.trim().toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!==7){message('Escribe el código de siete caracteres.',true);return;}
 busy(true);message('Buscando sala…');
 try{const P=await loadPeer();roomCode=code;guestName=safeName($('onlineName').value||'Ericka');onlineRole='guest';guestKey=sessionToken(code);openGuestPeer(P);}
 catch(e){resetRoom();message(e.message,true);}
}
function launchHost(){
 let n=members.map((m,i)=>{m.id=i;return {name:m.name};});const bots=Math.min(+$('onlineBots').value,4-n.length);for(let i=0;i<bots;i++)n.push({name:'Rival '+(i+1),bot:true});if(n.length<2){message('Necesitas al menos dos participantes.',true);return;}
 let s=G.create(n,{limit:+$('roundLimit').value});started=true;myId=0;authority.clear();for(let c of connections){let m=members.find(x=>x.conn===c);if(m)send(c,{type:'start',id:m.id,state:s});}startGame(s);syncPresence();
}
function resetRoom(){
 started=false;let old=peer;peer=null;onlineRole=null;link=null;connections=[];members=[];roomCode='';chatEntries=[];guestKey='';pending=null;guestReady=false;guestConnecting=false;offlinePlayers.clear();authority.clear();clearTimeout(guestPulseTimer);clearTimeout(reconnectTimer);clearTimeout(connectTimer);reconnectTimer=0;if(old)old.destroy();busy(false);show('roomPanel',false);show('syncBtn',false);network('Modo local');message('');checkSave();
}
function closeGame(){narrator.stop();scene.stop();director.reset();show('drawer',false);lobbyScene.start();clearTimeout(botTimer);clearTimeout(animationTimer);state=null;syncMusic();renderedSeq=-1;previousDice='';selected=0;viewPlayer=null;resetRoom();show('game',false);show('lobby');show('exitBtn',false);show('roomCopy',false);checkSave();}
$('exitBtn').onclick=()=>{if(confirm(onlineRole?'¿Salir de la sala? La partida en línea no se puede recuperar.':'¿Volver al menú? Tu partida local queda guardada.'))closeGame();};
let urlRoom=new URLSearchParams(location.search).get('sala');if(urlRoom){setMode('join');$('joinCode').value=urlRoom;}
function fullScreen(toggle=false){if(document.fullscreenElement){if(toggle)document.exitFullscreen?.().catch(()=>{});return;}let root=document.documentElement;try{let promise=root.requestFullscreen?.();promise?.catch?.(()=>{});}catch{}}
$('fullBtn').onclick=()=>fullScreen(true);
document.addEventListener('fullscreenchange',()=>{$('fullBtn').title=document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa';});
function openDrawer(kind='property'){if(!state||scene.animating)return;show('drawer');show('propertyDrawer',kind==='property');show('historyDrawer',kind==='history');}
$('detailsBtn').onclick=()=>openDrawer('property');$('activityBtn').onclick=()=>openDrawer('history');$('closeDrawer').onclick=()=>show('drawer',false);
const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;
const director=new DistritoCinema.Director(document,{reduced:reducedMotion});
const lobbyScene=new Distrito3D.Scene($('lobbyScene'),T,{reduced:reducedMotion,autorun:false});
const scene=new Distrito3D.Scene($('cityScene'),T,{
 reduced:reducedMotion,autorun:false,now:()=>performance.now(),
 onSelect:i=>{selectTile(i);openDrawer('property');},
 canThrow:()=>!!state&&canAct()&&(state.phase==='roll'||(state.phase==='manage'&&state.extra&&!state.players[state.current].detained&&!(state.lastAuction?.seq===state.seq&&dismissedAuctionSeq!==state.seq))),
 onThrow:gesture=>{if(state&&canAct())act({type:state.phase==='roll'?'roll':'reroll',...gesture});},
 onMode:m=>{$('followBtn').classList.toggle('active',m==='seguir');$('panoramaBtn').classList.toggle('active',m==='panorama');},
 onFrame:(anim,t)=>{if(state)director.render(anim,t,state,T);},
 onSettled:()=>{if(!state)return;syncMusic();narrator.update(state,T);director.reset();show('decisionPanel');renderActions();renderDetail();scheduleBot();$('sceneDice').textContent='Dados: '+state.dice.join(' + ')+' = '+state.dice.reduce((a,b)=>a+b,0);}
});
DistritoArt.load().then(()=>{lobbyScene.refreshArt();scene.refreshArt();});
lobbyScene.reset(G.create(['César','Ericka']));lobbyScene.goal.zoom=38;lobbyScene.start();
$('tilePicker').innerHTML=T.map(t=>'<option value="'+t.id+'">'+esc(t.name)+'</option>').join('');
function selectTile(i){if(!state||!T[i])return;selected=i;viewPlayer=null;scene.setSelected(i);$('tilePicker').value=String(i);renderDetail();renderAssets();}
$('tilePicker').onchange=()=>selectTile(+$('tilePicker').value);
$('focusTileBtn').onclick=()=>{scene.setFollow(false);scene.focusTile(selected,true);};
$('panoramaBtn').onclick=()=>scene.panorama();
$('followBtn').onclick=()=>scene.followTurn();
$('orbitLeft').onclick=()=>scene.orbit(-1);$('orbitRight').onclick=()=>scene.orbit(1);
$('zoomIn').onclick=()=>scene.zoomBy(.84);$('zoomOut').onclick=()=>scene.zoomBy(1.19);
function startGame(s){dismissedAuctionSeq=-1;if(s.jailAt!==8){s.players.forEach(p=>{if(p.detained&&p.pos===24)p.pos=8;});s.jailAt=8;}s.players.forEach((p,i)=>p.icon=['Auto clásico','Sombrero','Bota','Velero'][i]);state=s;$('game').classList.toggle('many-players',s.players.length>2);selected=state.players[state.current].pos;viewPlayer=null;renderedSeq=-1;previousDice='';lobbyScene.stop();show('lobby',false);show('game');scene.reset(s);scene.followTurn();scene.start();director.reset();show('decisionPanel');show('drawer',false);fullScreen();show('exitBtn');show('roomCopy',!!onlineRole);show('syncBtn',!!onlineRole);if(onlineRole){$('roomCopy').textContent='Sala '+roomCode+' · copiar';$('roomCopy').onclick=()=>copy(roomURL());}else network('Modo local');window.scrollTo(0,0);narrator.start(s,s.seq>0);render();}
function localId(){return onlineRole?myId:G.actor(state);}
function canAct(){return state&&state.phase!=='over'&&!scene.animating&&!state.players[G.actor(state)].bot&&(!onlineRole||G.actor(state)===myId)&&(onlineRole!=='guest'||(link?.open&&guestReady&&!pending));}
function save(){if(!onlineRole&&state){try{localStorage.setItem(STORE,JSON.stringify(state));}catch{}}}
function sync(){if(onlineRole==='host')broadcast({type:'state',state:O.snapshot(state)});save();safeRender();}
function safeRender(){try{render();}catch(e){console.error('Error de presentación. Recuperando estado.',e);if(state){scene.catchUp(state,state.players[state.current].pos);director.reset();show('decisionPanel');try{render();}catch(err){console.error(err);toast('No se pudo actualizar la pantalla. Usa Sincronizar.');}}}}
function apply(a,id){if(!state)throw Error('No existe la partida.');
 if(['roll','reroll'].includes(a.type)){
   if(G.actor(state)!==id||state.players[id]?.out||(a.type==='roll'?state.phase!=='roll':state.phase!=='manage'||!state.extra||state.players[id].detained))throw Error('No corresponde lanzar ahora.');
   const seed=crypto.getRandomValues(new Uint32Array(1))[0],sim=DistritoPhysics.simulate({seed,tile:state.players[id].pos,power:a.power,angle:a.angle,origin:a.origin,heldMs:a.heldMs,colliders:scene.collisionBoxes(state)});
   let i=0;state=G.reduce(state,a,id,()=>i<2?(sim.values[i++]-.5)/6:Math.random());state.lastRoll.physics=sim;impactSound(sim);
 }else{state=G.reduce(state,a,id);if(!['decline','bid','passBid'].includes(a.type))sound(a.type==='buy'?'buy':'click');}
 sync();}
function act(a){if(!canAct()){toast('Espera a que sea tu turno.');return;}if(onlineRole==='guest'){pending={type:'action',requestId:O.requestId(crypto),gameId:state.id,baseSeq:state.seq,action:a};if(!send(link,pending))toast('Enviando de nuevo cuando se recupere la conexión.');renderActions();renderDetail();return;}try{apply(a,localId());}catch(e){toast(e.message);}}
$('syncBtn').onclick=()=>{if(!state||!onlineRole)return;if(scene.animating)scene.settleAnimation();if(onlineRole==='guest'){if(link?.open){retryPending();requestSnapshot(true);toast('Solicitando el estado actualizado…');}else scheduleReconnect();}else{broadcast({type:'state',state:O.snapshot(state,true),recover:true});safeRender();toast('Estado sincronizado con los invitados.');}};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible'||!state)return;if(scene.animating&&scene.anim&&performance.now()>scene.anim.start+scene.anim.duration)scene.settleAnimation();if(onlineRole==='guest'){if(link?.open){retryPending();requestSnapshot(true);}else scheduleReconnect();}});
function scheduleBot(){clearTimeout(botTimer);if(!state||state.phase==='over'||onlineRole==='guest'||scene.animating)return;let p=state.players[G.actor(state)];if(p.bot){botTimer=setTimeout(()=>{try{apply(G.botAction(state),p.id);}catch(e){toast('Error del rival: '+e.message);}},state.lastAuction?.seq===state.seq?2400:state.phase==='auction'?1500:900);}}
function renderBoard(){
 scene.update(state,selected);clearTimeout(animationTimer);if(scene.animating&&scene.anim){const animation=scene.anim;animationTimer=setTimeout(()=>{if(state&&scene.anim===animation)scene.settleAnimation();},Math.max(0,animation.start+animation.duration-performance.now())+400);}director.render(scene.anim,scene.lastTime,state,T);if(scene.animating)show('drawer',false);
 $('tilePicker').value=String(selected);
 $('turnLabel').textContent=state.phase==='over'?'Partida finalizada':'Turno de '+state.players[G.actor(state)].name;
 $('sceneDice').textContent=scene.animating?'Lanzamiento y recorrido…':state.lastRoll?'Dados: '+state.dice.join(' + ')+' = '+state.dice.reduce((a,b)=>a+b,0):'Dados: —';
 show('cardFlash',false);
 $('cardFlash').textContent=state.lastCard?'✦ '+state.lastCard.title:'';
}
function btn(label,type,cls='primary',args='',disabled=false){return '<button class="'+cls+'" data-act="'+type+'" '+args+(disabled?' disabled':'')+'>'+label+'</button>';}
function outcomeHTML(s,p){
 let r=s.lastOutcome,delta=r&&r.player===p.id?r.delta:0,notes=r&&r.player===p.id?r.messages:[];let message=notes.length?notes.filter(x=>!x.includes(' lanza ')).slice(-3).map(esc).join(' · '):esc(s.log[0]||'');
 if(!message)message='La casilla quedó resuelta.';
 let amount=delta?'<span class="delta '+(delta>0?'positive':'negative')+'">'+(delta>0?'+':'−')+fmt(Math.abs(delta))+'</span><span class="note">Cambio neto de tu saldo.</span>':'';
 return '<div class="outcome">'+amount+'<div>'+message+'</div></div>';
}
function throwHint(){return '<p class="grab-instruction">Agarra cualquiera de los dos dados en el tablero, arrástralos y suéltalos para lanzar.</p>';}
function deedDetails(t){if(t.type==='property')return '<div class="deed-rents"><div><span>Alquiler base</span><b>'+fmt(t.base)+'</b></div><div><span>Distrito completo</span><b>'+fmt(t.base*2)+'</b></div>'+[3,7,14,23,35].map((v,i)=>'<div><span>'+(i===4?'Torre':(i+1)+' edificio'+(i?'s':''))+'</span><b>'+fmt(Math.round(t.base*v))+'</b></div>').join('')+'<div><span>Construcción</span><b>'+fmt(t.build)+'</b></div><div class="deed-mortgage"><span>Hipoteca</span><b>'+fmt(Math.floor(t.price/2))+'</b></div></div>';
 if(t.type==='hub')return '<div class="deed-rents">'+[25,50,100,200].map((x,i)=>'<div><span>'+(i+1)+' ferrocarril'+(i?'es':'')+'</span><b>'+fmt(x)+'</b></div>').join('')+'<div><span>Hipoteca</span><b>'+fmt(Math.floor(t.price/2))+'</b></div></div>';
 if(t.type==='service')return '<div class="deed-rents"><div><span>Un servicio</span><b>4 × dados</b></div><div><span>Dos servicios</span><b>10 × dados</b></div><div><span>Hipoteca</span><b>'+fmt(Math.floor(t.price/2))+'</b></div></div>';
 return '';}
function titleDeed(t){return '<div class="title-deed" style="--deed:'+(colors[t.group]||'#70989a')+'"><div class="deed-heading"><span>TÍTULO DE PROPIEDAD</span><h3>'+esc(t.name)+'</h3></div>'+artImg(artKey(t),'deed-art')+'<div class="deed-price"><span>Precio de compra</span><strong>'+fmt(t.price)+'</strong></div>'+deedDetails(t)+'</div>';}
const deedColor=t=>colors[t.group]||(t.type==='hub'?'#9cadbd':'#7dc9cd');
const districtNames={coral:'Coral',mint:'Menta',gold:'Ámbar',violet:'Violeta',blue:'Azul',pink:'Rosa',teal:'Turquesa',navy:'Índigo'};
function deedCategory(t){return t.type==='hub'?'Ferrocarril':t.type==='service'?'Servicio':'Distrito '+(districtNames[t.group]||t.group);}
function miniDeed(t,prefix=null){
 let rent=t.type==='property'?fmt(t.base):t.type==='hub'?'$25–$200':'4× / 10× dados';
 return '<'+(prefix?'label':'article')+' class="mini-deed'+(prefix?' selectable-deed':'')+'" style="--deed:'+deedColor(t)+'">'+(prefix?'<input class="deed-check" type="checkbox" name="'+prefix+'" value="'+t.id+'" aria-label="Seleccionar '+esc(t.name)+'">':'')+'<span class="mini-deed-top"><small>'+esc(deedCategory(t))+'</small><strong>'+esc(t.name)+'</strong></span><span class="mini-deed-body">'+artImg(artKey(t),'mini-deed-art')+'<span class="mini-deed-line"><span>Valor</span><b>'+fmt(t.price)+'</b></span><span class="mini-deed-line"><span>Alquiler</span><b>'+rent+'</b></span></span>'+(prefix?'<span class="mini-deed-select"><i></i><span class="unselected-label">Seleccionar</span><span class="selected-label">Seleccionada</span></span>':'')+'</'+(prefix?'label':'article')+'>';
}
function tradeSide(title,ids,cash){return '<section class="trade-response-side"><h4>'+title+'</h4><div class="trade-cash-summary">Efectivo <strong>'+fmt(cash)+'</strong></div><div class="trade-cards">'+(ids.length?ids.map(i=>miniDeed(T[i])).join(''):'<p class="trade-empty">Sin propiedades</p>')+'</div></section>';}
function auctionGavel(){return '<div class="auction-hammer" aria-hidden="true"><span class="hammer-rays"></span><span class="hammer-block"></span><span class="hammer-swing"><i class="hammer-handle"></i><i class="hammer-head"></i><i class="hammer-band"></i></span></div>';}
function auctionHTML(s,p,d){
 const a=s.auction,t=T[a.asset],e=a.history?.at(-1),min=a.bid+10,hasLeader=a.leader!==null,latest=e?.seq===s.seq?e:null;
 const status=hasLeader?'Mejor oferta':'Sin ofertas',leader=hasLeader?esc(s.players[a.leader].name)+' lidera la puja':'La primera oferta empieza en '+fmt(min);
 return '<div class="auction-stage"><header class="auction-header">'+auctionGavel()+'<div><span class="auction-kicker">Subasta en vivo</span><h3>'+esc(t.name)+'</h3><p>Los jugadores compiten por esta propiedad.</p></div><span class="auction-live-dot" aria-label="Subasta abierta"></span></header><div class="auction-layout"><div class="auction-lot"><span class="auction-section-label">Propiedad en juego</span>'+miniDeed(t)+'<div class="auction-activity" aria-live="polite"><span class="auction-section-label">Últimas pujas</span>'+((a.history||[]).slice(-3).reverse().map((h,i)=>'<div class="auction-event'+(i===0?' fresh':'')+'"><span>'+esc(s.players[h.player].name)+'</span><b>'+ (h.type==='bid'?fmt(h.amount):'Se retira')+'</b></div>').join('')||'<span class="auction-na">Esperando la primera oferta.</span>')+'</div></div><div class="auction-main"><div class="auction-price'+(latest?.type==='bid'?' new-bid':'')+'" aria-live="polite"><span>'+status+'</span><strong>'+fmt(a.bid)+'</strong><span>'+leader+'</span></div><div class="auction-players">'+s.players.filter(x=>!x.out).map(x=>{let active=a.active.includes(x.id),turn=x.id===a.turn,lead=x.id===a.leader;return '<div class="auction-player '+(turn?'bidder-turn ':'')+(lead?'bidder-leading ':'')+(!active?'bidder-out':'')+'" style="--bidder:'+x.color+'"><img src="assets/'+['auto','sombrero','bota','velero'][x.id]+'.webp" alt=""><div><strong>'+esc(x.name)+'</strong><small>'+(!active?'Retirado':lead?'Mejor oferta':turn?'Le toca ofertar':'En espera')+'</small></div><b>'+fmt(x.cash)+'</b></div>';}).join('')+'</div><div class="auction-controls"><div class="auction-turn">Turno de <b>'+esc(p.name)+'</b></div><label for="bidAmount">Tu oferta · Mínimo '+fmt(min)+'</label><input id="bidAmount" aria-label="Monto de la oferta" type="number" min="'+min+'" max="'+p.cash+'" step="1" value="'+min+'" '+(d||p.cash<min?'disabled':'')+'><div class="auction-increments" aria-label="Seleccionar monto rápido">'+[10,50,100].map(n=>btn(fmt(a.bid+n),'bidPreset','secondary','data-bid="'+(a.bid+n)+'"',d||p.cash<a.bid+n)).join('')+'</div><div class="auction-buttons">'+btn('Hacer oferta','bid','primary','id="confirmBid"',d||p.cash<min)+btn('Retirarme','passBid','secondary','',d)+'</div><p class="auction-note">La subasta termina cuando los demás se retiran. No hay límite de tiempo.</p></div></div></div></div>';
}
function auctionResultHTML(s,p,d){
 let a=s.lastAuction,t=T[a.asset],won=a.winner!==null,w=won?s.players[a.winner]:null;
 return '<div class="auction-stage auction-result '+(won?'sold':'unsold')+'"><header class="auction-header">'+auctionGavel()+'<div><span class="auction-kicker">Subasta finalizada</span><h3>'+ (won?'¡Vendida!':'Sin ofertas')+'</h3><p>'+esc(t.name)+'</p></div></header><div class="auction-result-layout">'+miniDeed(t)+'<div class="auction-result-detail">'+(won?'<img class="auction-winner-portrait" src="assets/'+['auto','sombrero','bota','velero'][w.id]+'.webp" alt=""><strong class="auction-winner">'+esc(w.name)+'</strong><span>Nuevo propietario</span><strong class="auction-final-price">'+fmt(a.amount)+'</strong>':'<strong class="auction-winner">Propiedad disponible</strong><p>Nadie hizo una oferta.</p>')+'</div></div><p>Continúa el turno de <b>'+esc(p.name)+'</b>.</p><div class="auction-buttons">'+btn('Continuar','dismissAuction','primary')+'</div></div>';
}
function auctionAudio(s){let e=s.auction?.history?.at(-1);if(s.lastAuction?.seq===s.seq)return sound(s.lastAuction.winner===null?'auction-empty':'auction-sold');if(s.phase!=='auction')return;if(e?.seq===s.seq)return sound(e.type==='bid'?'auction-bid':'auction-pass');if(s.auction.bid===0&&!(s.auction.history||[]).length)sound('auction-open');}
function renderActions(){let s=state,p=s.players[G.actor(s)],allowed=canAct(),d=!allowed,html='',result=s.phase==='manage'&&s.lastAuction?.seq===s.seq&&dismissedAuctionSeq!==s.seq,auction=s.phase==='auction'||result;$('game').classList.toggle('auction-live',auction);$('decisionPanel').classList.toggle('is-auction',auction);$('decisionPanel').classList.toggle('is-trade-response',s.phase==='trade');$('phaseTag').textContent=phaseNames[s.phase]||s.phase;$('decisionPanel').classList.toggle('is-deed',s.phase==='buy');$('decisionPanel').classList.toggle('is-grab',s.phase==='roll'||s.phase==='manage'&&s.extra&&!result);
 if(s.phase==='over'){let winner=s.players[s.winner];html='<h3>¡'+esc(winner?.name||'Partida terminada')+'!</h3><p>Patrimonio final: '+fmt(winner?G.worth(s,winner):0)+'.</p>'+btn('Volver al menú','exit');}
 else if(s.phase==='roll'){html='<h3>¡Turno de '+esc(p.name)+'!</h3><p>'+(p.detained?'Estás en la cárcel. Intento '+(p.wait+1)+' de 3.':'Los dados están listos.')+'</p>'+throwHint()+btn('Lanzar dados','roll','secondary','',d)+(p.detained?btn('Pagar $50 y salir','release','secondary','',d||p.cash<50)+(p.passes?btn('Usar pase de movilidad','releasePass','secondary','',d):''):'');}
 else if(s.phase==='buy'){let t=T[p.pos];html=titleDeed(t)+'<div class="deed-actions">'+btn('Comprar','buy','primary','',d||p.cash<t.price)+btn('Subastar','decline','secondary','',d)+'</div>';}
 else if(s.phase==='auction'){html=auctionHTML(s,p,d);}
 else if(result){html=auctionResultHTML(s,p,d);}
 else if(s.phase==='manage'){let title=s.lastOutcome?.type==='buy'?'¡Propiedad adquirida!':s.lastCard&&s.lastCard.seq===s.lastRoll?.seq?s.lastCard.title:T[p.pos].name;html='<h3>'+esc(title)+'</h3>'+outcomeHTML(s,p)+'<p>'+(s.extra&&!p.detained?'¡Sacaste dobles! Puedes lanzar otra vez.':p.detained?'Estás en la cárcel. Termina el turno; podrás intentar salir cuando te vuelva a tocar.':'La casilla está resuelta. Puedes negociar o ceder el turno.')+'</p>'+(s.extra&&!p.detained?throwHint():'')+btn(s.extra&&!p.detained?'Lanzar otra vez':'Terminar turno',s.extra&&!p.detained?'reroll':'end','primary','',d)+btn('Intercambiar','tradeModal','secondary','',d);}
 else if(s.phase==='debt'){let debt=s.debt;html='<h3>Pago pendiente</h3><p>'+esc(p.name)+' debe <b>'+fmt(debt.amount)+'</b> por '+esc(debt.why)+'. Faltan '+fmt(Math.max(0,debt.amount-p.cash))+'. Abre Propiedades para vender mejoras o hipotecar.</p>'+btn('Ver propiedades','openProperties','secondary','',d)+btn('Declarar quiebra','bankrupt','danger','',d);}
 else if(s.phase==='trade'){let t=s.trade;html='<div class="trade-response"><h3>Oferta de '+esc(s.players[t.from].name)+'</h3><p>Para '+esc(s.players[t.to].name)+'</p><div class="trade-response-grid">'+tradeSide('Recibe '+esc(p.name),t.give,t.giveCash)+tradeSide('Entrega '+esc(p.name),t.take,t.takeCash)+'</div><div class="auction-buttons">'+btn('Aceptar intercambio','acceptTrade','primary','',d)+btn('Rechazar','rejectTrade','secondary','',d)+'</div></div>';}
 if(s.phase!=='over'&&!allowed&&!scene.animating)html+='<p class="empty">'+(onlineRole==='guest'&&(!link?.open||!guestReady)?'Reconectando o sincronizando la partida…':onlineRole==='guest'&&pending?'Confirmando tu jugada…':offlinePlayers.has(p.id)?esc(p.name)+' se está reconectando…':p.bot?'El rival está decidiendo…':'Esperando a '+esc(p.name)+'…')+'</p>';
 $('actions').innerHTML=html;
}
function renderDetail(){let t=T[selected],a=state.assets[selected],p=a&&a.owner!==null?state.players[a.owner]:null,info=(k,v)=>'<div class="prop-line"><span>'+k+'</span><strong>'+v+'</strong></div>',body='';
 if(a){body+=artImg(artKey(t),'detail-art')+deedDetails(t);body+=info('Precio',fmt(t.price))+info('Propietario',p?esc(p.name):'Disponible')+info('Alquiler',fmt(p?G.rent(state,t.id):t.base||0)) +info('Hipoteca',a.mortgaged?'Activa':fmt(Math.floor(t.price/2)));if(t.type==='property'){body+=info('Mejoras',a.level===5?'Torre':a.level+' / 5')+info('Construcción',fmt(t.build));}
 if(p&&p.id===localId()&&canAct()&&['manage','debt'].includes(state.phase)){let buttons=[];if(t.type==='property'&&!a.mortgaged&&state.phase==='manage')buttons.push(btn('Mejorar','build','secondary','data-asset="'+t.id+'"',!G.complete(state,p.id,t)||a.level===5||a.level!==Math.min(...G.groups(t).map(x=>state.assets[x.id].level))||p.cash<t.build));if(a.level)buttons.push(btn('Vender mejora','sell','secondary','data-asset="'+t.id+'"',a.level!==Math.max(...G.groups(t).map(x=>state.assets[x.id].level))));if(a.mortgaged)buttons.push(btn('Rescatar','redeem','secondary','data-asset="'+t.id+'"',p.cash<Math.ceil(Math.floor(t.price/2)*1.1)));else buttons.push(btn('Hipotecar','mortgage','secondary','data-asset="'+t.id+'"',t.type==='property'&&G.groups(t).some(x=>state.assets[x.id].level)));body+='<div class="property-buttons">'+buttons.join('')+'</div>';}}
 else body=artImg(artKey(t),'detail-art')+'<p class="empty">'+(t.id===8?'Si estás de visita, no tienes penalización. Si estás detenido, debes obtener dobles, pagar o usar un pase.':({start:'Recibe $200 al completar una vuelta.',rest:'Una casilla de descanso. No se cobra alquiler.',card:'Roba un evento del mazo urbano.',tax:'Paga '+fmt(t.fee)+' a la ciudad.',detain:'Ve directamente a la cárcel, sin cobrar por pasar la salida.'}[t.type]||''))+'</p>';
 $('tileDetail').innerHTML='<div class="property"><div class="property-name" style="--group:'+(colors[t.group]||'#a6c5c7')+'">'+esc(t.name)+'</div><div class="property-body">'+body+'</div></div>';}
function renderAssets(){let id=viewPlayer??localId(),p=state.players[id]||state.players[0],mine=T.filter(t=>state.assets[t.id]?.owner===p.id);$('assets').innerHTML='<div class="empty">'+esc(p.name)+' · '+mine.length+' propiedades</div>'+ (mine.length?mine.map(t=>'<button data-tile="'+t.id+'" class="asset-row"><i style="--group:'+(colors[t.group]||'#acc7c6')+'"></i><span>'+esc(t.name)+'</span><b>'+fmt(t.price)+'</b></button>').join(''):'<p class="empty">Todavía no tiene propiedades.</p>');}
function playerCard(p,s){
 const mine=T.filter(t=>s.assets[t.id]?.owner===p.id),districts=[...new Set(T.filter(t=>t.group).map(t=>t.group)), 'hub','service'];
 const groups=districts.map(group=>{let items=T.filter(t=>t.group===group||t.type===group);return '<div class="ownership-column" aria-label="'+esc(group)+'">'+items.map(t=>{let asset=s.assets[t.id],owned=asset?.owner===p.id;return '<i title="'+esc(t.name)+(owned?' · adquirida':' · no adquirida')+'" class="'+(owned?'owned':'available')+(asset?.mortgaged&&owned?' mortgaged':'')+'" style="--property-color:'+(colors[t.group]||(group==='hub'?'#c2d0d6':'#7dc9cd'))+'"></i>';}).join('')+'</div>';}).join('');
 let active=p.id===s.current,portrait=['auto','sombrero','bota','velero'][p.id];
 return '<article class="player deluxe-player '+(active?'current ':'')+(p.out?'out':'')+'" style="--player:'+p.color+'"><div class="player-card-header"><button class="player-top" data-view="'+p.id+'" aria-label="Ver cartera de '+esc(p.name)+'"><img class="avatar token-portrait" src="assets/'+portrait+'.webp" alt="" draggable="false"><span class="player-identity"><strong class="player-name">'+esc(p.name)+'</strong><span class="player-meta">'+(p.out?'En quiebra':p.detained?'En la cárcel':active?'En turno':p.bot?'Rival IA':onlineRole&&p.id===myId?'Tú':'Jugador')+'</span></span></button><strong class="player-money">'+fmt(p.cash)+'</strong></div><div class="player-ownership" aria-label="Propiedades adquiridas">'+groups+'</div><div class="player-tiles"><span>'+mine.length+' propiedades</span><span>Patrimonio '+fmt(G.worth(s,p))+'</span></div></article>';
}
function render(){if(!state)return;let s=state; if(renderedSeq!==s.seq){if(renderedSeq!==-1)auctionAudio(s);selected=s.phase==='auction'?s.auction.asset:s.players[s.current].pos;viewPlayer=null;} $('roundBadge').textContent='Ronda '+s.round+(s.limit?' / '+s.limit:'');$('roundText').textContent=s.players.filter(p=>!p.out).length+' activos';$('players').innerHTML=s.players.map(p=>playerCard(p,s)).join('');$('log').innerHTML=s.log.map(l=>'<div class="log-entry">'+esc(l)+'</div>').join('');renderBoard();renderActions();renderDetail();renderAssets();renderedSeq=s.seq;syncMusic();if(!scene.animating)narrator.update(s,T);updateChat();save();scheduleBot();}
function propertiesList(id,prefix){
 let ts=T.filter(t=>{let a=state.assets[t.id];return a&&a.owner===id&&!a.mortgaged&&!a.level&&(t.type!=='property'||G.groups(t).every(x=>!state.assets[x.id].level));});
 return '<div class="trade-cards">'+(ts.length?ts.map(t=>miniDeed(t,prefix)).join(''):'<p class="trade-empty">No hay propiedades disponibles para negociar.</p>')+'</div>';
}
function tradeModal(){
 let from=localId(),others=state.players.filter(p=>!p.out&&p.id!==from);if(!others.length)return;
 modal('<div class="trade-shell"><h2>Proponer intercambio</h2><p class="trade-intro">Selecciona las escrituras que quieras intercambiar. Las propiedades conservan el color de su distrito.</p><label for="tradeTo">Negociar con</label><select id="tradeTo">'+others.map(p=>'<option value="'+p.id+'">'+esc(p.name)+'</option>').join('')+'</select><div class="trade-grid"><section class="trade-column"><div class="trade-column-heading"><h3>Entregas</h3><span id="giveCount">0 seleccionadas</span></div><label for="giveCash">Dinero de '+esc(state.players[from].name)+'</label><input type="number" id="giveCash" min="0" step="1" value="0" max="'+state.players[from].cash+'">'+propertiesList(from,'give')+'</section><section class="trade-column"><div class="trade-column-heading"><h3>Recibes</h3><span id="takeCount">0 seleccionadas</span></div><label for="takeCash" id="takeLabel">Dinero</label><input type="number" id="takeCash" min="0" step="1" value="0"><div id="tradeOther"></div></section></div><div class="trade-footer"><p id="tradeSummary" aria-live="polite">Selecciona una propiedad o agrega dinero.</p><button id="sendTrade" class="primary wide" disabled>Enviar propuesta</button></div></div>','trade');
 const vals=name=>[...document.querySelectorAll('#modal input[name="'+name+'"]:checked')].map(n=>+n.value);
 const refresh=()=>{let give=vals('give'),take=vals('take'),g=$('giveCash'),t=$('takeCash'),gc=+g.value,tc=+t.value;
 $('giveCount').textContent=give.length+' seleccionada'+(give.length===1?'':'s');$('takeCount').textContent=take.length+' seleccionada'+(take.length===1?'':'s');
 let valid=g.value!==''&&t.value!==''&&Number.isInteger(gc)&&Number.isInteger(tc)&&gc>=0&&tc>=0&&gc<=+g.max&&tc<=+t.max;
 $('sendTrade').disabled=!valid||!(give.length+take.length+gc+tc);
 $('tradeSummary').textContent=!valid?'Revisa que el efectivo esté dentro de los saldos disponibles.':give.length+' propiedad(es) y '+fmt(gc)+' a cambio de '+take.length+' propiedad(es) y '+fmt(tc)+'.';
 };
 let update=()=>{let other=state.players[+$('tradeTo').value];$('tradeOther').innerHTML=propertiesList(other.id,'take');$('takeLabel').textContent='Dinero de '+other.name;$('takeCash').max=other.cash;$('takeCash').value='0';refresh();};
 $('tradeTo').onchange=update;$('giveCash').oninput=refresh;$('takeCash').oninput=refresh;$('modalContent').onchange=refresh;update();
 $('sendTrade').onclick=()=>{if($('sendTrade').disabled)return;let a={type:'trade',to:+$('tradeTo').value,give:vals('give'),take:vals('take'),giveCash:+$('giveCash').value,takeCash:+$('takeCash').value};$('modalContent').onchange=null;$('modal').close();act(a);};
}
$('portfolioBtn').onclick=()=>{if(!state)return;modal('<h2>Patrimonio de la ciudad</h2>'+state.players.map(p=>'<h3>'+esc(p.name)+' · '+fmt(G.worth(state,p))+'</h3><p>'+T.filter(t=>state.assets[t.id]?.owner===p.id).map(t=>esc(t.name)+(state.assets[t.id].mortgaged?' (hipotecada)':'')).join(' · ')+'</p>').join(''));};
$('game').addEventListener('click',ev=>{let b=ev.target.closest('button');if(!b||!state)return;if(b.dataset.tile!==undefined){selectTile(+b.dataset.tile);return;}if(b.dataset.view!==undefined){viewPlayer=+b.dataset.view;renderAssets();openDrawer('property');return;}let type=b.dataset.act;if(!type)return;if(type==='exit'){closeGame();return;}if(type==='dismissAuction'){dismissedAuctionSeq=state.seq;renderActions();syncMusic();return;}if(type==='openProperties'){openDrawer('property');return;}if(type==='tradeModal'){if(canAct())tradeModal();return;}if(type==='bidPreset'){if(canAct()&&state.phase==='auction'){$('bidAmount').value=b.dataset.bid;updateBidButton();}return;}if(type==='bankrupt'&&!confirm('¿Declarar la quiebra? Saldrás de la partida.'))return;let a={type};if(type==='releasePass')a={type:'release',pass:true};if(type==='bid')a.amount=+$('bidAmount').value;if(b.dataset.asset)a.asset=+b.dataset.asset;act(a);});
function updateBidButton(){let field=$('bidAmount'),b=$('confirmBid');if(!field||!b||state?.phase!=='auction')return;let n=+field.value;b.disabled=!canAct()||field.value===''||!Number.isInteger(n)||n<state.auction.bid+10||n>state.players[G.actor(state)].cash;}
$('game').addEventListener('input',e=>{if(e.target.id==='bidAmount')updateBidButton();});
function hostChat(id,text){if(typeof text!=='string'||!state?.players[id])return;text=text.trim().slice(0,180);if(!text)return;let m={name:state.players[id].name,text};chatEntries.unshift(m);chatEntries=chatEntries.slice(0,35);broadcast({type:'chat',...m});updateChat();}
let chatPanel=document.createElement('section');chatPanel.className='panel chat-panel hidden';chatPanel.innerHTML='<h2>Chat de sala</h2><div id="chatMessages" style="max-height:120px;overflow:auto"></div><form id="chatForm" style="display:flex;gap:5px;margin-top:8px"><input id="chatInput" maxlength="180" autocomplete="off" placeholder="Mensaje…" aria-label="Mensaje de chat" style="min-width:0;width:100%;border:1px solid #40536b;border-radius:6px;padding:6px;background:#101c2c;color:white"><button class="small-btn" type="submit" aria-label="Enviar mensaje">➤</button></form>';document.querySelector('.leftside').appendChild(chatPanel);
function updateChat(){chatPanel.classList.toggle('hidden',!onlineRole);$('chatMessages').innerHTML=chatEntries.length?chatEntries.map(m=>'<div class="log-entry"><b>'+esc(m.name)+':</b> '+esc(m.text)+'</div>').join(''):'<p class="empty">Envía un mensaje a la sala.</p>';}
$('chatForm').onsubmit=e=>{e.preventDefault();let text=$('chatInput').value.trim();if(!text)return;if(onlineRole==='host')hostChat(myId,text);else if(link?.open)send(link,{type:'chat',text});else{toast('No tienes conexión.');return;}$('chatInput').value='';};
