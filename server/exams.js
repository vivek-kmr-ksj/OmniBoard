import {string,id,fail} from './core.js';
function finish(db,e,a){
 const answer=JSON.parse(a.answers),questions=JSON.parse(e.questions);
 const score=Math.round(100*questions.filter((q,i)=>q.correct===answer[i]).length/questions.length);
 db.prepare('UPDATE attempts SET finished=?,score=? WHERE exam=? AND user=? AND finished IS NULL').run(Date.now(),score,e.id,a.user);
}
export function examList(db,room,user,owner){
 return db.prepare('SELECT * FROM exams WHERE room=? ORDER BY rowid DESC').all(room).map(e=>{
 const questions=JSON.parse(e.questions);
 let attempts=db.prepare('SELECT a.*,u.name FROM attempts a JOIN users u ON u.id=a.user WHERE exam=? AND (? OR user=?)').all(e.id,+owner,user);
 for(const a of attempts)if(!a.finished&&Date.now()>=a.started+60000*e.minutes)finish(db,e,a);
 attempts=db.prepare('SELECT a.*,u.name FROM attempts a JOIN users u ON u.id=a.user WHERE exam=? AND (? OR user=?)').all(e.id,+owner,user);
 const mine=attempts.find(a=>a.user===user);
 return {id:e.id,title:e.title,minutes:e.minutes,count:questions.length,questions:mine&&!mine.finished?questions.map(({prompt,choices})=>({prompt,choices})):[],attempts:attempts.map(a=>({name:a.name,score:a.score,finished:a.finished})),mine:mine?{finished:mine.finished,score:mine.score,deadline:mine.started+60000*e.minutes,answers:JSON.parse(mine.answers)}:null};});
}
export function examAction(db,room,user,owner,action,b){
 if(action==='new-exam'){
 if(!owner)fail(403,'Teacher access required.');
 if(!Array.isArray(b.questions)||!b.questions.length||b.questions.length>40||!Number.isInteger(b.minutes)||b.minutes<1||b.minutes>240)fail(400,'Use 1–40 questions and 1–240 minutes.');
 const questions=b.questions.map(q=>{if(!Array.isArray(q.choices)||q.choices.length<2||q.choices.length>6||!Number.isInteger(q.correct)||q.correct<0||q.correct>=q.choices.length)fail(400,'Invalid question choices or answer.');return {prompt:string(q.prompt,500),choices:q.choices.map(v=>string(v,200)),correct:q.correct};});
 db.prepare('INSERT INTO exams VALUES(?,?,?,?,?)').run(id(),room,string(b.title,120),b.minutes,JSON.stringify(questions));return;
 }
 const e=db.prepare('SELECT * FROM exams WHERE id=? AND room=?').get(string(b.exam,80),room);if(!e)fail(404,'Exam unavailable.');
 if(action==='start-exam'){db.prepare('INSERT OR IGNORE INTO attempts(exam,user,started) VALUES(?,?,?)').run(e.id,user,Date.now());return;}
 const a=db.prepare('SELECT * FROM attempts WHERE exam=? AND user=?').get(e.id,user);if(!a||a.finished)fail(409,'No active attempt.');
 if(Date.now()>=a.started+60000*e.minutes){finish(db,e,a);fail(409,'Time expired. Saved answers have been graded.');}
 if(action==='finish-exam'){finish(db,e,a);return;}
 const questions=JSON.parse(e.questions);if(!Number.isInteger(b.index)||!questions[b.index]||!Number.isInteger(b.choice)||!questions[b.index].choices[b.choice])fail(400,'Invalid answer.');
 const answers=JSON.parse(a.answers);answers[b.index]=b.choice;db.prepare('UPDATE attempts SET answers=? WHERE exam=? AND user=?').run(JSON.stringify(answers),e.id,user);
}
