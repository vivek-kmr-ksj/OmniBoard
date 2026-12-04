import {esc,icon} from './ui.js';

export const calculators=[
 ['ti-84','TI graphing keypad','Shared keypad on the TI-83, TI-84 Plus CE, TI-85 and TI-89 pages.'],
 ['ti-30xs','TI-30XS','Scientific keypad with a multiline display.'],
 ['scientific','Scientific calculator','The keypad shown on the Casio-style and Desmos Scientific pages.'],
 ['graphing','Graphing calculator','Plot expressions on the interactive coordinate grid.'],
 ['differential','Differential equations','Explore equations and initial conditions.'],
 ['gpa','GPA calculator','Calculate your GPA, combine semesters and plan grades.'],
 ['grade','Grade calculator','Convert points and missed questions into grades.']
];
export function mountCalculators(host,id){
 const selected=calculators.find(row=>row[0]===id);
 host.className='calculator-room';
 if(id&&!selected)throw Error('Calculator not found.');
 if(selected){
  host.innerHTML='<a class="textlink" href="#calculators">‹ All calculators</a><div class="heading"><h1>'+esc(selected[1])+'</h1></div><iframe class="calculator-player" sandbox="allow-scripts" title="'+esc(selected[1])+'" src="/simulations/calc-'+id+'.html"></iframe><p class="meta">Calculator from TI84Calcul.com</p>';
  return;
 }
 host.innerHTML='<div class="heading"><h1>Calculators</h1></div><div class="calc-grid">'+calculators.map(([key,title,description])=>'<a class="quick" href="#calculators/'+key+'"><span class="quickicon">'+icon('grid',20)+'</span><span><strong>'+esc(title)+'</strong><small>'+esc(description)+'</small></span>'+icon('chevron',16)+'</a>').join('')+'</div><a class="textlink" href="#math">Open graph and matrix worksheet '+icon('arrow',16)+'</a>';
}
