import {api,dialog,bindForm,esc,toast,download} from './ui.js';
export const field=(title,name,type='text',value='',attrs='')=>'<label class="field">'+esc(title)+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+attrs+'></label>';
const password=(newPass=false)=>field('Password','password','password','','required maxlength="256" autocomplete="'+(newPass?'new-password" minlength="10':'current-password')+'"');
export function auth(mode='login'){
 const register=mode==='register',forgot=mode==='forgot';
 const d=dialog(register?'Create your account':forgot?'Reset your password':'Sign in to OmniBoard','<p class="sub">'+(forgot?'We’ll send a recovery link to your account email.':'Your account keeps notebooks and classroom work together.')+'</p><br><form>'+
 (register?field('Full name','name','text','','required maxlength="80" autocomplete="name"'):'')+field('Email','email','email','','required autocomplete="email"')+(forgot?'':password(register))+
 (register?'<label class="field">Workspace role<select name="role"><option value="student">Student</option><option value="teacher">Teacher</option></select></label>':'')+
 (!forgot?'<label class="check"><input type="checkbox" name="remember"> Remember me on this device</label>':'')+
 '<button class="primary">'+(register?'Create account':forgot?'Send recovery link':'Sign in')+'</button><p data-auth-error role="alert" hidden></p></form><div class="row section"><button data-mode="'+(register||forgot?'login':'register')+'">'+(register||forgot?'Back to sign in':'Create account')+'</button>'+(!register&&!forgot?'<button data-mode="forgot">Forgot password?</button>':'')+'</div>');
 d.querySelectorAll('[data-mode]').forEach(el=>el.onclick=()=>auth(el.dataset.mode));bindForm(d.querySelector('form'),async b=>{
  const error=d.querySelector('[data-auth-error]');error.hidden=true;
  try{await api(mode,'POST',b);}
  catch(e){
   const local=['127.0.0.1','localhost'].includes(location.hostname);
   error.textContent=e instanceof TypeError&&local?'OmniBoard server is offline. Open Start OmniBoard.command on this Mac, then sign in in the window it opens.':e.message;
   error.hidden=false;return;
  }
  if(forgot){d.close();toast('If the account exists, check your email.');return;}sessionStorage.removeItem('offline-user');location.hash=register?'settings':'overview';location.reload();});
}
export function accountToken(main,route,token){
 main.innerHTML='<section class="pane"><h2>'+(route==='reset'?'Choose a new password':'Verify email address')+'</h2><form>'+(route==='reset'?password(true):'')+'<button class="primary">Continue</button></form></section>';
 bindForm(main.querySelector('form'),async b=>{await api(route,'POST',{...b,token});location.hash='overview';toast('Account updated.');});
}
export async function settings(main,{user,store}){
 const prefs=await store.load('appearance')||{},p=user?.profile||{};
 main.innerHTML='<div class="grid2"><section class="pane"><h2>Academic profile</h2>'+(user?'<p class="sub">'+esc(user.name)+' · '+esc(user.email)+' · '+esc(user.role)+'</p><br><form id="profile">'+['level','institution','board','branch','subject','language','goals'].map((s,i)=>field(['Class or academic year','Institution','Board or university','Course or branch','Preferred subject','Preferred language','Learning goal'][i],s,'text',p[s]||'','maxlength="180"')).join('')+'<button class="primary">Save preferences</button></form>':'<p>Sign in to sync your academic profile and join classes.</p><button id="signin">Sign in</button>')+'</section><div class="stack"><section class="pane"><h2>Display</h2><form id="display"><label class="check"><input type="checkbox" name="contrast" '+(prefs.contrast?'checked':'')+'> Higher contrast</label><label class="field">Text size<select name="size"><option>100%</option><option>112%</option><option>125%</option></select></label><button>Apply display settings</button></form></section><section class="pane"><h2>Workspace data</h2><p>Download the notebooks, lab setups and activity saved in this workspace.</p><button id="backup">Export workspace</button><label class="field section">Restore workspace backup<input id="restore" type="file" accept=".json"></label></section>'+(user?'<section class="pane"><h2>Account</h2><div class="row">'+(!user.verified?'<button id="verify">Send verification link</button>':'Email verified')+'<button id="logout">Sign out</button><button id="delete">Delete account</button></div></section>':'')+'</div></div>';
 main.querySelector('#signin')?.addEventListener('click',()=>auth());
 if(user){bindForm(main.querySelector('#profile'),async b=>{const r=await api('profile','PUT',b);Object.assign(user,r.user);toast('Academic profile saved.');});
 main.querySelector('#logout').onclick=async()=>{await api('logout','POST',{});sessionStorage.removeItem('offline-user');location.hash='overview';location.reload();};
 main.querySelector('#verify')?.addEventListener('click',async()=>{await api('verification','POST',{});toast('Check your email for the verification link.');});
 main.querySelector('#delete').onclick=()=>{const d=dialog('Delete this account?','<p>This permanently removes your notebooks, classrooms and submissions from the server and this browser.</p><form>'+password()+'<button>Delete permanently</button></form>');bindForm(d.querySelector('form'),async b=>{await api('account','DELETE',b);await store.clear();sessionStorage.removeItem('offline-user');location.hash='overview';location.reload();});};}
 main.querySelector('#display select').value=prefs.size||'100%';bindForm(main.querySelector('#display'),async b=>{await store.save('appearance',b);applyAppearance(b);toast('Display settings saved.');});
 main.querySelector('#backup').onclick=()=>download('omniboard-workspace.json',JSON.stringify({format:'omniboard-workspace-1',entries:store.entries()}));
 main.querySelector('#restore').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.size>40e6)throw Error('Backup exceeds 40 MB.');const b=JSON.parse(await f.text());if(b.format!=='omniboard-workspace-1'||!Array.isArray(b.entries)||!b.entries.every(r=>Array.isArray(r)&&r.length===2&&typeof r[0]==='string'&&r[0].length<=180))throw Error('Invalid workspace backup.');
 const d=dialog('Restore this workspace?','<p>Matching saved items will be replaced with the versions in this backup.</p><button class="primary" id="apply">Restore backup</button>');d.querySelector('#apply').onclick=async()=>{for(const [k,v] of b.entries)await store.save(k,v);d.close();location.reload();};};
}
export function applyAppearance(p){document.body.classList.toggle('contrast',!!p?.contrast);document.documentElement.style.fontSize=['112%','125%'].includes(p?.size)?p.size:'100%';}
