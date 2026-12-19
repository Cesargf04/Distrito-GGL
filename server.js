'use strict';
// Servidor local opcional, sin dependencias. GitHub Pages usa archivos estáticos.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const files={'/':'index.html','/index.html':'index.html','/app.js':'app.js','/engine.js':'engine.js','/style.css':'style.css','/scene.js':'scene.js','/physics.js':'physics.js','/gesture.js':'gesture.js','/art.js':'art.js','/narrator.js':'narrator.js','/music.js':'music.js','/online.js':'online.js','/style3d.css':'style3d.css','/cinema.css':'cinema.css','/cinema.js':'cinema.js'};
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.mp3':'audio/mpeg'};
const port=Number(process.env.PORT)||3000;
function musicFile(req,res,file){
 fs.stat(file,(err,stat)=>{
  if(err||!stat.isFile()){res.writeHead(404);res.end('Pista no instalada');return;}
  const size=stat.size;let start=0,end=size-1,partial=false;
  res.setHeader('Accept-Ranges','bytes');
  const range=req.headers.range;
  if(range){
   const m=/^bytes=(\d*)-(\d*)$/.exec(range);
   if(!m||(!m[1]&&!m[2])||size===0){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return;}
   if(!m[1]){let suffix=Number(m[2]);start=Math.max(0,size-suffix);}
   else{start=Number(m[1]);if(m[2])end=Math.min(size-1,Number(m[2]));}
   if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||end<start||start>=size){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return;}
   partial=true;res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);
  }
  res.setHeader('Content-Length',Math.max(0,end-start+1));res.writeHead(partial?206:200);
  if(req.method==='HEAD'||size===0){res.end();return;}
  const stream=fs.createReadStream(file,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
 });
}
const server=http.createServer((req,res)=>{
 let url;try{url=new URL(req.url,'http://localhost');}catch{res.writeHead(400);res.end('Solicitud inválida');return;}
 const isMusic=/^\/assets\/music\/(inicio|ciudad|dados|tension|derrota)\.mp3$/.test(url.pathname);
 const file=files[url.pathname]||(/^\/assets\/[a-z0-9_-]+\.webp$/.test(url.pathname)||isMusic?url.pathname.slice(1):null);
 if(!file||!['GET','HEAD'].includes(req.method)){res.writeHead(404);res.end('No encontrado');return;}
 res.setHeader('Content-Type',types[path.extname(file)]);res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-cache');
 const absolute=path.join(__dirname,file);
 if(isMusic){musicFile(req,res,absolute);return;}
 fs.readFile(absolute,(err,data)=>{if(err){res.writeHead(err.code==='ENOENT'?404:500);res.end('No encontrado');return;}res.setHeader('Content-Length',data.length);res.end(req.method==='HEAD'?undefined:data);});
});
server.listen(port,'127.0.0.1',()=>console.log('Distrito GGL 3.5 disponible en http://127.0.0.1:'+port));
