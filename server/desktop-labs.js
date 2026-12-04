import {spawn} from 'node:child_process'
import {existsSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import {fail} from './core.js'
const folder=fileURLToPath(new URL('../Legacy Labs/',import.meta.url))
const active=new Set()
export async function launchDesktopLab(req,id){
 const origin='http://'+req.headers.host
 if(process.env.OMNI_DESKTOP!=='1'||!['127.0.0.1','localhost'].includes(new URL(origin).hostname)||req.headers.origin!==origin||!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress))fail(403,'Open Start OmniBoard.command on this Mac to use the desktop player.')
 const catalog=JSON.parse(readFileSync(new URL('../public/simulations/library.json',import.meta.url),'utf8'))
 if(!catalog.some(r=>r.id===id&&r.format==='Java'))fail(404,'Unknown desktop experiment.')
 if(active.has(id))return
 const java=path.join(folder,'runtime/Contents/Home/bin/java')
 if(process.platform!=='darwin'||process.arch!=='arm64'||!existsSync(java))fail(400,'This offline player requires an Apple silicon Mac.')
 const child=spawn(java,['-jar',path.join(folder,id+'.jar'),'-offline'],{cwd:folder,stdio:'ignore',shell:false})
 active.add(id)
 child.once('exit',()=>active.delete(id))
 await new Promise((resolve,reject)=>{
  const timer=setTimeout(resolve,2500)
  child.once('error',error=>{clearTimeout(timer);active.delete(id);reject(error)})
  child.once('exit',(code,signal)=>{
   clearTimeout(timer)
   if(code===0)resolve()
   else reject(Object.assign(new Error('The Mac player closed during startup. Open this experiment from the Legacy Labs folder in Finder.'),{status:503}))
  })
 })
}
