import {DatabaseSync} from 'node:sqlite';
import {randomBytes, createHash, scrypt, timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {readFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
const derive=promisify(scrypt);
export const id=()=>randomBytes(18).toString('hex');
export const hash=s=>createHash('sha256').update(s).digest('hex');
export function openDB(path){
 const db=new DatabaseSync(path);
 db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;');
 if(!db.prepare('PRAGMA user_version').get().user_version) db.exec('BEGIN;'+readFileSync(new URL('./001.sql',import.meta.url),'utf8')+'COMMIT;');
 for(const [previous,file] of [[1,'002.sql'],[2,'003.sql'],[3,'004.sql']])if(db.prepare('PRAGMA user_version').get().user_version===previous)db.exec('BEGIN;'+readFileSync(new URL(file,import.meta.url),'utf8')+'COMMIT;');
 return db;
}
export function fail(status,message){throw Object.assign(new Error(message),{status});}
export function string(v,max=2000,min=1){if(typeof v!=='string'||v.trim().length<min||v.length>max)fail(400,'Check the length of your entry.');return v.trim();}
export async function credential(pass,stored){
 if(typeof pass!=='string'||pass.length>256||(!stored&&pass.length<10))fail(400,'Use a password between 10 and 256 characters.');
 const salt=stored?stored.split('.')[0]:id(),key=await derive(pass,salt,64);
 return stored?timingSafeEqual(Buffer.from(stored.split('.')[1],'hex'),key):salt+'.'+key.toString('hex');
}
export function token(db,user,kind,ttl){
 const raw=randomBytes(32).toString('base64url');
 db.prepare('DELETE FROM tokens WHERE expires<=?').run(Date.now());
 db.prepare('INSERT INTO tokens VALUES(?,?,?,?)').run(hash(raw),user,kind,Date.now()+ttl);return raw;
}
export async function sendLink(email,kind,raw){
 if(!process.env.SENDMAIL_PATH||!process.env.APP_ORIGIN)return false;
 const url=new URL('/#'+kind+'?token='+raw,process.env.APP_ORIGIN);
 await new Promise((resolve,reject)=>{
 const child=spawn(process.env.SENDMAIL_PATH,['-t','-i'],{stdio:['pipe','ignore','ignore']});
 child.on('error',reject);child.stdin.on('error',reject);child.on('close',n=>n===0?resolve():reject(new Error('Mail delivery failed')));
 child.stdin.end('To: '+email+'\nSubject: OmniBoard account '+kind+'\nContent-Type: text/plain; charset=UTF-8\n\nOpen this link to continue:\n'+url+'\n');
 });return true;
}
