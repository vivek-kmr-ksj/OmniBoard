import {api,esc,icon,bindForm} from './ui.js';

export const supportEmail='omniboardd@gmail.com';
const kinds={bug:'Bug report',performance:'Performance issue',suggestion:'Feature suggestion',other:'Other feedback'};

export async function mountFeedback(main,user,previousPage){
 main.innerHTML='<section class="heading"><div><h1>Feedback and support</h1><p>Report a classroom issue or suggest a new feature.</p></div></section>'+
 '<section class="pane feedback-pane"><form>'+
 '<label class="field">Category<select name="kind">'+Object.entries(kinds).map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('')+'</select></label>'+
 '<label class="field">Title<input name="title" required maxlength="120"></label>'+
 '<label class="field">Workspace page<input name="page" maxlength="100"></label>'+
 '<label class="field">Details<textarea name="message" required minlength="5" maxlength="3000" rows="6" placeholder="Describe what happened or the feature you would like."></textarea></label>'+
 '<div class="row"><button class="primary">Save feedback</button><button data-draft type="button">'+icon('tutor',17)+' Prepare email</button></div>'+
 '<p role="status" data-status></p><a class="btn" data-feedback-email hidden>Open email draft</a></form><p class="sub">Support email · '+supportEmail+'</p></section>';
 const form=main.querySelector('form'),status=main.querySelector('[data-status]'),draft=main.querySelector('[data-feedback-email]');
 form.elements.page.value=previousPage;
 function prepare(data,receipt){
  const subject='OmniBoard '+kinds[data.kind]+': '+data.title;
  const body=[data.message,data.page&&'Workspace page: '+data.page,receipt&&'Report reference: '+receipt].filter(Boolean).join('\n\n');
  draft.href='mailto:'+supportEmail+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  draft.hidden=false;
 }
 form.oninput=()=>{draft.hidden=true;status.textContent='';};
 form.querySelector('[data-draft]').onclick=()=>{
  if(!form.reportValidity())return;
  prepare(Object.fromEntries(new FormData(form)));
  status.textContent='Open the draft in your email app and choose Send.';
 };
 bindForm(form,async data=>{
  try{
   const report=await api('feedback','POST',data);prepare(data,report.id);
   status.textContent='Saved as '+report.id+'. To email the team, open the draft and choose Send.';
  }catch(error){
   prepare(data);status.textContent=(error instanceof TypeError?'Could not save while offline.':error.message)+' You can still prepare an email.';
  }
 });
 if(user?.role==='admin'){
  const {entries}=await api('feedback');
  const list=document.createElement('section');list.className='pane section';
  list.innerHTML='<h2>Recent submissions</h2>'+(entries.length?entries.map(item=>'<details><summary>'+esc(kinds[item.kind]+' · '+item.title)+'</summary><p>'+esc(item.message)+'</p><small>'+esc(item.page+' · '+new Date(item.created).toLocaleString())+'</small></details>').join(''):'<p>No feedback received.</p>');
  main.append(list);
 }
}
