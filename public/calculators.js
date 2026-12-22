import {esc,bindForm} from './ui.js';
import {compileExpression} from './math.js';
import {mountGraph,mountOnlineTool} from './studio-player.js';

const guides={
 'ti-84':['TI graphing keypad','Evaluate expressions, then use the coordinate grid to graph a function.',
  ['Enter an expression or use the keypad. Select Calculate or press Enter.','Choose Degrees for angles such as sin(30).','Open Graphing calculator to plot a function such as y = x^2.'],
  'In Degrees mode, sin(30) gives 0.5.'],
 'ti-30xs':['TI-30XS','Evaluate powers, fractions and scientific functions with calculation history.',
  ['Use parentheses around a whole numerator or denominator.','Use ^ for powers, sqrt() for square roots and fact() for factorials.','Use Ans in the next expression to reuse the last result.'],
  '(1/2 + 1/3) gives approximately 0.8333333333.'],
 scientific:['Scientific calculator','Calculate trigonometry, logarithms, powers and roots.',
  ['Choose Radians or Degrees. Enter the expression and select Calculate.','Open More functions for inverse trigonometry, roots, combinations and statistics.','Separate arguments with commas. Try root(27,3), ncr(5,2) or mean(2,4,6).'],
  'sqrt(81) + log10(100) gives 11.'],
 graphing:['Graphing calculator','Plot equations and compare curves on the coordinate grid.',
  ['Type y = x^2 in the first expression. The graph updates as you type.','Add a second expression such as y = 2*x to compare both curves.','Drag to move the grid. Use the zoom buttons or Reset view to reframe.'],
  'y = x^2 and y = 2*x intersect at (0, 0) and (2, 4).'],
 differential:['Differential equations','Solve a first-order initial-value problem numerically.',
  ['Enter dy/dx using x and y. Set the initial x and y.','Choose an end x and positive step size. Select Solve to see the curve and sample values.','Try a smaller step size to compare results.'],
  'For dy/dx = y, starting at (0, 1), y at x = 1 is approximately 2.71828.'],
 gpa:['GPA calculator','Calculate a semester GPA, combine semesters or plan a target GPA.',
  ['Select the calculation you want. Enter credits and grade points on the same scale.','Use Add row for more courses or semesters.','For a target, enter your completed credits and GPA, planned credits and target.'],
  'A 4.0 in a 3-credit course and a 3.0 in a 1-credit course give a GPA of 3.75.'],
 grade:['Grade calculator','Convert earned points or missed questions into a score.',
  ['Choose Points earned, or choose Questions missed if all questions carry equal marks.','Enter the total and the measured value. Select Calculate grade.'],
  '18 out of 20 points, or 2 missed out of 20 equal questions, gives 90%.']
};
export const calculators=Object.entries(guides).map(([key,[title,summary]])=>[key,title,summary]);
const format=value=>String(Number(value.toPrecision(11)));
const numeric=(name,label,value,attrs='')=>'<label class="field">'+label+'<input type="number" name="'+name+'" value="'+value+'" step="any" '+attrs+' required></label>';

function keypad(host,id){
 const digits=[['7','7'],['8','8'],['9','9'],['÷','/'],['√','sqrt('],['4','4'],['5','5'],['6','6'],['×','*'],['x²','^2'],['1','1'],['2','2'],['3','3'],['−','-'],['xʸ','^'],['0','0'],['.','.'],['π','pi'],['+','+'],['Ans','ans']];
 const functions=[['(','('],[')',')'],['sin','sin('],['cos','cos('],['tan','tan('],['ln','ln('],['log','log10('],['x!','fact('],['%','pct('],['e','e']];
 const advanced=[['sin⁻¹','asin('],['cos⁻¹','acos('],['tan⁻¹','atan('],['eˣ','exp('],['|x|','abs('],['Round','round('],['ⁿ√','root('],['nPr','npr('],['nCr','ncr('],['Mean','mean('],['Sample SD','stdev('],['Population SD','stdevp('],[',',',']];
 const keys=items=>'<div class="native-keys">'+items.map(([key,value])=>'<button type="button" data-key="'+esc(value)+'">'+esc(key)+'</button>').join('')+'</div>';
 const extra=id==='scientific'?'<details class="calc-key-group"><summary>More functions</summary>'+keys(advanced)+'</details>':'';
 host.innerHTML='<form class="native-calculator calc-keypad" data-keypad="'+id+'"><div class="calc-display"><label class="field">Expression<input name="expression" maxlength="256" autocomplete="off" placeholder="e.g. sqrt(81) + log10(100)" required></label><output aria-label="Result"></output></div><div class="calc-controls"><label class="field">Angle unit<select name="angle"><option value="rad">Radians</option><option value="deg">Degrees</option></select></label><button type="button" data-clear>Clear</button><button type="button" data-back>Backspace</button></div><div class="calc-main-keys"><fieldset class="calc-key-group"><legend>Numbers and operators</legend>'+keys(digits)+'</fieldset><fieldset class="calc-key-group"><legend>Functions</legend>'+keys(functions)+'</fieldset></div><button class="primary calc-equals">Calculate =</button>'+extra+'</form><details class="calc-history"><summary>Calculation history</summary><ol></ol></details>'+(id==='ti-84'?'<a class="btn" href="#calculators/graphing">Open Graphing calculator</a>':'');
 const form=host.querySelector('form'),input=form.elements.expression,out=host.querySelector('output'),history=host.querySelector('ol');
 let answer=0;
 function insert(value,remove=false){
  const start=input.selectionStart??input.value.length,end=input.selectionEnd??start;
  input.setRangeText(value,remove&&start===end?Math.max(0,start-1):start,end,'end');
  input.focus();
 }
 for(const button of form.querySelectorAll('[data-key]'))button.onclick=()=>insert(button.dataset.key);
 form.querySelector('[data-back]').onclick=()=>insert('',true);
 form.querySelector('[data-clear]').onclick=()=>{input.value='';out.value='';input.focus();};
 bindForm(form,data=>{
  try{
   const source=data.expression.toLowerCase().replaceAll('π','pi').replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-').replaceAll('²','^2');
   const value=compileExpression(source,['ans'],{degrees:data.angle==='deg'})({ans:answer});
   if(!Number.isFinite(value))throw Error('Result is undefined in the real-number range.');
   answer=value;
   out.value=format(value);
   const row=document.createElement('li');row.textContent=data.expression+' = '+out.value;history.prepend(row);
   if(history.children.length>10)history.lastElementChild.remove();
  }catch(error){out.value=error.message;}
 });
}

export function solveDifferential(expression,x,y,end,step){
 const count=Math.ceil(Math.abs(end-x)/step);
 if(!Number.isFinite(count)||step<=0||count>10000)throw Error('Use a positive step and at most 10,000 time steps.');
 const fn=compileExpression(expression.trim().toLowerCase(),['x','y']),value=(x,y)=>fn({x,y});
 const rows=[[x,y]],delta=count?(end-x)/count:0;
 const sampleEvery=Math.max(1,Math.ceil(count/120));
 for(let i=0;i<count;i++){
  const k1=value(x,y),k2=value(x+delta/2,y+delta*k1/2),k3=value(x+delta/2,y+delta*k2/2),k4=value(x+delta,y+delta*k3);
  y+=delta*(k1+2*k2+2*k3+k4)/6;
  x=i+1===count?end:x+delta;
  if(!Number.isFinite(y))throw Error('Solution became undefined. Try a shorter interval or smaller step.');
  if((i+1)%sampleEvery===0||i+1===count)rows.push([x,y]);
 }
 return rows;
}

function differential(host){
 host.innerHTML='<form class="native-calculator"><label class="field">dy/dx<input name="expression" maxlength="256" value="y" required></label><div class="calc-fields">'+numeric('x','Initial x',0)+numeric('y','Initial y',1)+numeric('end','End x',1)+numeric('step','Step size',.1,'min="0.000001"')+'</div><button class="primary">Solve</button><output aria-label="Solution"></output></form><div data-trajectory></div>';
 const form=host.querySelector('form'),trajectory=host.querySelector('[data-trajectory]'),out=form.querySelector('output');
 bindForm(form,data=>{
  try{
   const rows=solveDifferential(data.expression,+data.x,+data.y,+data.end,+data.step);
   const [end,result]=rows.at(-1);
   out.value='y('+format(end)+') ≈ '+format(result);
   const ys=rows.map(([,v])=>v),min=Math.min(...ys),max=Math.max(...ys);
   const coords=rows.map(([x,y])=>[18+364*((x-(+data.x))/(end-(+data.x)||1)),178-156*((y-min)/(max-min||1))].join(',')).join(' ');
   trajectory.innerHTML='<svg class="trajectory" viewBox="0 0 400 196" role="img" aria-label="Numerical solution curve"><polyline points="'+coords+'" stroke="currentColor" stroke-width="3" fill="none"/></svg><details><summary>Solution points</summary><table><thead><tr><th scope="col">x</th><th scope="col">y</th></tr></thead><tbody>'+rows.map(([x,y])=>'<tr><td>'+format(x)+'</td><td>'+format(y)+'</td></tr>').join('')+'</tbody></table></details>';
  }catch(error){out.value=error.message;trajectory.replaceChildren();}
 });
}

function grade(host){
 host.innerHTML='<form class="native-calculator"><label class="field">Entry mode<select name="mode"><option value="points">Points earned</option><option value="missed">Questions missed</option></select></label><div class="calc-fields">'+numeric('total','Total points',20,'min="0.01"')+numeric('value','Points earned',18,'min="0"')+'</div><button class="primary">Calculate grade</button><output aria-label="Grade"></output></form>';
 const form=host.querySelector('form'),{mode,total,value}=form.elements,out=form.querySelector('output');
 mode.onchange=()=>{
  const missed=mode.value==='missed';
  total.parentElement.firstChild.data=missed?'Total questions':'Total points';
  value.parentElement.firstChild.data=missed?'Questions missed':'Points earned';
  total.step=value.step=missed?'1':'any';total.min=missed?'1':'0.01';out.value='';
 };
 bindForm(form,data=>{
  const total=Number(data.total),value=Number(data.value);
  out.value=value>total?'The entered value exceeds the total.':format(100*(data.mode==='missed'?total-value:value)/total)+'%';
 });
}

function gpa(host){
 host.innerHTML='<form class="native-calculator"><label class="field">Calculation<select name="mode"><option value="courses">Semester GPA</option><option value="semesters">Combined GPA</option><option value="target">Target GPA</option></select></label><div data-gpa-fields></div><div class="row"><button type="button" data-gpa-add>Add row</button><button class="primary">Calculate GPA</button></div><output aria-label="GPA result"></output></form>';
 const form=host.querySelector('form'),fields=host.querySelector('[data-gpa-fields]'),add=host.querySelector('[data-gpa-add]'),out=host.querySelector('output'),mode=form.elements.mode;
 function appendRow(){
  const row=document.createElement('fieldset');
  row.className='calc-key-group';
  row.innerHTML='<legend></legend><div class="calc-fields">'+numeric('credits','Credits',3,'min="0.01"')+numeric('points',mode.value==='semesters'?'Semester GPA':'Grade points',4,'min="0"')+'</div><button type="button">Remove row</button>';
  row.querySelector('button').onclick=()=>{row.remove();renumber();out.value='';};
  fields.append(row);renumber();out.value='';
 }
 function renumber(){
  Array.from(fields.children).forEach((row,index)=>{
   row.querySelector('legend').textContent=(mode.value==='semesters'?'Semester ':'Course ')+(index+1);
   row.querySelector('button').disabled=fields.children.length===1;
  });
  add.disabled=fields.children.length>=30;
 }
 function setup(){
  fields.replaceChildren();out.value='';
  add.hidden=mode.value==='target';
  if(mode.value==='target'){
   fields.innerHTML='<div class="calc-fields">'+numeric('completed','Completed credits',30,'min="0"')+numeric('current','Current GPA',3,'min="0"')+numeric('planned','Planned credits',15,'min="0.01"')+numeric('target','Target GPA',3.2,'min="0"')+numeric('maximum','Maximum GPA on your scale',4,'min="0.01"')+'</div>';
  }else appendRow();
 }
 mode.onchange=setup;
 add.onclick=appendRow;
 form.addEventListener('input',()=>{out.value='';});
 form.addEventListener('submit',event=>{
  event.preventDefault();
  const values=new FormData(form);
  if(mode.value==='target'){
   const [completed,current,planned,target,maximum]=['completed','current','planned','target','maximum'].map(name=>Number(values.get(name)));
   if(current>maximum||target>maximum){out.value='Current and target GPA must fit the selected scale.';return;}
   const required=(target*(completed+planned)-completed*current)/planned;
   out.value=required>maximum+1e-9?'This target is outside the selected scale. Required GPA: '+format(required):'Required GPA: '+format(Math.max(0,required));
   return;
  }
  const credits=values.getAll('credits').map(Number),points=values.getAll('points').map(Number);
  const total=credits.reduce((sum,value)=>sum+value,0);
  out.value='GPA: '+format(points.reduce((sum,value,index)=>sum+value*credits[index],0)/total);
 });
 setup();
}

export async function mountCalculators(host,id,store,{embedded=false}={}){
 host.className='calculator-room';
 const selected=id||'scientific';
 const onlinePages={
  'ti84calcul-online':['TI84Calcul · Scientific keypad','https://ti84calcul.com/wp-content/uploads/2026/05/Desmos-Scientific-Calculator-Online-Free.html'],
  'ti84calcul-guide':['TI84Calcul · Original page','https://ti84calcul.com/online-scientific-calculator/']
 };
 const online=Object.hasOwn(onlinePages,selected)?onlinePages[selected]:null;
 if(!online&&!Object.hasOwn(guides,selected))throw Error('Calculator not found.');
 const choices=[...calculators,...Object.entries(onlinePages).map(([key,[title]])=>[key,title])];
 const pickerMarkup=embedded?'':'<label class="field calc-picker">Calculator<select aria-label="Calculator">'+choices.map(([key,name])=>'<option value="'+key+'"'+(key===selected?' selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label>';
 if(online)host.innerHTML='<div class="row">'+pickerMarkup+'</div><div data-calculator></div>';
 else{
  const [title,summary,steps,example]=guides[selected];
  host.innerHTML='<div class="heading calc-heading"><div><h1>'+esc(title)+'</h1><p>'+esc(summary)+'</p></div>'+pickerMarkup+'</div>'+
  '<div data-calculator></div><details class="pane calc-guide"><summary>How to use this calculator</summary><ol>'+steps.map(step=>'<li>'+esc(step)+'</li>').join('')+'</ol><p><strong>Example</strong> '+esc(example)+'</p></details>';
 }
 const picker=host.querySelector('.calc-picker select');
 if(picker)picker.onchange=()=>{location.hash='calculators/'+picker.value;};
 const body=host.querySelector('[data-calculator]');
 if(online)return mountOnlineTool(body,...online);
 if(selected==='graphing')return mountGraph(body,store,{key:'calculator-graphing',title:'Coordinate grid'});
 if(selected==='differential')differential(body);
 else if(selected==='grade')grade(body);
 else if(selected==='gpa')gpa(body);
 else keypad(body,selected);
}
