import path from 'node:path';
import {openDB} from './core.js';
const email=process.argv[2]?.trim().toLowerCase();
if(!email)throw Error('Provide the email of an existing account.');
const db=openDB(path.join(process.env.DATA_DIR||'./data','workspace.sqlite'));
try{if(!db.prepare("UPDATE users SET role='admin' WHERE email=?").run(email).changes)throw Error('Account not found.');console.log('Platform administrator assigned.');}finally{db.close();}
