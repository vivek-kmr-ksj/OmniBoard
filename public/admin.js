import {api,bindForm,esc,toast} from './ui.js';
export async function adminPanel(host,user){
 const area=document.createElement('section');area.className='section pane';host.append(area);
 async function paint(){const data=await api('admin'),global=user.role==='admin';area.innerHTML='<h2>Institution administration</h2>'+(global?'<form data-add><label class="field">New institution<input name="name" required maxlength="140"></label><button>Create institution</button></form>':'')+'<div data-users></div>';
 if(global)bindForm(area.querySelector('[data-add]'),async b=>{await api('admin','POST',{action:'institution',...b});await paint();});
 for(const u of data.users){const row=document.createElement('div');row.className='listrow';row.innerHTML='<strong>'+esc(u.name)+'</strong>';area.querySelector('[data-users]').append(row);
 if(u.id===user.id||u.role==='admin'||!global&&u.role==='institution_admin'){row.append(u.role);continue;}
 const form=document.createElement('form');form.className='row';form.innerHTML='<select aria-label="Role" name="role">'+(global?['student','teacher','institution_admin']:['student','teacher']).map(r=>'<option>'+r+'</option>').join('')+'</select>'+(global?'<select aria-label="Institution" name="institution"><option value="">Independent</option>'+data.institutions.map(i=>'<option value="'+esc(i.id)+'">'+esc(i.name)+'</option>').join('')+'</select>':'')+'<button>Save</button>';row.append(form);form.elements.role.value=u.role;if(global)form.elements.institution.value=u.institution_id||'';
 bindForm(form,async b=>{await api('admin','POST',{action:'membership',user:u.id,...b});toast('Account updated.');await paint();});}
 }await paint();
}
