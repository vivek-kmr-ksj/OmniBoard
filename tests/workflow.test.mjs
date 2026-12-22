import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {openDB,credential} from '../server/core.js';
test('teacher accounts, isolated notebooks, revision conflicts and restricted classroom routes',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'omni-test-'));
 process.env.DATA_DIR=dir;process.env.PORT='0';process.env.HOST='127.0.0.1';
 const {server}=await import('../server/main.js');if(!server.listening)await once(server,'listening');
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true});});
 async function request(path,method='GET',body,cookie=''){const res=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{method,headers:{cookie,'Content-Type':'application/json'},body:body&&JSON.stringify(body)});return {code:res.status,data:await res.json(),cookie:res.headers.get('set-cookie')?.split(';')[0]};}
 const password='school-test-pass',fixture=openDB(join(dir,'workspace.sqlite'));
 const passwordHash=await credential(password);
 for(const name of ['alice','bob'])fixture.prepare("INSERT INTO users(id,name,email,password,role) VALUES(?,?,?,?,'teacher')").run(name,name,name+'@example.org',passwordHash);
 fixture.close();
 async function login(name){const r=await request('login','POST',{email:name+'@example.org',password});assert.equal(r.code,200);return r.cookie;}
 const teacher=await login('alice'),secondTeacher=await login('bob');
 assert.equal((await request('login','POST',{email:'Bob@example.org',password:'bad'})).code,401);
 assert.equal((await request('records/note','PUT',{revision:0,value:{text:'Hello'}},teacher)).code,200);
 assert.equal((await request('records/note','PUT',{revision:0,value:{}},teacher)).code,409);
 assert.deepEqual((await request('records','GET',null,secondTeacher)).data,[]);
 assert.equal((await request('register','POST',{name:'Test',email:'test@example.org',password,role:'student'})).code,400);
 for(const path of ['rooms','rooms/join','rooms/old/submit'])assert.equal((await request(path,'POST',{},teacher)).code,404);
 await request('logout','POST',{},secondTeacher);assert.equal((await request('records','GET',null,secondTeacher)).code,401);
});
