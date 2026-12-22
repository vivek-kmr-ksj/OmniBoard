import {api,bindForm,dialog,esc,toast} from './ui.js';

const teachingFields={
 level:'Classes taught',institution:'Institution',board:'Board or university',branch:'Course taught',
 subject:'Teaching subject',language:'Preferred language',goals:'Teaching goal'
};

const accountLists={
 active:'Active accounts',
 suspended:'Suspended accounts',
 removed:'Removed accounts'
};

export async function adminPanel(host,user){
 const global=user.role==='admin';
 const area=document.createElement('section');area.className='admin-workspace';host.append(area);
 let page=0,query='',status='active',sort='nameAsc',role='',request=0;
 async function paint(){
  const current=++request;
  const data=await api('admin?'+new URLSearchParams({page,q:query,status,sort,role}));
  if(current!==request)return;
  if(page&&page*50>=data.total){page=Math.max(0,Math.ceil(data.total/50)-1);return paint();}
  const tabs=global?'<div class="row admin-lists" role="group" aria-label="Account lists">'+Object.entries(accountLists).map(([key,label])=>
   '<button type="button" data-list="'+key+'" aria-pressed="'+(key===status)+'" class="'+(key===status?'primary':'')+'">'+label+' ('+(data.counts[key]||0)+')</button>').join('')+'</div>':'';
  area.innerHTML='<div class="admin-summary"><div class="pane"><strong>'+(data.counts.active||0)+'</strong><span>Active accounts</span></div><div class="pane"><strong>'+data.institutions.length+'</strong><span>Institutions</span></div>'+(global?'<a class="btn" href="#feedback">Review feedback and bug reports</a>':'')+'</div>'+
   (global?'<section class="pane"><h2>Institution management</h2><form data-add><label class="field">New institution<input name="name" required maxlength="140"></label><button>Create institution</button></form>'+data.institutions.map(i=>'<div class="listrow"><strong>'+esc(i.name)+'</strong><span>'+(i.blocked?'Blocked':'Active')+'</span><button data-inst="'+esc(i.id)+'" data-action="'+(i.blocked?'unblockInstitution':'blockInstitution')+'">'+(i.blocked?'Unblock':'Block')+'</button><button data-inst="'+esc(i.id)+'" data-action="removeInstitution">Remove</button></div>').join('')+'</section>':'')+
   '<section class="pane"><h2>'+accountLists[status]+'</h2>'+tabs+'<form data-search><label class="field">Find an account<input type="search" name="query" maxlength="100" value="'+esc(query)+'" placeholder="'+(global?'Name, email or role':'Name or role')+'"></label><label class="field">Role<select name="role"><option value="">All roles</option><option value="teacher">Teacher</option><option value="institution_admin">Institute admin</option>'+(global?'<option value="admin">Platform admin</option>':'')+'</select></label><label class="field">Sort by<select name="sort"><option value="nameAsc">Name A–Z</option><option value="nameDesc">Name Z–A</option><option value="role">Role, then name</option></select></label><button>Apply filters</button></form>'+
   (data.users.length?'':'<p>No matching accounts.</p>')+'<div data-users></div><div class="row"><button data-prev '+(page?'':'disabled')+'>Previous</button><span>Page '+(page+1)+'</span><button data-next '+((page+1)*50<data.total?'':'disabled')+'>Next</button></div></section>';
  for(const button of area.querySelectorAll('[data-list]'))button.onclick=async()=>{
   if(status===button.dataset.list)return;
   status=button.dataset.list;page=0;query='';await paint();
  };
  for(const btn of area.querySelectorAll('[data-inst]'))btn.onclick=async()=>{
   const remove=btn.dataset.action==='removeInstitution';
   if(!confirm(btn.textContent+' '+btn.parentElement.querySelector('strong').textContent+'? '+(remove?'Member accounts and notebooks will be kept.':btn.dataset.action==='blockInstitution'?'Members will lose access until unblocked.':'')))return;
   try{await api('admin','POST',{action:btn.dataset.action,institution:btn.dataset.inst});await paint()}catch(e){alert(e.message)}
  };
  if(global)bindForm(area.querySelector('[data-add]'),async b=>{await api('admin','POST',{action:'institution',...b});await paint();});
  const list=area.querySelector('[data-users]');
  for(const account of data.users){
   const row=document.createElement('details');row.className='admin-account';
   const institution=data.institutions.find(item=>item.id===account.institution_id)?.name||'Independent';
   const profile=Object.entries(teachingFields).filter(([key])=>account.profile?.[key]);
   const picture=account.hasPhoto?'<img loading="lazy" class="account-photo" src="/api/admin/profile-photo/'+encodeURIComponent(account.id)+'" alt="">':'';
   row.innerHTML='<summary>'+picture+'<span><strong>'+esc(account.name)+'</strong>'+(account.email?'<small>'+esc(account.email)+'</small>':'')+'</span><span class="meta">'+esc(account.role.replaceAll('_',' '))+'</span></summary>'+
    '<dl><dt>Account status</dt><dd>'+esc(status[0].toUpperCase()+status.slice(1))+'</dd>'+
    (status==='removed'?'<dt>Removed on</dt><dd>'+esc(new Date(account.removed_at).toLocaleDateString())+'</dd>':'<dt>Assigned institution</dt><dd>'+esc(institution)+'</dd>')+
    (global&&status!=='removed'?'<dt>Email status</dt><dd>'+(account.verified?'Verified':'Unverified')+'</dd>':'')+
    profile.map(([key,label])=>'<dt>'+label+'</dt><dd>'+esc(account.profile[key])+'</dd>').join('')+'</dl>';
   list.append(row);
   if(status==='removed'||account.id===user.id||account.role==='admin'||(!global&&account.role==='institution_admin'))continue;
   if(global){
    const actions=document.createElement('div');actions.className='row';
    const addAction=(action,label,message)=>{
     const button=document.createElement('button');button.type='button';button.textContent=label;
     button.onclick=()=>{
      const confirm=dialog(label+' '+account.name,'<p>'+esc(message)+'</p><form class="row"><button class="primary">Confirm '+esc(label)+'</button><button type="button" data-cancel>Cancel</button></form>');
      confirm.querySelector('[data-cancel]').onclick=()=>confirm.close();
      bindForm(confirm.querySelector('form'),async()=>{
       await api('admin','POST',{action,user:account.id});confirm.close();toast(action==='restore'?'Account moved to Active.':action==='suspend'?'Account moved to Suspended.':'Account moved to Removed.');await paint();
      });
     };
     actions.append(button);
    };
    if(status==='active'){
     addAction('suspend','Suspend','Sign this user out and block this email from signing in or registering until you unsuspend it.');
     addAction('remove','Remove','Permanently delete the account and its saved workspace. The email can register again with verification.');
    }else addAction('restore','Unsuspend','Move this account back to Active and allow the user to sign in again.');
    row.append(actions);
   }
   if(status!=='active')continue;
   const form=document.createElement('form');form.className='row';
   form.innerHTML='<select aria-label="Role" name="role">'+(global?['teacher','institution_admin']:['teacher']).map(role=>'<option value="'+role+'">'+role.replaceAll('_',' ')+'</option>').join('')+'</select>'+
    (global?'<select aria-label="Institution" name="institution"><option value="">Independent</option>'+data.institutions.map(item=>'<option value="'+esc(item.id)+'">'+esc(item.name)+'</option>').join('')+'</select>':'')+'<button>Save access</button>';
   row.append(form);
   form.elements.role.value=account.role;
   if(global)form.elements.institution.value=account.institution_id||'';
   bindForm(form,async b=>{await api('admin','POST',{action:'membership',user:account.id,...b});toast('Account access updated.');await paint();});
  }
  const search=area.querySelector('[data-search]');
  search.elements.role.value=role;search.elements.sort.value=sort;
  bindForm(search,async data=>{role=data.role;sort=data.sort;query=data.query;page=0;await paint();});
  area.querySelector('[data-prev]').onclick=async()=>{page--;await paint();};
  area.querySelector('[data-next]').onclick=async()=>{page++;await paint();};

 }
 await paint();
}
