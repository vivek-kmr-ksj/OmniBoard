import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
test('accounts, isolated notebooks, revision conflicts, classroom permissions and grading',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'omni-test-'));
 process.env.DATA_DIR=dir;process.env.PORT='0';process.env.HOST='127.0.0.1';
 const {server}=await import('../server/main.js');if(!server.listening)await once(server,'listening');
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true});});
 async function request(path,method='GET',body,cookie=''){const res=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{method,headers:{cookie,'Content-Type':'application/json'},body:body&&JSON.stringify(body)});return {code:res.status,data:await res.json(),cookie:res.headers.get('set-cookie')?.split(';')[0]};}
 const password='school-test-pass';async function register(name,role){const r=await request('register','POST',{name,email:name+'@example.org',password,role});assert.equal(r.code,200);return r.cookie;}
 const teacher=await register('Alice','teacher'),student=await register('Bob','student');
 assert.equal((await request('login','POST',{email:'Bob@example.org',password:'bad'})).code,401);
 assert.equal((await request('records/note','PUT',{revision:0,value:{text:'Hello'}},teacher)).code,200);
 assert.equal((await request('records/note','PUT',{revision:0,value:{}},teacher)).code,409);
 assert.deepEqual((await request('records','GET',null,student)).data,[]);
 assert.equal((await request('rooms','POST',{name:'Forbidden'},student)).code,403);
 const room=(await request('rooms','POST',{name:'Physics'},teacher)).data.id,route='rooms/'+room;
 assert.equal((await request(route,'GET',null,student)).code,404);
 const code=(await request(route,'GET',null,teacher)).data.room.code;
 await request('rooms/join','POST',{code},student);
 assert.equal((await request(route+'/posts','POST',{kind:'clear'},student)).code,403);
 await request(route+'/tasks','POST',{title:'Current',prompt:'6 V across 3 ohms, current in A?',answer:'2'},teacher);
 const task=(await request(route,'GET',null,student)).data.tasks[0];assert.equal(task.answer,undefined);
 await request(route+'/submit','POST',{task:task.id,answer:'2'},student);
 assert.equal((await request(route,'GET',null,teacher)).data.submissions[0].score,100);
 await request('logout','POST',{},student);assert.equal((await request('rooms','GET',null,student)).code,401);
});
