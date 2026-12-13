const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_, res) => res.json({ ok: true, rooms: rooms.size }));
const rooms = new Map();
const names = ['Moss','Pixel','Bean','Sunny','Clover','Pip','Maple','Nova'];
const colors = ['#e58b66','#76a7d8','#d8b45e','#8cba91','#b18bd1','#e28eae'];
function cleanName(v){ return String(v||'Player').replace(/[<>]/g,'').slice(0,16) || 'Player'; }
function roomCode(){ return Math.random().toString(36).slice(2,6).toUpperCase(); }
function makeRoom(game){ return { code: roomCode(), game, host:null, started:false, players:{}, state:{scores:{},round:1,phase:'lobby',drawingWord:null,drawingGuesses:[]}, created:Date.now() }; }
function publicRoom(r){ return { code:r.code,game:r.game,host:r.host,started:r.started,players:Object.values(r.players).map(p=>({id:p.id,name:p.name,color:p.color,ready:p.ready,role:p.role,score:p.score,captured:!!p.captured})),state:{...r.state,drawingWord:undefined} }; }
function emitRoom(r){ io.to(r.code).emit('room:update',publicRoom(r)); }
function addPoints(r,id,points,reason){ const p=r.players[id]; if(!p||!Number.isFinite(points)) return; const n=Math.max(-100,Math.min(500,Math.round(points))); p.score=Math.max(0,p.score+n); r.state.feed=[{name:p.name,points:n,reason:String(reason||'Game action').slice(0,60),at:Date.now()},...(r.state.feed||[])].slice(0,8); emitRoom(r); }
io.on('connection', socket=>{
 socket.on('room:create',({game,name})=>{ if(!['drawing','hunter','coffee','tree'].includes(game))return; const r=makeRoom(game); r.host=socket.id; r.players[socket.id]={id:socket.id,name:cleanName(name),color:colors[Math.floor(Math.random()*colors.length)],ready:true,score:0,role:null,pos:{x:500,y:300},captured:false}; rooms.set(r.code,r); socket.join(r.code); socket.data.room=r.code; socket.emit('room:joined',publicRoom(r)); emitRoom(r); });
 socket.on('room:join',({code,name})=>{ const r=rooms.get(String(code||'').toUpperCase()); if(!r||r.started||Object.keys(r.players).length>=8){socket.emit('room:error','Room unavailable, full, or already started.');return;} r.players[socket.id]={id:socket.id,name:cleanName(name),color:colors[Math.floor(Math.random()*colors.length)],ready:false,score:0,role:null,pos:{x:500,y:300},captured:false}; socket.join(r.code);socket.data.room=r.code;socket.emit('room:joined',publicRoom(r));emitRoom(r); });
 socket.on('player:ready',ready=>{const r=rooms.get(socket.data.room);if(!r)return;r.players[socket.id].ready=!!ready;emitRoom(r);});
 socket.on('room:start',()=>{const r=rooms.get(socket.data.room);if(!r||r.host!==socket.id)return;if(Object.keys(r.players).length<1||Object.values(r.players).some(p=>!p.ready))return; r.started=true;r.state.phase='playing'; const ids=Object.keys(r.players); if(r.game==='hunter'&&ids.length>1){ids.forEach((id,i)=>r.players[id].role=i===0?'hunter':'survivor');} if(r.game==='drawing'){r.state.drawer=ids[0];r.state.drawingWord=null;r.state.drawingGuesses=[];} emitRoom(r);io.to(r.code).emit('game:start',{room:publicRoom(r)});});
 socket.on('game:event',data=>{const r=rooms.get(socket.data.room);if(!r||!r.started||!data||typeof data!=='object')return; const p=r.players[socket.id]; if(!p)return;
  if(data.type==='score'){const n=Number(data.points);if(Number.isFinite(n)&&Math.abs(n)<=200)addPoints(r,socket.id,n,data.reason);}
  else if(data.type==='drawing:stroke'&&r.game==='drawing'){socket.to(r.code).emit('drawing:stroke',data.stroke);}
  else if(data.type==='drawing:clear'&&r.game==='drawing'){socket.to(r.code).emit('drawing:clear');}
  else if(data.type==='drawing:choose'&&r.game==='drawing'&&r.state.drawer===socket.id){r.state.drawingWord=String(data.word||'').toLowerCase().slice(0,40);r.state.drawingGuesses=[];socket.emit('drawing:chosen',r.state.drawingWord);socket.to(r.code).emit('drawing:round',{drawer:p.name,masked:true});}
  else if(data.type==='drawing:guess'&&r.game==='drawing'){const guess=String(data.text||'').slice(0,80);io.to(r.code).emit('drawing:guess',{name:p.name,text:guess});if(r.state.drawingWord&&guess.trim().toLowerCase()===r.state.drawingWord&&socket.id!==r.state.drawer&&!r.state.drawingGuesses.includes(socket.id)){r.state.drawingGuesses.push(socket.id);const vals=[100,75,50,25],pts=vals[Math.min(3,r.state.drawingGuesses.length-1)];addPoints(r,socket.id,pts,'Correct drawing guess');addPoints(r,r.state.drawer,20,'Successful drawing');io.to(r.code).emit('drawing:correct',{id:socket.id,name:p.name,points:pts});}}
  else if(data.type==='position'&&['hunter','coffee'].includes(r.game)){const x=Math.max(0,Math.min(1000,Number(data.x)||0)),y=Math.max(0,Math.min(620,Number(data.y)||0));p.pos={x,y};socket.to(r.code).emit('player:position',{id:socket.id,x,y,dir:data.dir==='left'?'left':'right',moving:!!data.moving});}
  else if(data.type==='hunter:capture'&&r.game==='hunter'&&p.role==='hunter'){const target=r.players[String(data.target||'')];if(target&&target.role==='survivor'&&!target.captured&&Math.hypot((p.pos?.x||0)-(target.pos?.x||0),(p.pos?.y||0)-(target.pos?.y||0))<65){target.captured=true;addPoints(r,socket.id,100,'Survivor captured');io.to(r.code).emit('hunter:captured',{id:target.id,name:target.name});}}
  else if(data.type==='world:event'){socket.to(r.code).emit('world:event',{from:p.name,event:String(data.event||'').slice(0,80)});}
 });
 socket.on('disconnect',()=>{const r=rooms.get(socket.data.room);if(!r)return;delete r.players[socket.id];if(!Object.keys(r.players).length)rooms.delete(r.code);else{if(r.host===socket.id)r.host=Object.keys(r.players)[0];emitRoom(r);}});
});
const PORT=process.env.PORT||3000;server.listen(PORT,()=>console.log(`PlayTogether running at http://localhost:${PORT}`));
