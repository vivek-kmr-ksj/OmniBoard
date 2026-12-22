import {backup,DatabaseSync} from 'node:sqlite';
import {chmod,link,mkdir,mkdtemp,rm,stat} from 'node:fs/promises';
import path from 'node:path';

const destination=process.argv[2];
if(!destination)throw Error('Provide a new destination for the SQLite backup.');
const source=path.join(process.env.DATA_DIR||'./data','workspace.sqlite');
if(!(await stat(source)).isFile())throw Error('Workspace database not found.');
const target=path.resolve(destination),dir=path.dirname(target);
await mkdir(dir,{recursive:true,mode:0o700});
const scratch=await mkdtemp(path.join(dir,'.workspace-backup-'));
const file=path.join(scratch,'workspace.sqlite');
try{
 const db=new DatabaseSync(source,{readOnly:true});
 try{await backup(db,file);}finally{db.close();}
 await chmod(file,0o600);
 const check=new DatabaseSync(file,{readOnly:true});
 try{
  if(check.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Backup did not pass SQLite integrity check.');
 }finally{check.close();}
 await link(file,target);
 console.log('Workspace backup created and verified.');
}finally{await rm(scratch,{recursive:true,force:true});}
