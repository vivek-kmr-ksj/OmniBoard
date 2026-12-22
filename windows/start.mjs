import {spawn} from 'node:child_process';
import {once} from 'node:events';
import path from 'node:path';

const origin='http://127.0.0.1:4187';
async function isRunning(){
 try{
  const response=await fetch(origin+'/api/desktop-labs',{signal:AbortSignal.timeout(1500)});
  return response.ok&&(await response.json()).edition==='teacher';
 }catch{return false}
}

async function launch(){
 if(!await isRunning()){
  Object.assign(process.env,{HOST:'127.0.0.1',PORT:'4187',DATA_DIR:path.join(process.env.LOCALAPPDATA,'OmniBoard','data'),APP_ORIGIN:origin,OMNI_DESKTOP:'0'});
  const {server}=await import('../server/main.js');
  if(!server.listening)await once(server,'listening');
  console.log('OmniBoard is running. Keep this window open during class.');
 }
 const url=origin+'/#board';
 console.log('Open '+url+' in your usual browser. Press F11 for full screen.');
 const browser=spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{detached:true,stdio:'ignore'});
 browser.on('error',()=>console.log('Open the address shown above in Microsoft Edge or Chrome.'));
 browser.unref();
}
launch().catch(error=>{
 console.error(error.code==='EADDRINUSE'?'Port 4187 is in use. Close the earlier board server and try again.':error.message);
 process.exitCode=1;
});
