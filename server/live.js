import {fail,id,string,hash} from './core.js';
const peers=new Map();
function event(peer,kind,payload){peer.res.write('event: '+kind+'\ndata: '+JSON.stringify(payload)+'\n\n');}
export function live({action,db,req,res,m,b,u,room,raw,ok}){
 if(action==='media-events'&&m==='GET'){
 const peer={id:id(),res,room:room.id,user:u.id,teacher:u.id===room.owner};
 peers.set(peer.id,peer);
 res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'});event(peer,'ready',{id:peer.id});
 for(const other of peers.values())if(other!==peer&&other.room===room.id&&other.teacher!==peer.teacher){
 if(peer.teacher)event(peer,'viewer',{id:other.id});else event(other,'viewer',{id:peer.id});
 }
 const beat=setInterval(()=>{if(!db.prepare('SELECT 1 FROM tokens WHERE hash=? AND expires>?').get(hash(raw),Date.now()))res.end();else res.write(': keepalive\n\n');},10000);
 req.on('close',()=>{clearInterval(beat);peers.delete(peer.id);for(const other of peers.values())if(other.room===room.id)event(other,'left',{id:peer.id});});
 return;
 }
 if(action!=='signal'||m!=='POST')fail(405,'Unsupported operation.');
 const sender=peers.get(string(b.from,80)),recipient=peers.get(string(b.to,80));
 if(!sender||sender.user!==u.id||sender.room!==room.id||!recipient||recipient.room!==room.id)fail(404,'Media session ended.');
 const type=sender.teacher?'offer':'answer';if(sender.teacher===recipient.teacher||b.type!==type)fail(403,'Invalid signaling direction.');
 event(recipient,'signal',{from:sender.id,type,sdp:string(b.sdp,80000)});return ok({ok:true});
}
