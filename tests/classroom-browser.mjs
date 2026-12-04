import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const dir=await mkdtemp(join(tmpdir(),'omni-classroom-'));process.env.DATA_DIR=dir;process.env.PORT='0';
const {server}=await import('../server/main.js');if(!server.listening)await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});
try{
 const errors=[];async function user(role){const c=await browser.newContext({permissions:['camera','microphone']});const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await c.request.post(origin+'/api/register',{data:{email:role+'@example.org',password:'browser-test-password',role,name:role}});return {c,p};}
 const teacher=await user('teacher'),student=await user('student');
 const room=await(await teacher.c.request.post(origin+'/api/rooms',{data:{name:'Optics'}})).json();
 const url=origin+'/api/rooms/'+room.id,code=(await(await teacher.c.request.get(url)).json()).room.code;
 await student.c.request.post(origin+'/api/rooms/join',{data:{code}});
 for(const {p} of [teacher,student])await p.goto(origin+'/#classrooms/'+room.id);
 await teacher.p.getByRole('button',{name:'Allow students to draw'}).click();
 const canvas=student.p.locator('.liveboard'),rect=await canvas.boundingBox();await student.p.waitForTimeout(350);await student.p.mouse.move(rect.x+50,rect.y+50);await student.p.mouse.down();await student.p.mouse.move(rect.x+100,rect.y+80,{steps:4});await student.p.mouse.up();
 await teacher.p.waitForFunction(async url=>(await(await fetch(url)).json()).strokes.length===1,url);
 await teacher.p.getByRole('button',{name:'New poll'}).click();await teacher.p.getByLabel('Question',{exact:true}).fill('Which unit measures force?');await teacher.p.getByLabel(/Options \(one per line\)/).fill('N\nA');await teacher.p.getByRole('button',{name:'Open voting'}).click();
 await student.p.getByRole('button',{name:'N · 0'}).click();await teacher.p.getByRole('button',{name:'N · 1'}).waitFor();await teacher.p.getByRole('button',{name:'Close poll'}).click();
 await teacher.p.getByRole('button',{name:'Create examination'}).click();await teacher.p.getByLabel('Title',{exact:true}).fill('Units');await teacher.p.getByLabel('Prompt').fill('Which unit measures voltage?');await teacher.p.getByLabel('Options, one per line').fill('V\nA');await teacher.p.getByRole('button',{name:'Publish exam'}).click();await student.p.getByRole('button',{name:'Start attempt'}).click();await student.p.locator('[data-index]').selectOption('0');await teacher.p.waitForTimeout(350);await student.p.getByRole('button',{name:'Submit exam'}).click();await student.p.getByText('Score 100%').waitFor();
 await teacher.p.getByRole('button',{name:'Broadcast camera and microphone'}).click();await student.p.getByRole('button',{name:'Watch lesson'}).click();
 await student.p.waitForFunction(()=>[...document.querySelectorAll('video')].some(v=>v.videoWidth>0&&v.currentTime>0),{},{timeout:20000});
 await teacher.p.getByRole('button',{name:'Record my broadcast'}).click();await teacher.p.waitForTimeout(1200);await teacher.p.getByRole('button',{name:'Finish recording'}).click();await teacher.p.getByRole('link',{name:'Download recorded lesson'}).waitFor();
 assert.deepEqual(errors,[]);console.log('Two independent sessions passed board, polls, timed exam, WebRTC video delivery and recorded lesson checks.');
}finally{await browser.close();server.closeAllConnections();server.close();await rm(dir,{recursive:true,force:true});}
