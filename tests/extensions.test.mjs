import test from 'node:test';
import assert from 'node:assert/strict';
import {openDB} from '../server/core.js';
import {administration} from '../server/admin.js';
import {examAction,examList} from '../server/exams.js';
import {arrange} from '../public/board-layout.js';
import {notebookFromTrials} from '../public/lab-actions.js';
import {validNotebook} from '../public/board-model.js';
import {experiments,defaults} from '../public/science.js';
function database(){
 const db=openDB(':memory:');
 for(const [id,role] of [['admin','admin'],['head','teacher'],['student','teacher'],['other','teacher']])db.prepare('INSERT INTO users(id,name,email,password,role) VALUES(?,?,?,?,?)').run(id,id,id,'unused',role);
 db.prepare('INSERT INTO rooms(id,name,owner,code) VALUES(?,?,?,?)').run('r','Math','other','abcd');return db;
}
test('institution role changes stay inside administratively assigned membership',()=>{
 const db=database(),u=id=>db.prepare('SELECT * FROM users WHERE id=?').get(id);
 administration(db,u('admin'),'POST',{action:'institution',name:'School'});
 const institution=db.prepare('SELECT id FROM institutions').get().id;
 for(const [user,role] of [['head','institution_admin'],['student','teacher']])administration(db,u('admin'),'POST',{action:'membership',institution,user,role});
 assert.equal(administration(db,u('head'),'GET').users.length,2);
 assert.throws(()=>administration(db,u('head'),'POST',{action:'membership',user:'other',role:'student'}));
 administration(db,u('head'),'POST',{action:'membership',user:'student',role:'teacher'});assert.equal(u('student').role,'teacher');db.close();
});
test('timed exam hides keys and grades persisted responses on expiry',()=>{
 const db=database();examAction(db,'r','other',true,'new-exam',{title:'Units',minutes:1,questions:[{prompt:'Force?',choices:['N','A'],correct:0}]});
 const e=examList(db,'r','student',false)[0];assert.deepEqual(e.questions,[]);
 examAction(db,'r','student',false,'start-exam',{exam:e.id});assert.equal(examList(db,'r','student',false)[0].questions[0].correct,undefined);
 examAction(db,'r','student',false,'answer-exam',{exam:e.id,index:0,choice:0});db.prepare('UPDATE attempts SET started=0').run();const grade=examList(db,'r','student',false)[0].mine;assert.equal(grade.score,100);assert.ok(grade.finished);
 assert.throws(()=>examAction(db,'r','student',false,'answer-exam',{exam:e.id,index:0,choice:1}));db.close();
});
test('each experiment transfers its actual measurements to a valid editable notebook',async()=>{
 for(const exp of experiments){const m=new Map(),id=await notebookFromTrials(exp,[defaults(exp)],async(k,v)=>m.set(k,v),async k=>m.get(k));const doc=m.get('board-'+id);assert.ok(validNotebook(doc),exp.id);assert.equal(doc.pages[0].objects.length,exp.outputs.length+exp.parameters.length+2);}
});
test('distribute unequal shapes while preserving endpoints',()=>{
 const objects=[0,21,90].map((x,i)=>({kind:'shape',angle:0,x,y:0,w:i===1?20:10,h:20}));arrange(objects,'x','space');assert.deepEqual(objects.map(o=>o.x),[0,40,90]);arrange(objects,'y','start');assert.equal(objects[1].y,0);
});
