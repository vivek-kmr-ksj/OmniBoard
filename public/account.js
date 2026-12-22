import {api,dialog,bindForm,esc,toast,download} from './ui.js';
export const field=(title,name,type='text',value='',attrs='')=>'<label class="field">'+esc(title)+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+attrs+'></label>';
const password=(newPass=false)=>field('Password','password','password','','required maxlength="256" autocomplete="'+(newPass?'new-password" minlength="10':'current-password')+'"');
export function auth(){location.hash='login';}
export function accountPage(main,mode,mail,{requireLogin=false,destination='overview'}={}){
 const register=mode==='register',forgot=mode==='forgot';
 const heading=register?'Create a teacher account':forgot?'Reset your password':'Sign in to OmniBoard';
 main.innerHTML='<section class="account-entry"><div class="account-brand"><img src="/icon.svg" alt=""><strong>OmniBoard</strong><p>Your classroom whiteboard, labs and lesson notebooks.</p></div><div class="pane"><h1>'+heading+'</h1><form>'+
 (register?field('Full name','name','text','','required maxlength="80" autocomplete="name"')+'<div hidden><label>Leave this blank<input name="nickname" autocomplete="off" tabindex="-1"></label></div>':'')+
 field(register?'Gmail address':'Email address','email','email',sessionStorage.getItem('auth-email')||'','required maxlength="254" autocomplete="username"'+(register?' pattern="[A-Za-z0-9]+(?:[.][A-Za-z0-9]+)*@[Gg][Mm][Aa][Ii][Ll][.][Cc][Oo][Mm]" title="Enter an @gmail.com address without a + alias"':''))+
 (forgot?'':password(register)+'<label class="check"><input type="checkbox" data-reveal> Show password</label>'+(requireLogin?'<p class="sub">You stay signed in on this browser for 30 days unless you sign out.</p>':'<label class="check"><input type="checkbox" name="remember"> Keep me signed in on this device</label>'))+
 (register?'<p class="sub">Use your @gmail.com address and an OmniBoard password of at least 10 characters. We will email you a verification code.</p>':'')+
 '<button class="primary">'+(register?'Send verification code':forgot?'Send recovery link':'Sign in')+'</button><p data-auth-status role="alert" hidden></p></form><div class="row section">'+
 (register||forgot?'<a class="btn" href="#login">Back to sign in</a>':'<a class="btn" href="#register">Create account</a>'+'<a href="#forgot">Change or reset password</a>')+
 (requireLogin?'':'<a href="#overview" data-guest>Continue without an account</a>')+'</div><footer class="row section"><a href="/privacy.html">Privacy notice</a><a href="/terms.html">Terms of use</a></footer></div></section>';
 if(forgot){
  const submit=main.querySelector('button.primary');
  const info=document.createElement('p');info.className='sub';
  info.textContent=mail?'We will send a one-time link to your registered email. It expires in 30 minutes.':'Email recovery is unavailable on this server. Open your connected OmniBoard site to request a reset.';
  submit.before(info);submit.disabled=!mail;
 }
 const form=main.querySelector('form'),status=main.querySelector('[data-auth-status]');
 form.elements.email.oninput=()=>sessionStorage.setItem('auth-email',form.elements.email.value);
 main.querySelector('[data-reveal]')?.addEventListener('change',e=>form.elements.password.type=e.target.checked?'text':'password');
 main.querySelector('[data-guest]')?.addEventListener('click',()=>localStorage.setItem('omniboard-guest','yes'));
 function signedIn(){
  sessionStorage.removeItem('auth-email');sessionStorage.removeItem('offline-user');localStorage.removeItem('omniboard-guest');
  sessionStorage.removeItem('after-login');location.replace('#'+(register&&destination==='overview'?'settings':destination));location.reload();
 }
 bindForm(form,async data=>{
  status.hidden=true;
  let result;
  try{
   if(register&&requireLogin){
    const {nonce}=await api('signup-challenge');
    const encoder=new TextEncoder();
    let proof=0;
    for(;proof<=1000000;proof++){
     const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(nonce+':'+proof)));
     if(digest[0]===0&&digest[1]<16)break;
    }
    Object.assign(data,{nonce,proof});
   }
   result=await api(mode,'POST',data);
  }
  catch(error){status.textContent=error instanceof TypeError?(requireLogin?'The account server is unavailable. Try again when you are connected.':'The account server is unavailable. You can continue in the offline workspace.'):error.message;status.hidden=false;return;}
  if(forgot){status.textContent='If the account exists, check your email.';status.hidden=false;return;}
  if(!result.verificationRequired){signedIn();return;}
  main.querySelector('h1').textContent='Verify your Gmail address';
  form.innerHTML='<p>Enter the six-digit code sent to <strong>'+esc(data.email.trim())+'</strong>. It expires in 10 minutes.</p><label class="field">Verification code<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required></label><button class="primary">Verify and create account</button><p data-otp-error role="alert"></p>';
  form.elements.code.focus();
  bindForm(form,async ({code})=>{
   const errorText=form.querySelector('[data-otp-error]');errorText.textContent='';
   try{await api('register/confirm','POST',{challenge:result.challenge,code});signedIn();}
   catch(error){errorText.textContent=error.message;}
  });
 });
}
async function photoAsJpeg(file){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10_000_000)throw Error('Choose a JPEG, PNG or WebP image under 10 MB.');
 const url=URL.createObjectURL(file);
 try{
  const image=new Image();image.src=url;await image.decode();
  const side=Math.min(image.naturalWidth,image.naturalHeight);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,256,256);
  ctx.drawImage(image,(image.naturalWidth-side)/2,(image.naturalHeight-side)/2,side,side,0,0,256,256);
  return canvas.toDataURL('image/jpeg',.85).split(',')[1];
 }finally{URL.revokeObjectURL(url);}
}
export function profilePhoto(user){
 return user?.hasPhoto?'<img class="account-photo" src="/api/profile/photo" alt="">':'';
}
export function accountToken(main,route,token){
 main.innerHTML='<section class="pane"><h2>'+(route==='reset'?'Choose a new password':'Verify email address')+'</h2><form>'+(route==='reset'?password(true)+field('Confirm new password','confirmPassword','password','','required autocomplete="new-password" maxlength="256"') :'')+'<button class="primary">Continue</button></form></section>';
 bindForm(main.querySelector('form'),async b=>{if(route==='reset'&&b.password!==b.confirmPassword)throw Error('Enter the same new password in both fields.');
  await api(route,'POST',{password:b.password,token});
  if(route==='reset'){sessionStorage.removeItem('offline-user');location.replace('#login');toast('Password changed. Sign in with your new password.');location.reload();return;}
  location.replace('#overview');toast('Email verified.');});
}
export async function settings(main,{user,store,mail,signOut}){
 const prefs=await store.load('appearance')||{},p=user?.profile||{};
 main.innerHTML='<div class="grid2"><section class="pane"><h2>Teaching profile</h2>'+(user?'<p class="sub">'+esc(user.name)+' · '+esc(user.email)+' · '+esc(user.role)+'</p><div class="profile-photo">'+profilePhoto(user)+'<label class="field">Profile photo<input id="photo" type="file" accept="image/jpeg,image/png,image/webp"></label>'+(user.hasPhoto?'<button id="remove-photo">Remove photo</button>':'')+'</div><form id="profile">'+['level','institution','board','branch','subject','language','goals'].map((s,i)=>field(['Classes taught','Institution','Board or university','Course taught','Teaching subject','Preferred language','Teaching goal'][i],s,'text',p[s]||'','maxlength="180"')).join('')+'<button class="primary">Save preferences</button></form>':'<p>Sign in to sync your teaching profile and lesson notebooks.</p><button id="signin">Sign in</button>')+'</section><div class="stack"><section class="pane"><h2>Display</h2><form id="display"><label class="check"><input type="checkbox" name="contrast" '+(prefs.contrast?'checked':'')+'> Higher contrast</label><label class="field">Text size<select name="size"><option>100%</option><option>112%</option><option>125%</option></select></label><button>Apply display settings</button></form></section><section class="pane"><h2>Workspace data</h2><p>Download the notebooks, lab setups and activity saved in this workspace.</p><button id="backup">Export workspace</button><label class="field section">Restore workspace backup<input id="restore" type="file" accept=".json"></label></section>'+(user?'<section class="pane"><h2>Account</h2><p><a class="textlink" href="/privacy.html">Privacy notice</a> · <a class="textlink" href="/terms.html">Terms of use</a></p><p>Platform administrators can see your account email, profile photo and saved teaching profile. Only a password hash is stored for sign-in.</p><div class="row">'+(user.verified?'Email verified':mail?'<button id="verify">Send verification link</button>':'')+'<a href="#forgot">Change password</a><button id="logout">Sign out</button><button id="delete">Delete account</button></div></section>':'')+'</div></div>';
 main.querySelector('#signin')?.addEventListener('click',()=>auth());
 if(user){
 main.querySelector('#photo').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{await api('profile/photo','PUT',{jpeg:await photoAsJpeg(file)});location.reload();}
  catch(error){toast(error.message);e.target.value='';}
 };
 main.querySelector('#remove-photo')?.addEventListener('click',async()=>{await api('profile/photo','DELETE',{});location.reload();});
 bindForm(main.querySelector('#profile'),async b=>{const r=await api('profile','PUT',b);Object.assign(user,r.user);toast('Teaching profile saved.');});
 const signOutButton=main.querySelector('#logout');
 signOutButton.onclick=async()=>{
  signOutButton.disabled=true;signOutButton.textContent='Signing out…';
  try{await api('logout','POST',{}, {timeout:8000});await signOut();}
  catch{
   try{if(!(await api('me','GET',undefined,{timeout:3500})).user){await signOut();return;}}catch{}
   signOutButton.disabled=false;signOutButton.textContent='Retry sign out';
   toast('Sign-out could not be confirmed. Check the connection and try again.');
  }
 };
 main.querySelector('#verify')?.addEventListener('click',async()=>{await api('verification','POST',{});toast('Check your email for the verification link.');});
 main.querySelector('#delete').onclick=()=>{const d=dialog('Delete this account?','<p>This permanently removes your saved teaching workspace from the server and this browser.</p><form>'+password()+'<button>Delete permanently</button></form>');bindForm(d.querySelector('form'),async b=>{await api('account','DELETE',b);await store.clear();sessionStorage.removeItem('offline-user');location.replace('#login');location.reload();});};}
 main.querySelector('#display select').value=prefs.size||'100%';bindForm(main.querySelector('#display'),async b=>{await store.save('appearance',b);applyAppearance(b);toast('Display settings saved.');});
 main.querySelector('#backup').onclick=async()=>{try{await store.sync();download('omniboard-workspace.json',JSON.stringify({format:'omniboard-workspace-1',entries:store.entries()}));}catch(error){toast(error.message);}};
 main.querySelector('#restore').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.size>40e6)throw Error('Backup exceeds 40 MB.');const b=JSON.parse(await f.text());if(b.format!=='omniboard-workspace-1'||!Array.isArray(b.entries)||!b.entries.every(r=>Array.isArray(r)&&r.length===2&&typeof r[0]==='string'&&r[0].length<=180))throw Error('Invalid workspace backup.');
 const d=dialog('Restore this workspace?','<p>Matching saved items will be replaced with the versions in this backup.</p><button class="primary" id="apply">Restore backup</button>');d.querySelector('#apply').onclick=async()=>{for(const [k,v] of b.entries)await store.save(k,v);d.close();location.reload();};};
}
export function applyAppearance(p){document.body.classList.toggle('contrast',!!p?.contrast);document.documentElement.style.fontSize=['112%','125%'].includes(p?.size)?p.size:'100%';}
