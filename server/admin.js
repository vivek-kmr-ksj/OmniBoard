import {id,fail,string} from './core.js';
export function administration(db,u,m,b){
 if(!['admin','institution_admin'].includes(u.role))fail(403,'Administrator access required.');
 const global=u.role==='admin';
 if(!global&&!u.institution_id)fail(403,'This account needs an institution assignment.');
 if(m==='GET'){
 const users=global?db.prepare('SELECT id,name,role,institution_id FROM users ORDER BY name').all():db.prepare('SELECT id,name,role,institution_id FROM users WHERE institution_id=? ORDER BY name').all(u.institution_id);
 const institutions=global?db.prepare('SELECT * FROM institutions ORDER BY name').all():db.prepare('SELECT * FROM institutions WHERE id=?').all(u.institution_id);
 return {users,institutions};
 }
 if(m!=='POST')fail(405,'Unsupported method.');
 db.exec('BEGIN IMMEDIATE');try{
 if(b.action==='institution'&&global){
 const name=string(b.name,140);if(db.prepare('SELECT id FROM institutions WHERE name=?').get(name))fail(409,'Institution already exists.');
 db.prepare('INSERT INTO institutions VALUES(?,?)').run(id(),name);
 }else if(b.action==='membership'){
 const target=db.prepare('SELECT * FROM users WHERE id=?').get(string(b.user,80));
 if(!target||target.role==='admin'||target.id===u.id)fail(403,'This account cannot be managed here.');
 if(!global&&(u.institution_id!==target.institution_id||target.role==='institution_admin'))fail(403,'Outside your scope.');
 const roles=global?['student','teacher','institution_admin']:['student','teacher'];
 if(!roles.includes(b.role))fail(400,'Unsupported role.');
 const inst=global?b.institution||null:u.institution_id;
 if(inst&&!db.prepare('SELECT id FROM institutions WHERE id=?').get(string(inst,80)))fail(400,'Unknown institution.');
 if(b.role==='institution_admin'&&!inst)fail(400,'Choose an institution.');
 db.prepare('UPDATE users SET role=?,institution_id=? WHERE id=?').run(b.role,inst,target.id);
 }else fail(403,'Action unavailable.');
 db.prepare('INSERT INTO admin_log(actor,action,subject,created) VALUES(?,?,?,?)').run(u.id,b.action,b.user||null,Date.now());
 db.exec('COMMIT');return {ok:true};
 }catch(e){db.exec('ROLLBACK');throw e;}
}
