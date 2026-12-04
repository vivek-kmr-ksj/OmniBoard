import {examPanel} from './exams.js';
import {mediaSession} from './media-session.js';
import {api,esc,icon,dialog,bindForm,toast} from './ui.js';
import {auth,field} from './account.js';
export function signInPanel(main,text){main.innerHTML='<section class="pane"><h2>Sign in to your workspace</h2><p>'+esc(text)+'</p><button class="primary">Sign in</button></section>';main.querySelector('button').onclick=()=>auth();}
export async function classrooms(main,user,rid){
 if(!user)return signInPanel(main,'Join a class, share a board and submit work with your school account.');
 if(!rid){const rooms=await api('rooms');
 main.innerHTML='<div class="tools"><button id="join">Join with a code</button>'+(['teacher','admin'].includes(user.role)?'<button class="primary" id="create">Create classroom</button>':'')+'</div><section class="pane"><h2>Your classrooms</h2>'+(rooms.map(r=>'<a class="listrow" href="#classrooms/'+r.id+'"><strong>'+esc(r.name)+'</strong>'+icon('chevron',16)+'</a>').join('')||'<p class="empty">Your classrooms will appear here when you join or create one.</p>')+'</section>';
 for(const el of main.querySelectorAll('.tools button'))el.onclick=()=>{const join=el.id==='join',d=dialog(join?'Join classroom':'Create classroom','<form>'+field(join?'Class code':'Classroom name',join?'code':'name','text','','required')+'<button class="primary">'+(join?'Join class':'Create classroom')+'</button></form>');bindForm(d.querySelector('form'),async b=>{const r=await api(join?'rooms/join':'rooms','POST',b);d.close();location.hash='classrooms/'+r.id;});};return;
 }
 const url='rooms/'+encodeURIComponent(rid),send=(action,b)=>api(url+'/'+action,'POST',b);
 let data=await api(url),closed=false;
 main.innerHTML='<div class="sectionhead"><div><a class="textlink" href="#classrooms">All classrooms</a><h2>'+esc(data.room.name)+'</h2></div><div class="row"><span class="meta">Class code <b>'+esc(data.room.code)+'</b></span><button id="attend">Mark present</button></div></div><div class="grid2"><div class="stack"><section class="pane"><h2>Live whiteboard</h2><p class="sub">'+(data.owner?'Draw to share each stroke with the class.':'The teacher’s board updates live.')+'</p><canvas width="1000" height="500" class="liveboard" aria-label="Live classroom board"></canvas>'+(data.owner?'<button id="clear">Clear board</button>':'')+'</section><section class="pane"><div class="sectionhead"><h2>Assigned work</h2>'+(data.owner?'<button id="assign">Assign work</button>':'')+'</div><div id="tasks"></div></section></div><div class="stack"><section class="pane"><h2>Class conversation</h2><div id="posts" style="max-height:290px;overflow:auto"></div><form id="chat"><label class="field">Message<input name="text" required maxlength="2000"></label><div class="row"><button>Send</button><button type="button" id="hand">Raise hand</button></div></form></section><section class="pane"><h2>Roster and attendance</h2><div id="roster"></div></section></div></div>';
 const extras=document.createElement('div');extras.className='section stack';main.append(extras);
 const disposeMedia=mediaSession(extras,url,data.owner);
 const paintExams=examPanel(extras,send,data.owner);
 const polls=document.createElement('section');polls.className='pane';extras.append(polls);
 function paintPolls(){
 polls.innerHTML='<h2>Live polls</h2>'+(data.owner?'<button data-new>New poll</button>':'')+data.polls.map(p=>'<section class="section"><strong>'+esc(p.question)+'</strong><div class="row">'+p.choices.map((c,i)=>'<button data-poll="'+p.id+'" data-choice="'+i+'" '+(p.closed?'disabled':'')+' aria-pressed="'+(p.myChoice===i)+'">'+esc(c)+' · '+(p.totals.find(t=>t.choice===i)?.n||0)+'</button>').join('')+'</div>'+(data.owner&&!p.closed?'<button data-close="'+p.id+'">Close poll</button>':p.closed?'Voting closed':'')+'</section>').join('');
 }
 polls.onclick=async e=>{const el=e.target.closest('button');if(!el)return;if(el.hasAttribute('data-new')){const d=dialog('New poll','<form>'+field('Question','question','text','','required')+'<label class="field">Options (one per line)<textarea name="choices" required></textarea></label><button>Open voting</button></form>');bindForm(d.querySelector('form'),async b=>{await send('polls',{question:b.question,choices:b.choices.split(/\n/).map(v=>v.trim()).filter(Boolean)});d.close();});}
 else if(el.dataset.close)await send('close-poll',{poll:el.dataset.close});else await send('vote',{poll:el.dataset.poll,choice:Number(el.dataset.choice)});};
 const permission=document.createElement('button');if(data.owner){extras.prepend(permission);permission.onclick=()=>send('board-permission',{enabled:!data.room.student_board});}
 const canvas=main.querySelector('canvas'),ctx=canvas.getContext('2d');
 const stroke=pts=>{if(!pts.length)return;ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle='#263d32';ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x*1000,y*500):ctx.moveTo(x*1000,y*500));ctx.stroke();};
 let points=null;
 function paint(){
 if(closed)return;paintPolls();paintExams(data.exams);permission.textContent=data.room.student_board?"Set board to teacher only":"Allow students to draw";ctx.clearRect(0,0,1000,500);data.strokes.forEach(stroke);if(points)stroke(points);
 main.querySelector('#roster').innerHTML=data.roster.map(r=>'<div class="listrow">'+esc(r.name)+'<small>'+esc(r.role)+(r.present?' · Present today':'')+'</small></div>').join('');
 main.querySelector('#posts').innerHTML=data.posts.map(p=>'<p class="message"><b>'+esc(p.name)+'</b> · '+esc(p.body)+'</p>').join('')||'<p class="empty">No class messages yet.</p>';
 main.querySelector('#tasks').innerHTML=data.tasks.map(t=>{
 const subs=data.submissions.filter(s=>s.task===t.id);
 return '<div class="section"><strong>'+esc(t.title)+'</strong><p>'+esc(t.prompt)+'</p>'+(t.deadline?'<small>Due '+esc(new Date(t.deadline).toLocaleString())+'</small>':'')+(!data.owner&&!subs.length?'<button data-submit="'+t.id+'">Submit answer</button>':'')+subs.map(s=>'<div class="listrow"><div>'+esc(s.name)+'<small>'+esc(s.answer)+'</small><small>'+(s.score===null?'Awaiting grade':s.score+' / 100')+' '+esc(s.feedback||'')+'</small></div>'+(data.owner?'<button data-grade="'+t.id+'" data-student="'+s.user+'">Grade</button>':'')+'</div>').join('')+'</div>';}).join('')||'<p class="empty">No work assigned yet.</p>';
 }
 function form(title,html,action,extra={}){const d=dialog(title,'<form>'+html+'<button class="primary">Save</button></form>');bindForm(d.querySelector('form'),async b=>{if(action==='grade')b.score=Number(b.score);await send(action,{...extra,...b});d.close();await refresh();});}
 const taskarea=main.querySelector('#tasks');taskarea.onclick=e=>{const el=e.target.closest('button');if(el?.dataset.submit)form('Submit answer','<label class="field">Your answer<textarea name="answer" required></textarea></label>','submit',{task:el.dataset.submit});
 if(el?.dataset.grade)form('Grade work',field('Score out of 100','score','number','','min="0" max="100" required')+field('Feedback','feedback'),'grade',{task:el.dataset.grade,user:el.dataset.student});};
 main.querySelector('#assign')?.addEventListener('click',()=>form('Assign work',field('Title','title','text','','required')+'<label class="field">Question<textarea required name="prompt"></textarea></label>'+field('Exact answer for automatic grading (optional)','answer')+field('Deadline (optional)','deadline','datetime-local'),'tasks'));
 const point=e=>{const r=canvas.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))];};
 {canvas.onpointerdown=e=>{if(!data.owner&&!data.room.student_board)return;canvas.setPointerCapture(e.pointerId);points=[point(e)];};canvas.onpointermove=e=>{if(!points||points.length>=3000)return;points.push(point(e));stroke(points.slice(-2));};canvas.onpointerup=async()=>{if(!points)return;const finished=points;points=null;await send('posts',{kind:'board',points:finished});};canvas.onpointercancel=()=>{points=null;paint();};if(data.owner)main.querySelector('#clear').onclick=()=>{const d=dialog('Clear shared board?','<button id="yes">Clear board</button>');d.querySelector('#yes').onclick=async()=>{await send('posts',{kind:'clear'});d.close();};};}
 main.querySelector('#attend').onclick=async()=>{await send('attendance',{});toast('Attendance recorded.');};
 main.querySelector('#hand').onclick=()=>send('posts',{kind:'hand'});const chat=main.querySelector('#chat');bindForm(chat,async b=>{await send('posts',{kind:'chat',...b});chat.reset();});
 let latest=0;async function refresh(){const n=++latest;const r=await api(url);if(n!==latest||closed)return;data=r;paint();}
 paint();const stream=new EventSource('/api/'+url+'/events');stream.onmessage=()=>refresh().catch(e=>toast(e.message));
 return ()=>{closed=true;stream.close();disposeMedia();};
}
