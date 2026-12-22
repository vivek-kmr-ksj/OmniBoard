import {createHmac,randomBytes,randomInt,timingSafeEqual} from 'node:crypto';
import {credential,fail,id} from './core.js';
import {validMailAddress} from './gmail.js';

export function gmailMailbox(email){
 const match=/^([a-z0-9]+(?:\.[a-z0-9]+)*)@gmail\.com$/i.exec(email);
 return match&&match[1].length<=64?match[1].toLowerCase().replaceAll('.',''):null;
}
const sameMailbox="substr(lower(email),-10)='@gmail.com' AND replace(substr(lower(email),1,instr(replace(email,'@','+'),'+')-1),'.','')=?";
export const mobileNumber=value=>typeof value==='string'&&/^\+[1-9]\d{7,14}$/.test(value);
const minute=60000;
const codeLifetime=10*minute;
const digest=(key,challenge,code)=>createHmac('sha256',key).update(challenge+':'+code).digest();

function transaction(db,action){
 db.exec('BEGIN IMMEDIATE');
 try{const result=action();db.exec('COMMIT');return result;}
 catch(error){db.exec('ROLLBACK');throw error;}
}

export function signupOtp(db,{send,sendSms,signingKey=randomBytes(32),now=Date.now,allowed=validMailAddress}={}){
 const existingMailbox=db.prepare('SELECT account_status FROM users WHERE '+sameMailbox+
  " ORDER BY CASE account_status WHEN 'suspended' THEN 0 ELSE 1 END LIMIT 1");
 async function start({email,name,password,phone}){
  const mobileOnly=email===phone&&mobileNumber(phone);
  const mailbox=gmailMailbox(email);
  if(!mobileOnly&&!mailbox)fail(400,'Use your @gmail.com address to create an account.');
  if(!mobileOnly&&!allowed(email))fail(403,'Use the designated preview test account.');
  if(mobileOnly&&!sendSms)fail(503,'Mobile signup is unavailable until SMS delivery is configured.');
  if(!mobileOnly&&!send)fail(503,'Signup verification email is temporarily unavailable.');
  if(phone&&(!sendSms||typeof phone!=='string'||!/^\+[1-9]\d{7,14}$/.test(phone)))fail(400,'SMS verification requires a supported sender and a number with country code.');
  const smsCode=phone&&!mobileOnly?String(randomInt(1000000)).padStart(6,'0'):null;
  const passwordHash=await credential(password);
  const challenge=id(),code=String(randomInt(1000000)).padStart(6,'0'),created=now();
  transaction(db,()=>{
   db.prepare('DELETE FROM signup_codes WHERE created<=?').run(created-60*minute);
   if(phone){
    if(db.prepare('SELECT 1 FROM users WHERE verified_phone=?').get(phone))fail(409,'Mobile number is already registered.');
    const count=db.prepare('SELECT count(*) AS n,max(created) AS last FROM signup_codes WHERE phone=?').get(phone);
    if(count.n>=3||count.last>created-minute)fail(429,'Wait before requesting another mobile code.');
    if(db.prepare('SELECT count(*) AS n FROM signup_codes WHERE phone IS NOT NULL').get().n>=100)fail(429,'SMS verification is busy. Try later.');
   }
   const existing=existingMailbox.get(mailbox);
   if(existing?.account_status==='suspended')fail(403,'This Gmail address is suspended. Contact the OmniBoard administrator.');
   if(existing)fail(409,'An account already uses that Gmail address. Sign in instead.');
   const recent=db.prepare('SELECT count(*) AS count,max(created) AS last FROM signup_codes WHERE '+sameMailbox).get(mailbox);
   if(recent.count>=5||(recent.last!==null&&recent.last>created-minute))fail(429,'Wait before requesting another code.');
   db.prepare('UPDATE signup_codes SET expires=0 WHERE '+sameMailbox).run(mailbox);
   db.prepare('INSERT INTO signup_codes(id,email,name,password_hash,digest,created,expires,phone,sms_digest) VALUES(?,?,?,?,?,?,?,?,?)')
    .run(challenge,email,name,passwordHash,digest(signingKey,challenge,code).toString('hex'),created,created+codeLifetime,phone||null,smsCode?digest(signingKey,challenge+'-sms',smsCode).toString('hex'):null);
  });
  try{
   if(!mobileOnly)await send(email,'Your OmniBoard verification code',
    'Your OmniBoard signup code is '+code+'. It expires in 10 minutes. If you did not request it, ignore this message.');
   if(phone)await sendSms(phone,mobileOnly?code:smsCode);
  }catch{
   db.prepare('UPDATE signup_codes SET expires=0 WHERE id=?').run(challenge);
   fail(503,'The verification code could not be sent.');
  }
  return {verificationRequired:true,challenge,expiresIn:codeLifetime/1000};
 }

 function confirm(challenge,code,smsCode){
  if(typeof challenge!=='string'||!/^[a-f0-9]{36}$/.test(challenge)||typeof code!=='string'||!/^\d{6}$/.test(code))
   fail(400,'Enter the six-digit verification code.');
  const account=transaction(db,()=>{
   const row=db.prepare('SELECT * FROM signup_codes WHERE id=? AND expires>? AND tries<5').get(challenge,now());
   const mailbox=row&&gmailMailbox(row.email);
   const mobileOnly=row&&mobileNumber(row.phone)&&row.email===row.phone;
   if(!mobileOnly&&(!mailbox||!allowed(row.email)))return null;
   db.prepare('UPDATE signup_codes SET tries=tries+1 WHERE id=?').run(challenge);
   if(!timingSafeEqual(digest(signingKey,challenge,code),Buffer.from(row.digest,'hex')))return null;
   if(row.phone&&db.prepare('SELECT 1 FROM users WHERE verified_phone=?').get(row.phone))return null;
   if(row.phone&&!mobileOnly&&(typeof smsCode!=='string'||!/^\d{6}$/.test(smsCode)||!timingSafeEqual(digest(signingKey,challenge+'-sms',smsCode),Buffer.from(row.sms_digest,'hex'))))return null;
   if(existingMailbox.get(mailbox))return null;
   const accountId=id();
   if(!db.prepare("INSERT INTO users(id,name,email,password,role,verified) VALUES(?,?,?,?,'teacher',?) ON CONFLICT(email) DO NOTHING")
     .run(accountId,row.name,row.email,row.password_hash,mobileOnly?0:1).changes)return null;
   if(row.phone)db.prepare('UPDATE users SET verified_phone=? WHERE id=?').run(row.phone,accountId);
   db.prepare('DELETE FROM signup_codes WHERE '+sameMailbox).run(mailbox);
   db.prepare('DELETE FROM removed_accounts WHERE '+sameMailbox).run(mailbox);
   if(mobileOnly){
    db.prepare('DELETE FROM signup_codes WHERE phone=?').run(row.phone);
    db.prepare('DELETE FROM removed_accounts WHERE email=?').run(row.phone);
   }
   return db.prepare('SELECT * FROM users WHERE id=?').get(accountId);
  });
  if(!account)fail(400,'Code is incorrect, expired, or already used.');
  return account;
 }

 async function notifySignIn(account){
  if(!send||!account.verified||!allowed(account.email))return false;
  const timestamp=now();
  const shouldSend=transaction(db,()=>{
   db.prepare('DELETE FROM login_notice_attempts WHERE created<=?').run(timestamp-60*minute);
   if(db.prepare('SELECT count(*) AS count FROM login_notice_attempts WHERE user=?').get(account.id).count>=6)return false;
   db.prepare('INSERT INTO login_notice_attempts VALUES(?,?,?)').run(id(),account.id,timestamp);
   return true;
  });
  if(!shouldSend)return false;
  await send(account.email,'New sign-in to OmniBoard',
   'Your OmniBoard account signed in at '+new Date(timestamp).toISOString()+'. If this was not you, open OmniBoard directly and contact support.');
  return true;
 }
 return {start,confirm,notifySignIn};
}
