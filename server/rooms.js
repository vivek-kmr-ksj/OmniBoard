import {examList,examAction} from './exams.js';
import {live} from './live.js';
import {id,string,fail,hash} from './core.js';
const streams=new Map();
function broadcast(room){for(const res of streams.get(room)||[])res.write('data: changed\n\n');}
export function classroom({db,p,m,b,u,res,req,ok,raw}){
 const get=(q,...args)=>db.prepare(q).get(...args),all=(q,...args)=>db.prepare(q).all(...args),run=(q,...args)=>db.prepare(q).run(...args);
 const [, , ,roomId,action]=p.split('/');
 if(!roomId&&m==='GET')return ok(all('SELECT r.* FROM rooms r JOIN members m ON m.room=r.id WHERE m.user=? ORDER BY m.joined DESC',u.id));
 if(!roomId&&m==='POST'){
 if(!['teacher','admin'].includes(u.role))fail(403,'A teacher account is required.');
 const name=string(b.name,90),rid=id();db.exec('BEGIN');try{run('INSERT INTO rooms(id,owner,name,code) VALUES(?,?,?,?)',rid,u.id,name,id().slice(0,10));run('INSERT INTO members VALUES(?,?,?)',rid,u.id,Date.now());db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}return ok({id:rid});
 }
 if(roomId==='join'&&m==='POST'){const r=get('SELECT id FROM rooms WHERE code=?',string(b.code,20).toLowerCase());if(!r)fail(404,'Class code not found.');run('INSERT OR IGNORE INTO members VALUES(?,?,?)',r.id,u.id,Date.now());broadcast(r.id);return ok(r);}
 const room=get('SELECT r.* FROM rooms r JOIN members m ON m.room=r.id WHERE r.id=? AND m.user=?',roomId,u.id);if(!room)fail(404,'Classroom not found.');
 const owner=room.owner===u.id;
 if(['media-events','signal'].includes(action))return live({action,db,req,res,m,b,u,room,raw,ok});
 if(action==='events'&&m==='GET'){
 res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store','Connection':'keep-alive'});res.write('data: connected\n\n');
 if(!streams.has(roomId))streams.set(roomId,new Set());streams.get(roomId).add(res);
 const beat=setInterval(()=>{if(!get('SELECT 1 FROM tokens WHERE hash=? AND expires>?',hash(raw),Date.now()))res.end();else res.write(': heartbeat\n\n');},15000);
 req.on('close',()=>{clearInterval(beat);const s=streams.get(roomId);s?.delete(res);if(!s?.size)streams.delete(roomId);});return;
 }
 if(!action&&m==='GET'){
 const posts=all("SELECT p.id,p.body,p.kind,p.created,u.name FROM posts p JOIN users u ON p.user=u.id WHERE room=? AND kind NOT IN ('board','clear') ORDER BY p.id DESC LIMIT 200",roomId).reverse();
 const tasks=all('SELECT id,title,prompt,deadline,answer IS NOT NULL AS automatic FROM tasks WHERE room=?',roomId);
 const submissions=all('SELECT s.*,u.name FROM submissions s JOIN tasks t ON s.task=t.id JOIN users u ON s.user=u.id WHERE t.room=? AND (?=1 OR s.user=?)',roomId,+owner,u.id);
 const strokes=all("SELECT body FROM posts WHERE room=? AND kind='board' AND id>COALESCE((SELECT MAX(id) FROM posts WHERE room=? AND kind='clear'),0) ORDER BY id",roomId,roomId).map(s=>JSON.parse(s.body));
 const polls=all('SELECT * FROM polls WHERE room=? ORDER BY rowid DESC',roomId).map(p=>({...p,choices:JSON.parse(p.choices),totals:all('SELECT choice,count(*) n FROM votes WHERE poll=? GROUP BY choice',p.id),myChoice:get('SELECT choice FROM votes WHERE poll=? AND user=?',p.id,u.id)?.choice??null}));
 return ok({exams:examList(db,roomId,u.id,owner),polls,room,owner,posts,tasks,submissions,strokes,roster:all('SELECT u.name,u.role,EXISTS(SELECT 1 FROM attendance a WHERE a.room=m.room AND a.user=m.user AND day=?) present FROM members m JOIN users u ON m.user=u.id WHERE m.room=? ORDER BY u.name',new Date().toISOString().slice(0,10),roomId)});
 }
 if(m!=='POST')fail(405,'Unsupported method.');
 if(['new-exam','start-exam','answer-exam','finish-exam'].includes(action)){examAction(db,roomId,u.id,owner,action,b);broadcast(roomId);return ok({ok:true});}
 switch(action){
 case 'board-permission':
 if(!owner)fail(403,'Teacher access required.');
 run('UPDATE rooms SET student_board=? WHERE id=?',b.enabled===true?1:0,roomId);break;
 case 'polls':{
 if(!owner)fail(403,'Teacher access required.');
 if(!Array.isArray(b.choices)||b.choices.length<2||b.choices.length>8)fail(400,'Enter two to eight options.');
 const choices=b.choices.map(c=>string(c,100));if(new Set(choices).size!==choices.length)fail(400,'Options must be distinct.');
 run('INSERT INTO polls(id,room,question,choices) VALUES(?,?,?,?)',id(),roomId,string(b.question,500),JSON.stringify(choices));break;}
 case 'close-poll':if(!owner)fail(403,'Teacher access required.');run('UPDATE polls SET closed=1 WHERE id=? AND room=?',string(b.poll,80),roomId);break;
 case 'vote':{
 const p=get('SELECT * FROM polls WHERE id=? AND room=?',string(b.poll,80),roomId);
 if(!p||p.closed)fail(409,'Poll unavailable.');
 if(!Number.isInteger(b.choice)||b.choice<0||b.choice>=JSON.parse(p.choices).length)fail(400,'Invalid choice.');
 run('INSERT INTO votes VALUES(?,?,?) ON CONFLICT(poll,user) DO UPDATE SET choice=excluded.choice',p.id,u.id,b.choice);break;}
 case 'attendance':run('INSERT OR IGNORE INTO attendance VALUES(?,?,?)',roomId,u.id,new Date().toISOString().slice(0,10));break;
 case 'posts':{
 if(!['chat','hand','announcement','board','clear'].includes(b.kind))fail(400,'Unknown post type.');
 if((['announcement','clear'].includes(b.kind)||b.kind==='board'&&!room.student_board)&&!owner)fail(403,'Only the teacher can change the shared board.');
 let value=b.kind==='hand'?'Raised a hand':b.kind==='clear'?'Cleared the board':b.kind==='board'?JSON.stringify(b.points):string(b.text,2000);
 if(b.kind==='board'&&(!Array.isArray(b.points)||!b.points.length||b.points.length>3000||!b.points.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(n=>Number.isFinite(n)&&n>=0&&n<=1))))fail(400,'Invalid board stroke.');
 run('INSERT INTO posts(room,user,body,kind,created) VALUES(?,?,?,?,?)',roomId,u.id,value,b.kind,Date.now());break;}
 case 'tasks':{
 if(!owner)fail(403,'Only the teacher can assign work.');
 const due=b.deadline?Date.parse(b.deadline):null;if(b.deadline&&!Number.isFinite(due))fail(400,'Invalid deadline.');
 run('INSERT INTO tasks VALUES(?,?,?,?,?,?)',id(),roomId,string(b.title,120),string(b.prompt,3000),b.answer?string(b.answer,240):null,due);break;}
 case 'submit':{
 const t=get('SELECT * FROM tasks WHERE id=? AND room=?',string(b.task,80),roomId);if(!t)fail(404,'Task not found.');
 if(t.deadline&&Date.now()>t.deadline)fail(409,'The deadline has passed.');
 if(get('SELECT 1 FROM submissions WHERE task=? AND user=?',t.id,u.id))fail(409,'Already submitted.');
 const answer=string(b.answer,4000),grade=t.answer===null?null:Number(t.answer.trim().toLowerCase()===answer.toLowerCase())*100;
 run('INSERT INTO submissions VALUES(?,?,?,?,NULL)',t.id,u.id,answer,grade);break;}
 case 'grade':{
 if(!owner)fail(403,'Only the teacher can grade work.');
 if(!Number.isInteger(b.score)||b.score<0||b.score>100)fail(400,'Score must be 0 to 100.');
 if(!run('UPDATE submissions SET score=?,feedback=? WHERE task=? AND user=? AND task IN (SELECT id FROM tasks WHERE room=?)',b.score,string(b.feedback||'',700,0),string(b.task,80),string(b.user,80),roomId).changes)fail(404,'Submission not found.');break;}
 default:fail(404,'Unknown classroom action.');
 }
 broadcast(roomId);return ok({ok:true});
}
