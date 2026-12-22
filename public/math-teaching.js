import {compileExpression,derivative,integrate,matrixResult} from './math.js'
import {esc,icon} from './ui.js'

const fmt=n=>Number.isFinite(n)?Number(n.toPrecision(9)).toString():'Undefined'
const roots=(b,c)=>{const d=b*b-4*c;return d<0?[fmt(-b/2)+' ± '+fmt(Math.sqrt(-d)/2)+'i']:[fmt((-b+Math.sqrt(d))/2),fmt((-b-Math.sqrt(d))/2)]}
const square=([a,b,c,d])=>{
 const {determinant,inverse}=matrixResult([a,b,c,d])
 const eigen=roots(-(a+d),determinant)
 return ['Determinant '+fmt(determinant)+' · Eigenvalues '+eigen.join(', '),
  'det(A) = ad − bc = '+fmt(determinant)+'. Solve λ² − (a + d)λ + det(A) = 0. '+(inverse?'A⁻¹ = '+inverse.map(fmt).join(', ')+' (row order).':'The matrix is singular.')]
}
const coordinates=([[a,b],[c,d]])=>[Math.hypot(c-a,d-b),[(a+c)/2,(b+d)/2]]
const tasks=[
 [8,'Percent change','New value = original × (1 + rate/100)',[['Original amount',120],['Rate (%)',15]],([a,r])=>[a*(1+r/100),a+' × (1 + '+r+'/100)']],
 [8,'Simple and compound interest','A = P(1 + r/100)ⁿ', [['Principal',1000,0],['Annual rate (%)',5,-100],['Years',3,0]],([p,r,n])=>['Simple interest '+fmt(p*r*n/100)+' · Compound amount '+fmt(p*(1+r/100)**n),'Simple interest = Prn/100. Multiply by (1 + r/100) once each year for compound interest.']],
 [8,'Linear equations','ax + b = c',[['a',3],['b',4],['c',19]],([a,b,c])=>[a?(c-b)/a:b===c?'All real numbers':'No solution','Subtract b from both sides. If a is nonzero, divide both sides by a.']],
 [8,'Mensuration','Rectangle area = length × width; perimeter = 2(length + width)',[['Length',8,0],['Width',5,0]],([l,w])=>[fmt(l*w)+' square units · '+fmt(2*(l+w))+' units','Multiply the sides for area. Add both side lengths, then double for perimeter.']],
 [8,'Exponents and powers','aᵐ × aⁿ = aᵐ⁺ⁿ',[['Base',2],['First exponent',3],['Second exponent',4]],([a,m,n])=>[a**(m+n),'Add the two exponents: '+fmt(m+n)+'.']],
 [8,'Direct proportion','y₂ = y₁(x₂/x₁)',[['First input',4],['First output',12],['New input',7]],([x,y,next])=>{if(!x)throw Error('First input must be nonzero.');return [next*y/x,'Unit rate = '+fmt(y/x)+'. Multiply it by the new input.']}],
 [9,'Heron’s formula','Area = √[s(s − a)(s − b)(s − c)]',[['Side a',5,0],['Side b',5,0],['Side c',6,0]],([a,b,c])=>{const s=(a+b+c)/2;if(Math.max(a,b,c)>=s)throw Error('These lengths do not make a triangle.');return [Math.sqrt(s*(s-a)*(s-b)*(s-c)),'The semiperimeter s is '+fmt(s)+'. Substitute the three sides.']}],
 [9,'Coordinate geometry','Distance = √[(x₂ − x₁)² + (y₂ − y₁)²]',[['x₁',1],['y₁',2],['x₂',4],['y₂',6]],([x,y,a,b])=>{const [d,m]=coordinates([[x,y],[a,b]]);return ['Distance '+fmt(d)+' · Midpoint ('+m.map(fmt).join(', ')+')','Square both coordinate differences, add and take the square root. Average each coordinate for the midpoint.']}],
 [9,'Polynomial remainder','Remainder when P(x) is divided by x − a is P(a)',[['Polynomial','x^3-2*x+5'],['a',2]],([f,a])=>[compileExpression(f)(a),'Evaluate P('+a+'). Multiplication is entered with *.']],
 [9,'Statistics','Mean = sum of observations ÷ number of observations',[['Observations','3, 7, 8, 10, 12']],([s])=>{const a=s.split(',').map(x=>x.trim()?Number(x):NaN).sort((x,y)=>x-y);if(!a.every(Number.isFinite))throw Error('Enter comma-separated numbers.');return ['Mean '+fmt(a.reduce((x,y)=>x+y,0)/a.length)+' · Median '+fmt((a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2),'Sort the values for the median. Add all values and divide by '+a.length+' for the mean.']}],
 [9,'Surface areas and volumes','Cylinder volume = πr²h',[['Radius',3,0],['Height',5,0]],([r,h])=>[fmt(Math.PI*r*r*h)+' cubic units · Total surface '+fmt(2*Math.PI*r*(r+h))+' square units','Multiply circular base area by height. Total surface includes the side and both circular ends.']],
 [10,'Quadratic equations','Roots of ax² + bx + c = 0',[['a',1],['b',-5],['c',6]],([a,b,c])=>{if(!a)throw Error('Use a nonzero coefficient of x².');return [roots(b/a,c/a).join(', '),'Divide by a, then apply the quadratic formula. Discriminant = '+fmt(b*b-4*a*c)+'.']}],
 [10,'Pair of linear equations','Solve ax + by = e and cx + dy = f',[['a',2],['b',1],['e',5],['c',1],['d',-1],['f',1]],([a,b,e,c,d,f])=>{const det=a*d-b*c;return [det?'x = '+fmt((e*d-b*f)/det)+' · y = '+fmt((a*f-e*c)/det):'No unique solution','Coefficient determinant = '+fmt(det)+'. Use elimination or Cramer’s rule for a nonzero determinant.']}],
 [10,'Arithmetic progression','aₙ = a + (n − 1)d; Sₙ = n(a + aₙ)/2',[['First term',3],['Common difference',4],['Term number',8,1,1]],([a,d,n])=>{const last=a+(n-1)*d;return ['Term '+fmt(last)+' · Sum '+fmt(n*(a+last)/2),'Add the common difference n − 1 times. Average the first and last terms and multiply by n.']}],
 [10,'Trigonometric ratios','sin θ = opposite/hypotenuse; cos θ = adjacent/hypotenuse',[['Angle (degrees)',30,0]],([degrees])=>{const t=degrees*Math.PI/180;return ['sin '+fmt(Math.sin(t))+' · cos '+fmt(Math.cos(t))+' · tan '+(Math.abs(Math.cos(t))<1e-12?'Undefined':fmt(Math.tan(t))),'Multiply degrees by π/180 before evaluating.']}],
 [10,'Probability','P(event) = favourable outcomes ÷ equally likely outcomes',[['Favourable',2,0,1],['Total',6,1,1]],([a,b])=>{if(a>b)throw Error('Favourable outcomes cannot exceed the total.');return [fmt(a/b)+' ('+fmt(100*a/b)+'%)','Use this ratio when every outcome is equally likely.']}],
 [11,'Permutations and combinations','ⁿPᵣ = n!/(n − r)!; ⁿCᵣ = ⁿPᵣ/r!',[['n',8,0,1],['r',3,0,1]],([n,r])=>{if(n>100||r>n)throw Error('Use 0 ≤ r ≤ n ≤ 100.');let p=1,c=1;for(let i=1;i<=r;i++){p*=n-i+1;c*=((n-i+1)/i)}return ['Permutations '+fmt(p)+' · Combinations '+fmt(c),'Permutations count ordered choices. Divide by r! when order does not matter.']}],
 [11,'Binomial coefficient','Coefficient of xʳ in (1 + x)ⁿ is ⁿCᵣ',[['n',6,0,1],['r',2,0,1]],([n,r])=>{if(n>100||r>n)throw Error('Use 0 ≤ r ≤ n ≤ 100.');let c=1;for(let i=1;i<=r;i++)c*=((n-i+1)/i);return [c,'Use n! ÷ [r!(n − r)!].']}],
 [11,'Geometric progression','aₙ = arⁿ⁻¹',[['First term',2],['Ratio',3],['Term number',5,1,1]],([a,r,n])=>[a*r**(n-1),'Multiply the first term by the ratio n − 1 times.']],
 [11,'Straight lines','Slope = (y₂ − y₁)/(x₂ − x₁)',[['x₁',0],['y₁',1],['x₂',4],['y₂',9]],([a,b,c,d])=>a===c?['Vertical line x = '+a,'Equal x-coordinates give a vertical line.']:['Slope '+fmt((d-b)/(c-a)),'Use point-slope form y − '+b+' = m(x − '+a+').']],
 [11,'Derivatives at a point','f′(a) is the instantaneous rate of change at a',[['Function','x^3'],['At x',2]],([f,a])=>[derivative(compileExpression(f),a),'Numerical estimate using nearby points. Use * to enter multiplication.']],
 [12,'Matrices, determinants & eigenvalues','For a 2 × 2 matrix, det(A) = ad − bc',[['a',2],['b',1],['c',1],['d',3]],square],
 [12,'Definite integration','∫ₐᵇ f(x) dx is the signed area over the interval',[['Function','x^2'],['Lower bound',0],['Upper bound',3]],([f,a,b])=>{if(Math.abs(b-a)>1e6)throw Error('Choose a shorter interval.');return [integrate(compileExpression(f),a,b),'Numerical Simpson estimate for smooth functions. Check discontinuities separately.']}],
 [12,'Vector products','a·b = aₓbₓ + aᵧbᵧ + a_zb_z',[['aₓ',1],['aᵧ',2],['a_z',3],['bₓ',4],['bᵧ',5],['b_z',6]],([a,b,c,d,e,f])=>['Dot '+fmt(a*d+b*e+c*f)+' · Cross ('+[b*f-c*e,c*d-a*f,a*e-b*d].map(fmt).join(', ')+')','The dot product is a scalar. The cross product is perpendicular to both vectors.']],
 [12,'3D distance','Distance = √[(Δx)² + (Δy)² + (Δz)²]', [['x₁',0],['y₁',0],['z₁',0],['x₂',2],['y₂',3],['z₂',6]],([a,b,c,d,e,f])=>[Math.hypot(d-a,e-b,f-c),'Square the coordinate differences, add, and take the square root.']],
 [12,'Conditional probability','P(A | B) = P(A ∩ B)/P(B)',[['P(A ∩ B)',.25,0],['P(B)',.5,0]],([a,b])=>{if(b<=0||b>1||a>b)throw Error('Use 0 ≤ P(A ∩ B) ≤ P(B) ≤ 1 with P(B) greater than zero.');return [a/b,'Divide the joint probability by the probability of the given event.']}]
]

function lessonVisual(title,values){
 const [a,b,c]=values
 const svg=(content,label)=>'<svg viewBox="0 0 260 150" role="img" aria-label="'+esc(label)+'">'+content+'</svg>'
 const bar=(y,fraction)=>'<rect x="20" y="'+y+'" width="220" height="18" rx="4" fill="#e4ebe4"/><rect x="20" y="'+y+'" width="'+220*Math.max(0,Math.min(1,fraction))+'" height="18" rx="4" fill="#3b6c55"/>'
 if(title==='Percent change'&&a>=0&&a*(1+b/100)>=0){
  const updated=a*(1+b/100),scale=Math.max(a,updated,1)
  return svg('<text x="20" y="25">Original · '+fmt(a)+'</text>'+bar(33,a/scale)+'<text x="20" y="82">Updated · '+fmt(updated)+'</text>'+bar(90,updated/scale),'Comparison of the original and updated amounts')
 }
 if(title==='Mensuration'&&Math.max(a,b)>0){
  const scale=Math.min(185/Math.max(a,1e-12),94/Math.max(b,1e-12))
  return svg('<rect x="38" y="18" width="'+a*scale+'" height="'+b*scale+'" fill="#c9ded0" stroke="#3b6c55" stroke-width="2"/><text x="38" y="134">Length '+fmt(a)+' · Width '+fmt(b)+'</text>','Rectangle drawn to scale')
 }
 if(title==='Heron’s formula'&&c>0){
  const scale=165/Math.max(a,b,c),base=c*scale
  const x=(b*b+c*c-a*a)/(2*c)*scale
  const y=Math.sqrt(Math.max(0,(b*scale)**2-x*x))
  const points=[[0,0],[base,0],[x,y]]
  const minX=Math.min(0,x),maxX=Math.max(base,x),ratio=Math.min(202/(maxX-minX),105/Math.max(y,1))
  return svg('<polygon points="'+points.map(([px,py])=>(24+(px-minX)*ratio)+','+(126-py*ratio)).join(' ')+'" fill="#c9ded0" stroke="#3b6c55" stroke-width="2"/>','Triangle with the three entered side lengths')
 }
 if(title==='Probability'||title==='Conditional probability'){
  const ratio=a/b
  return svg('<text x="20" y="42">'+fmt(ratio*100)+'% of outcomes</text>'+bar(56,ratio),'Proportion of outcomes matching the event')
 }
 if(title==='Trigonometric ratios'&&a>=0&&a<=90){
  const angle=a*Math.PI/180,x=29+105*Math.cos(angle),y=125-105*Math.sin(angle)
  return svg('<polygon points="29,125 '+x+',125 '+x+','+y+'" fill="#c9ded0" stroke="#3b6c55" stroke-width="2"/><text x="148" y="123">'+fmt(a)+'°</text>','Right triangle at '+fmt(a)+' degrees')
 }
 return ''
}

export function mountMathTeaching(host){
 host.className='math-workspace'
 host.innerHTML='<header class="heading"><div><h1>Mathematics teaching tools</h1><p>Explore formulas with adjustable examples and copy worked answers.</p></div><div class="row"><a class="btn" href="#graphing">2D graphing</a><a class="btn" href="#graph3d">3D graphing</a></div></header><div class="math-teaching"><nav class="pane"><label class="field">Class <select data-grade>'+[8,9,10,11,12].map(grade=>'<option value="'+grade+'">Class '+grade+'</option>').join('')+'</select></label><div data-topics class="math-topic-list"></div></nav><section class="pane" data-lesson></section></div>'
 const grade=host.querySelector('[data-grade]'),topics=host.querySelector('[data-topics]'),lesson=host.querySelector('[data-lesson]')
 function show(task,selected){
  const [,title,formula,fields,solve]=task
  for(const button of topics.children)button.setAttribute('aria-pressed',String(button===selected))
  lesson.innerHTML='<h2>'+esc(title)+'</h2><div class="math-formula">'+esc(formula)+'</div><form><div class="math-fields">'+fields.map(([label,value,min,step],i)=>'<label class="field">'+esc(label)+'<input name="f'+i+'" type="'+(typeof value==='number'?'number':'text')+'" value="'+esc(value)+'" '+(typeof value==='number'?'step="'+(step||'any')+'" ':'maxlength="256" ')+(min===undefined?'':'min="'+min+'" ')+'required></label>').join('')+'</div><div class="row"><button class="primary">Calculate</button><button type="reset">Reset example</button></div></form><section class="math-answer" aria-live="polite"><h3>Answer</h3><output></output><p></p></section><div class="math-visual" hidden></div><button type="button" data-copy>'+icon('check',16)+' Copy worked answer</button><small data-copy-status role="status"></small>'
  const form=lesson.querySelector('form'),output=lesson.querySelector('output'),steps=lesson.querySelector('.math-answer p'),copy=lesson.querySelector('[data-copy]'),status=lesson.querySelector('[data-copy-status]')
  function evaluate(){
   const visual=lesson.querySelector('.math-visual')
   visual.hidden=true
   if(!form.checkValidity()){output.value='';steps.textContent='';copy.disabled=true;return}
   try{
    const values=fields.map(([,value],i)=>typeof value==='number'?form.elements['f'+i].valueAsNumber:form.elements['f'+i].value)
    const [result,detail]=solve(values)
    output.value=typeof result==='number'?fmt(result):result;steps.textContent=detail;copy.disabled=false
    const diagram=lessonVisual(title,values)
    if(diagram){visual.innerHTML=diagram;visual.hidden=false}
   }catch(error){output.value=error.message;steps.textContent='';copy.disabled=true}
   status.textContent=''
  }
  form.onsubmit=e=>{e.preventDefault();evaluate()}
  form.oninput=evaluate;form.onreset=()=>queueMicrotask(evaluate)
  copy.onclick=async()=>{try{await navigator.clipboard.writeText([title,formula,output.value,steps.textContent].join('\n'));status.textContent='Copied.'}catch{status.textContent='Clipboard unavailable. Select and copy the worked answer.'}}
  evaluate()
 }
 function list(){
  const matching=tasks.filter(task=>task[0]===Number(grade.value))
  topics.replaceChildren(...matching.map(task=>{const button=document.createElement('button');button.type='button';button.textContent=task[1];button.onclick=()=>show(task,button);return button}))
  topics.firstElementChild.click()
 }
 grade.value='8';grade.onchange=list;list()
}
