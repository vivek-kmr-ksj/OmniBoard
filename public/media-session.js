import {api,toast} from './ui.js';
export function mediaSession(container,url,teacher){
 const panel=document.createElement('section');panel.className='pane';container.append(panel);
 panel.innerHTML='<h2>Live lesson</h2><div class="row">'+(teacher?'<button data-start="camera">Broadcast camera and microphone</button><button data-start="screen">Share screen</button>':'<button data-start="watch">Watch lesson</button>')+'<button data-end hidden>Leave broadcast</button></div><p role="status"></p><video playsinline autoplay controls hidden style="width:100%;max-height:360px"></video><div data-record></div>';
 const video=panel.querySelector('video'),status=panel.querySelector('p'),end=panel.querySelector('[data-end]');
 let feed=null,local=null,me=null,epoch=0,recorder=null,playback=null;
 const peers=new Map();
 function stop(){epoch++;if(recorder?.state==='recording')recorder.stop();feed?.close();feed=null;for(const p of peers.values())p.close();peers.clear();local?.getTracks().forEach(t=>t.stop());local=null;video.srcObject=null;video.hidden=true;end.hidden=true;panel.querySelectorAll('[data-start]').forEach(b=>b.disabled=false);status.textContent='Broadcast disconnected.';me=null;}
 async function signal(pc,to,stamp){
 await pc.setLocalDescription();
 if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{const done=()=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',change);resolve();},change=()=>{if(pc.iceGatheringState==='complete')done();},timer=setTimeout(done,5000);pc.addEventListener('icegatheringstatechange',change);});
 if(epoch===stamp&&peers.get(to)===pc)await api(url+'/signal','POST',{from:me,to,type:pc.localDescription.type,sdp:pc.localDescription.sdp});
 }
 function peer(to){peers.get(to)?.close();const p=new RTCPeerConnection();peers.set(to,p);p.onconnectionstatechange=()=>{if(p.connectionState==='failed')status.textContent='Media connection failed. Check network reachability and rejoin.';};return p;}
 async function start(mode){
 stop();const stamp=epoch;panel.querySelectorAll('[data-start]').forEach(b=>b.disabled=true);
 try{
 if(teacher){const stream=mode==='camera'?await navigator.mediaDevices.getUserMedia({video:true,audio:true}):await navigator.mediaDevices.getDisplayMedia({video:true,audio:true});if(stamp!==epoch){stream.getTracks().forEach(t=>t.stop());return;}local=stream;video.srcObject=stream;video.muted=true;video.hidden=false;stream.getVideoTracks()[0].onended=stop;}
 feed=new EventSource('/api/'+url+'/media-events');end.hidden=false;status.textContent='Connecting…';
 feed.addEventListener('ready',e=>{me=JSON.parse(e.data).id;status.textContent=teacher?'Broadcast open to this classroom.':'Waiting for the teacher broadcast.';});
 feed.addEventListener('viewer',async e=>{try{const {id}=JSON.parse(e.data),p=peer(id);for(const t of local.getTracks())p.addTrack(t,local);await signal(p,id,stamp);}catch(err){toast(err.message);}});
 feed.addEventListener('signal',async e=>{try{const s=JSON.parse(e.data),p=teacher?peers.get(s.from):peer(s.from);if(!p)return;if(!teacher)p.ontrack=ev=>{video.srcObject=ev.streams[0];video.hidden=false;status.textContent='Receiving live lesson.';};await p.setRemoteDescription({type:s.type,sdp:s.sdp});if(!teacher)await signal(p,s.from,stamp);}catch(err){toast(err.message);}});
 feed.addEventListener('left',e=>{const {id}=JSON.parse(e.data);if(!peers.has(id))return;peers.get(id).close();peers.delete(id);if(!teacher){video.srcObject=null;video.hidden=true;status.textContent='Waiting for the teacher broadcast.';}});
 feed.onerror=()=>{stop();status.textContent='Connection interrupted. Rejoin the broadcast.';};
 }catch(err){stop();status.textContent=err.message;}
 }
 end.onclick=stop;panel.querySelectorAll('[data-start]').forEach(b=>b.onclick=()=>start(b.dataset.start));
 if(teacher&&window.MediaRecorder){
 const area=panel.querySelector('[data-record]'),button=document.createElement('button');button.textContent='Record my broadcast';area.append(button);
 button.onclick=()=>{if(recorder?.state==='recording'){recorder.stop();return;}if(!local)return toast('Start a broadcast first.');
 const chunks=[];recorder=new MediaRecorder(local);recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onstop=()=>{button.textContent='Record my broadcast';if(!panel.isConnected)return;area.querySelectorAll('video,a').forEach(n=>n.remove());if(playback)URL.revokeObjectURL(playback);const blob=new Blob(chunks,{type:recorder.mimeType});playback=URL.createObjectURL(blob);const v=document.createElement('video'),a=document.createElement('a');v.controls=true;v.style.width='100%';v.src=playback;a.href=playback;a.download='lesson.'+(blob.type.includes('mp4')?'mp4':'webm');a.textContent='Download recorded lesson';area.append(v,a);};recorder.start(1000);button.textContent='Finish recording';};
 }
 return ()=>{stop();if(playback)URL.revokeObjectURL(playback);panel.remove();};
}
