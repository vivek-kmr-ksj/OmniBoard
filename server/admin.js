import {id,fail,string} from './core.js';
export function administration(db,u,m,b,params=new URLSearchParams()){
 if(!['admin','institution_admin'].includes(u.role))fail(403,'Administrator access required.');
 const global=u.role==='admin';
 if(!global&&!u.institution_id)fail(403,'This account needs an institution assignment.');
 if(m==='GET'){
 const page=Number(params.get('page')||0);
 if(!Number.isSafeInteger(page)||page<0||page>100000)fail(400,'Invalid page.');
 const query=string(params.get('q')||'',100,0).toLowerCase();
 const status=params.get('status')||'active';
 if(!['active','suspended','removed'].includes(status))fail(400,'Invalid account status.');
 if(!global&&status!=='active')fail(403,'Platform administrator access required.');
 const removed=status==='removed';
 const fields=global?"name||' '||email||' '||role":"name||' '||role";
 const scope=global?"role!='student'":"role!='student' AND institution_id=?";
 let from=removed?' FROM removed_accounts WHERE instr(lower('+fields+'),?)>0':
  ' FROM users WHERE '+scope+' AND account_status=? AND instr(lower('+fields+'),?)>0';
 const args=removed?[query]:global?[status,query]:[u.institution_id,status,query];
 const role=params.get('role')||'';
 if(role){
  if(!['teacher','institution_admin','admin'].includes(role))fail(400,'Invalid role filter.');
  from+=' AND role=?';args.push(role);
 }
 const orders=new Map([['nameAsc','lower(name) ASC'],['nameDesc','lower(name) DESC'],['role','role ASC,lower(name) ASC']]);
 const order=orders.get(params.get('sort')||'nameAsc');
 if(!order)fail(400,'Invalid sort order.');
 const total=db.prepare('SELECT count(*) AS count'+from).get(...args).count;
 const projection=removed?"id,name,email,role,removed_at,'removed' AS account_status":
  global?'id,name,email,role,institution_id,account_status,profile,verified,EXISTS(SELECT 1 FROM profile_photos WHERE user=users.id) AS hasPhoto':'id,name,role,institution_id,account_status';
 const users=db.prepare('SELECT '+projection+from+' ORDER BY '+order+',id LIMIT 50 OFFSET ?').all(...args,page*50);
 if(global&&!removed)for(const user of users){user.profile=JSON.parse(user.profile);user.verified=!!user.verified;user.hasPhoto=!!user.hasPhoto;}
 const counts=Object.fromEntries(db.prepare('SELECT account_status,count(*) AS total FROM users WHERE '+scope+' GROUP BY account_status')
  .all(...(global?[]:[u.institution_id])).map(row=>[row.account_status,row.total]));
 if(global)counts.removed=db.prepare('SELECT count(*) AS total FROM removed_accounts').get().total;
 const institutions=global?db.prepare('SELECT institutions.*,EXISTS(SELECT 1 FROM blocked_institutions WHERE institution=institutions.id) AS blocked FROM institutions ORDER BY name').all():db.prepare('SELECT * FROM institutions WHERE id=?').all(u.institution_id);
 return {users,institutions,total,page,counts};
 }
 if(m!=='POST')fail(405,'Unsupported method.');
 db.exec('BEGIN IMMEDIATE');try{
 if(b.action==='institution'&&global){
 const name=string(b.name,140);if(db.prepare('SELECT id FROM institutions WHERE name=?').get(name))fail(409,'Institution already exists.');
 db.prepare('INSERT INTO institutions VALUES(?,?)').run(id(),name);
 }else if(global&&['blockInstitution','unblockInstitution','removeInstitution'].includes(b.action)){
 const institution=string(b.institution,80);
 if(!db.prepare('SELECT id FROM institutions WHERE id=?').get(institution))fail(404,'Institution not found.');
 if(b.action==='blockInstitution'){
  db.prepare('INSERT OR IGNORE INTO blocked_institutions VALUES(?)').run(institution);
  db.prepare("DELETE FROM tokens WHERE user IN (SELECT id FROM users WHERE institution_id=? AND role!='admin') AND kind='session'").run(institution);
 }else if(b.action==='unblockInstitution')db.prepare('DELETE FROM blocked_institutions WHERE institution=?').run(institution);
 else{
  db.prepare("UPDATE users SET role='teacher' WHERE institution_id=? AND role='institution_admin'").run(institution);
  db.prepare('DELETE FROM institutions WHERE id=?').run(institution);
 }
 }else if(['membership','suspend','remove','restore'].includes(b.action)){
 const target=db.prepare('SELECT * FROM users WHERE id=?').get(string(b.user,80));
 if(!target||target.role==='student'||target.role==='admin'||target.id===u.id)fail(403,'This account cannot be managed here.');
 if(!global&&(u.institution_id!==target.institution_id||target.role==='institution_admin'))fail(403,'Outside your scope.');
 if(b.action!=='membership'){
  if(!global)fail(403,'Platform administrator access required.');
  const required=b.action==='restore'?'suspended':'active';
  if(target.account_status!==required)fail(409,'This account status has changed. Refresh and try again.');
  if(b.action==='remove'){
   db.prepare('INSERT INTO removed_accounts(id,name,email,role,removed_at) VALUES(?,?,?,?,?)')
    .run(target.id,target.name,target.email,target.role,Date.now());
   db.prepare('DELETE FROM users WHERE id=?').run(target.id);
  }else{
   db.prepare('UPDATE users SET account_status=? WHERE id=?').run(b.action==='suspend'?'suspended':'active',target.id);
   db.prepare('DELETE FROM tokens WHERE user=?').run(target.id);
  }
 }else{
 if(target.account_status!=='active')fail(409,'Only active accounts can be edited.');
 const roles=global?['teacher','institution_admin']:['teacher'];
 if(!roles.includes(b.role))fail(400,'Unsupported role.');
 const inst=global?b.institution||null:u.institution_id;
 if(inst&&!db.prepare('SELECT id FROM institutions WHERE id=?').get(string(inst,80)))fail(400,'Unknown institution.');
 if(inst&&db.prepare('SELECT 1 FROM blocked_institutions WHERE institution=?').get(inst))fail(409,'Institution is blocked.');
 if(b.role==='institution_admin'&&!inst)fail(400,'Choose an institution.');
 db.prepare('UPDATE users SET role=?,institution_id=? WHERE id=?').run(b.role,inst,target.id);
 }
 }else fail(403,'Action unavailable.');
 db.prepare('INSERT INTO admin_log(actor,action,subject,created) VALUES(?,?,?,?)').run(u.id,b.action,b.user||b.institution||null,Date.now());
 db.exec('COMMIT');return {ok:true};
 }catch(e){db.exec('ROLLBACK');throw e;}
}
