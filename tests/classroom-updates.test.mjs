import test from 'node:test';
import assert from 'node:assert/strict';
import {openDB} from '../server/core.js';
import {signupOtp} from '../server/signup-otp.js';
import {administration} from '../server/admin.js';

test('optional mobile verification requires both codes before activating the account',async()=>{
 const db=openDB(':memory:');let emailCode,smsCode;
 try{
  const service=signupOtp(db,{send:async(_,subject,body)=>emailCode=body.match(/\b\d{6}\b/)[0],sendSms:async(_,code)=>smsCode=code});
  const {challenge}=await service.start({email:'testmobile@gmail.com',name:'Teacher',password:'Test-password1234',phone:'+919000000001'});
  assert.throws(()=>service.confirm(challenge,emailCode),/incorrect/);
  assert.equal(db.prepare('SELECT count(*) AS n FROM users').get().n,0);
  assert.equal(service.confirm(challenge,emailCode,smsCode).verified_phone,'+919000000001');
 }finally{db.close()}
});
test('global admin can block, restore and remove an institution while preserving its members',()=>{
 const db=openDB(':memory:');
 try{
  db.exec("INSERT INTO users(id,name,email,password,role) VALUES('a','Admin','a@example.org','x','admin'); INSERT INTO institutions VALUES('i','School'); INSERT INTO users(id,name,email,password,role,institution_id) VALUES('t','Teacher','t@example.org','x','institution_admin','i')");
  const admin=db.prepare("SELECT * FROM users WHERE id='a'").get();
  const act=action=>administration(db,admin,'POST',{action,institution:'i'});
  act('blockInstitution');assert.ok(db.prepare('SELECT 1 FROM blocked_institutions').get());
  act('unblockInstitution');assert.equal(db.prepare('SELECT 1 FROM blocked_institutions').get(),undefined);
  act('removeInstitution');const member=db.prepare("SELECT * FROM users WHERE id='t'").get();
  assert.equal(member.role,'teacher');assert.equal(member.institution_id,null);
 }finally{db.close()}
});
test('historical phone records survive while the roster omits the mobile field',async()=>{
 const db=openDB(':memory:');
 try{
  const phone='+919000000002';
  let delivered;
  const otp=signupOtp(db,{sendSms:async(recipient,code)=>{assert.equal(recipient,phone);delivered=code}});
  const details={name:'Test teacher',email:phone,phone,password:'Test-password1234'};
  const {challenge}=await otp.start(details);
  assert.throws(()=>otp.confirm(challenge,delivered==='000000'?'111111':'000000'));
  const member=otp.confirm(challenge,delivered);
  assert.equal(member.verified_phone,phone);
  assert.throws(()=>otp.confirm(challenge,delivered));
  const roster=administration(db,{role:'admin'},'GET',{},new URLSearchParams({q:phone}));
  assert.equal(Object.hasOwn(roster.users[0],'verified_phone'),false);
  assert.equal(roster.users[0].password,undefined);
  await assert.rejects(otp.start(details),/already registered/);
 }finally{db.close()}
});
