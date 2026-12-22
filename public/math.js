const functions = new Map(Object.entries({
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos,
  atan: Math.atan, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, exp: Math.exp,
  ln: Math.log, log10: Math.log10, sqrt: Math.sqrt, abs: Math.abs, floor: Math.floor,
  ceil: Math.ceil, round: Math.round, cbrt: Math.cbrt, pct: x => x/100,
  fact: x => Number.isInteger(x) && x>=0 && x<=170 ? Array.from({length:x},(_,i)=>i+1).reduce((a,b)=>a*b,1) : NaN
}));

function arrangements(n,k,ordered){
 if(!Number.isInteger(n)||!Number.isInteger(k)||n<0||k<0||k>n||k>10000)return NaN;
 if(!ordered)k=Math.min(k,n-k);
 let result=1;
 for(let i=1;i<=k;i++)result=result*((n-i+1)/(ordered?1:i));
 return result;
}

const average=(...values)=>values.reduce((sum,value)=>sum+value/values.length,0);
const deviation=(sample,values)=>{
 const mean=average(...values);
 return Math.hypot(...values.map(value=>value-mean))/Math.sqrt(values.length-(sample?1:0));
};
const multiFunctions=new Map([
 ['root',[2,2,(value,n)=>n===0?NaN:value<0&&Number.isInteger(n)&&Math.abs(n%2)===1?-((-value)**(1/n)):value**(1/n)]],
 ['npr',[2,2,(n,k)=>arrangements(n,k,true)]],
 ['ncr',[2,2,(n,k)=>arrangements(n,k,false)]],
 ['mean',[1,32,average]],
 ['stdev',[2,32,(...values)=>deviation(true,values)]],
 ['stdevp',[1,32,(...values)=>deviation(false,values)]]
]);

// The parser accepts only this closed arithmetic language. Names are resolved once at parse time.
export function compileExpression(source, variables, {degrees=false}={}) {
  if (typeof source !== 'string' || source.length > 256) throw Error('Use an expression of up to 256 characters.');
  const pattern = /\s+|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z][A-Za-z0-9]*|[+\-*/^(),]/gy;
  const tokens = [];
  let index = 0;
  while (index < source.length) {
    pattern.lastIndex = index;
    const match = pattern.exec(source);
    if (!match) throw Error('Unexpected character at position ' + (index + 1) + '.');
    if (match[0].trim()) tokens.push(match[0]);
    index = pattern.lastIndex;
  }
  let position = 0;
  const power = new Map([['+', 1], ['-', 1], ['*', 2], ['/', 2], ['^', 4]]);
  const operators = new Map([
    ['+', (a,b) => a+b], ['-', (a,b) => a-b], ['*', (a,b) => a*b],
    ['/', (a,b) => a/b], ['^', (a,b) => a**b]
  ]);
  function closing() {
    if (tokens[position++] !== ')') throw Error('A closing parenthesis is missing.');
  }
  function expression(minimum = 0) {
    const token = tokens[position++];
    let left;
    if (token === '-' || token === '+') {
      const value = expression(3);
      left = token === '-' ? x => -value(x) : value;
    } else if (token === '(') {
      left = expression();
      closing();
    } else if (variables && variables.includes(token)) {
      left = scope => scope[token];
    } else if (!variables && token === 'x') {
      left = x => x;
    } else if (multiFunctions.has(token)) {
      if (tokens[position++] !== '(') throw Error('Put the function arguments in parentheses.');
      const [min,max,fn]=multiFunctions.get(token),args=[expression()];
      while(tokens[position]===','&&args.length<max){position++;args.push(expression());}
      if(args.length<min||tokens[position]===',')throw Error(token+' expects '+(min===max?min:min+' to '+max)+' arguments.');
      closing();
      left=x=>fn(...args.map(arg=>arg(x)));
    } else if (functions.has(token)) {
      if (tokens[position++] !== '(') throw Error('Put the function argument in parentheses.');
      const fn = functions.get(token);
      const value = expression();
      closing();
      if(degrees&&['sin','cos','tan'].includes(token))left=x=>fn(value(x)*Math.PI/180);
      else if(degrees&&['asin','acos','atan'].includes(token))left=x=>fn(value(x))*180/Math.PI;
      else left=x=>fn(value(x));
    } else {
      const value = token === 'pi' ? Math.PI : token === 'e' ? Math.E : Number(token);
      if (!Number.isFinite(value)) throw Error('Expected a number, x, pi, e or a supported function.');
      left = () => value;
    }
    while (position < tokens.length && power.has(tokens[position]) && power.get(tokens[position]) >= minimum) {
      const operator = tokens[position++];
      const right = expression(power.get(operator) + (operator === '^' ? 0 : 1));
      const previous = left;
      const apply = operators.get(operator);
      left = x => apply(previous(x), right(x));
    }
    return left;
  }
  const calculate = expression();
  if (position !== tokens.length) throw Error('Unexpected term. Use * for multiplication.');
  return calculate;
}

function finite(value) {
  if (!Number.isFinite(value)) throw Error('Undefined or outside the real-number range.');
  return value;
}

export function derivative(fn, x) {
  finite(x);
  const h = Math.cbrt(Number.EPSILON) * Math.max(1, Math.abs(x));
  const center = finite(fn(x));
  const left = (center - finite(fn(x-h))) / h;
  const right = (finite(fn(x+h)) - center) / h;
  if (Math.abs(right-left) > 0.01 * Math.max(1,Math.abs(left),Math.abs(right))) {
    throw Error('One-sided slope estimates disagree at this point.');
  }
  return finite((left+right)/2);
}

// Simpson refinement assumes a smooth real function on the closed interval.
export function integrate(fn, a, b) {
  finite(a); finite(b);
  if (a === b) return 0;
  const midpoint = (a+b)/2;
  const area = (width,f0,f1,f2) => width*(f0+4*f1+f2)/6;
  const sample = x => finite(fn(x));
  const start = sample(a), middle = sample(midpoint), end = sample(b);
  const whole = area(b-a,start,middle,end);
  function refine(lo,hi,fl,fm,fr,prior,tolerance,depth) {
    const mid = (lo+hi)/2;
    const l = sample((lo+mid)/2), r = sample((mid+hi)/2);
    const left = area(mid-lo,fl,l,fm), right = area(hi-mid,fm,r,fr);
    const change = left+right-prior;
    if (Math.abs(change) <= 15*tolerance) return left+right+change/15;
    if (!depth) throw Error('Integral failed to converge. Check for a discontinuity.');
    return refine(lo,mid,fl,l,fm,left,tolerance/2,depth-1) + refine(mid,hi,fm,r,fr,right,tolerance/2,depth-1);
  }
  return finite(refine(a,b,start,middle,end,whole,1e-8*Math.max(1,Math.abs(whole)),14));
}

export function matrixResult(entries) {
  if (!Array.isArray(entries) || entries.length !== 4 || !entries.every(Number.isFinite)) throw Error('Enter four finite matrix values.');
  const [a,b,c,d] = entries;
  const determinant = finite(a*d-b*c);
  const magnitude = Math.max(Math.abs(a*d), Math.abs(b*c));
  const invertible = magnitude > 0 && Math.abs(determinant) > 8*Number.EPSILON*magnitude;
  return {determinant, inverse: invertible ? [d,-b,-c,a].map(n => finite(n/determinant)) : null};
}

const format = n => Number.isFinite(n) ? String(Number(n.toPrecision(8))) : 'undefined';
const svgNS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs, label) => {
  const el = document.createElementNS(svgNS,tag);
  for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
  if (label != null) el.textContent = label;
  return el;
};

function gridStep(span, count) {
  const raw = span/count;
  const scale = 10**Math.floor(Math.log10(raw));
  return ([1,2,5,10].find(n=>n*scale>=raw) || 10)*scale;
}

function plotGraph(graph, curves, bounds) {
  const [x0,x1,y0,y1] = bounds, width=720, height=280;
  const margin = {left:56,right:13,top:12,bottom:29};
  const w=width-margin.left-margin.right, h=height-margin.top-margin.bottom;
  const px = x => margin.left+(x-x0)*w/(x1-x0);
  const py = y => margin.top+(y1-y)*h/(y1-y0);
  graph.replaceChildren(svg('title',{},'Function graph. Sampled values are listed below.'));
  for (const horizontal of [false,true]) {
    const lo=horizontal?y0:x0, hi=horizontal?y1:x1, step=gridStep(hi-lo,horizontal?5:9);
    const first=Math.ceil(lo/step);
    for (let i=0; i<16; i++) {
      const value=(first+i)*step;
      if (value>hi+step*1e-9) break;
      const x=px(value), y=py(value);
      const line = horizontal ? {x1:margin.left,x2:width-margin.right,y1:y,y2:y} : {x1:x,x2:x,y1:margin.top,y2:height-margin.bottom};
      graph.append(svg('line',{...line,stroke:value===0?'#8b9e8e':'#dae2d7','stroke-width':value===0?1.4:1}));
      const textAttrs=horizontal?{x:margin.left-8,y:y+4,'text-anchor':'end'}:{x,y:height-8,'text-anchor':'middle'};
      graph.append(svg('text',{...textAttrs,fill:'#52645a','font-size':12},format(value)));
    }
  }
  const colors=['#295e4a','#a55332'];
  curves.forEach((fn,idx)=>{
    let path='', started=false, previousY=null;
    for (let i=0;i<=w*2;i++) {
      const x=x0+i*(x1-x0)/(2*w), y=fn(x);
      if (!Number.isFinite(y) || y < y0 || y > y1) {started=false;previousY=null;continue;}
      const jump = previousY !== null && Math.abs(y-previousY)>(y1-y0)*.55;
      path += (started && !jump ? 'L' : 'M')+px(x).toFixed(2)+' '+py(y).toFixed(2)+' ';
      started=true;previousY=y;
    }
    graph.append(svg('path',{d:path,stroke:colors[idx],fill:'none','stroke-width':2.3,'stroke-dasharray':idx?'6 3':'none'}));
  });
}

export function mountMath(container) {
  container.innerHTML = `
    <style>
      .math-sheet{max-width:1100px}.math-sheet form{margin:0}
      .math-sheet .math-panel{background:white;border:1px solid var(--line);border-radius:8px;padding:clamp(14px,2vw,24px);margin-bottom:16px}
      .math-sheet label{display:grid;gap:5px;font-size:.85rem;font-weight:580}
      .math-sheet input{border:1px solid #bac8ba;border-radius:5px;padding:8px 10px;width:100%;min-width:0;background:white;color:#21372b}
      .math-sheet input[name=f],.math-sheet input[name=g],.math-sheet td,.math-sheet output{font-family:ui-monospace,"SFMono-Regular",monospace}
      .math-sheet .math-pair,.math-sheet .math-results{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:14px}
      .math-sheet .math-bounds{display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:10px;margin:14px 0;align-items:end}
      .math-sheet h2{font-size:1.1rem;margin:0 0 14px}
      .math-sheet .math-panel>svg{width:100%;height:auto;background:#f8faf6;border:1px solid var(--line);border-radius:4px}
      .math-sheet .math-note{font-size:.85rem;color:#55675a;line-height:1.5}
      .math-sheet [role=alert]{color:#9a3a24}
      .math-sheet .math-results{background:#f4f7f1;padding:14px;border-radius:5px;margin:12px 0}
      .math-sheet .math-results small,.math-sheet output{display:block;line-height:1.5}
      .math-sheet .math-matrix{display:grid;grid-template-columns:1fr 1fr;gap:7px;max-width:275px;margin-bottom:12px}
      .math-sheet td,.math-sheet th{padding:6px 14px;text-align:left;border-bottom:1px solid var(--line)}
      .math-sheet details{margin-top:10px}.math-sheet summary{cursor:pointer;font-weight:550}
    </style>
    <section class="math-sheet">
    <header class="heading"><div><h1>Mathematics worksheet</h1><p>Plot functions, inspect a point and calculate an area.</p></div></header>
    <section class="math-panel">
      <form data-functions>
        <div class="math-pair">
          <label>Function f(x) · solid line<input name="f" value="sin(x)" required maxlength="256" spellcheck="false"></label>
          <label>Compare g(x) · dashed line<input name="g" value="" placeholder="Optional function" maxlength="256" spellcheck="false"></label>
        </div>
        <div class="math-bounds">
          <label>From x<input type="number" step="any" name="x0" value="-6" required></label>
          <label>To x<input type="number" step="any" name="x1" value="6" required></label>
          <label>From y<input type="number" step="any" name="y0" value="-2" required></label>
          <label>To y<input type="number" step="any" name="y1" value="2" required></label>
          <label>Evaluate at x<input type="number" step="any" name="point" value="0" required></label>
          <button class="primary">Calculate</button>
        </div>
      </form>
      <p role="alert" data-error hidden></p>
      <svg viewBox="0 0 720 280" role="img" aria-label="Function graph"></svg>
      <div class="math-results" aria-live="polite">
        <div><small>Value of f(x)</small><output data-value></output></div>
        <div><small>Estimated slope f′(x)</small><output data-slope></output></div>
        <div><small>Signed integral of f over x range</small><output data-area></output></div>
      </div>
      <details><summary>Sampled coordinates</summary><table><thead></thead><tbody></tbody></table></details>
      <details><summary>Expression guide</summary><p class="math-note">Use x, pi, e, parentheses, +, − (type -), *, / and ^. Enter multiplication explicitly, for example 2*x. Angles use radians. Functions include ${Array.from(functions.keys()).join(', ')}.</p>
      <p class="math-note">The slope uses local differences. The integral uses adaptive Simpson quadrature for smooth real functions. Sharp features, rapid oscillations and discontinuities can be missed by numerical sampling.</p></details>
    </section>
    <section class="math-panel"><h2>Matrix calculator</h2>
      <form data-matrix><div class="math-matrix" aria-label="2 by 2 matrix">
        ${[2,1,1,3].map((value,i)=>'<input aria-label="Row '+(1+Math.floor(i/2))+', column '+(1+i%2)+'" type="number" step="any" required value="'+value+'">').join('')}
      </div><button>Calculate determinant and inverse</button></form>
      <div class="math-results" aria-live="polite"><div><small>Determinant</small><output data-det></output></div><div><small>Inverse, by row</small><output data-inverse></output></div></div>
    </section></section>`;

  const get = selector => container.querySelector(selector);
  const form=get('[data-functions]'), graph=get('svg'), error=get('[data-error]');
  const show = (selector,operation) => {
    try { get(selector).textContent=format(finite(operation())); }
    catch (err) { get(selector).textContent=err.message; }
  };
  function calculate(event) {
    event?.preventDefault();
    try {
      const fields=form.elements;
      const curve=compileExpression(fields.f.value);
      const curves=[curve];
      if (fields.g.value.trim()) curves.push(compileExpression(fields.g.value));
      const bounds=['x0','x1','y0','y1'].map(key=>finite(fields[key].valueAsNumber));
      const [x0,x1,y0,y1]=bounds;
      if (!(x1>x0 && y1>y0)) throw Error('Each upper bound must exceed its lower bound.');
      if ([x1-x0,y1-y0].some(n=>n<1e-10 || n>1e12) || bounds.some(n=>Math.abs(n)>1e12)) throw Error('Use bounds within ±10¹² and spans between 10⁻¹⁰ and 10¹².');
      const point=finite(fields.point.valueAsNumber);
      plotGraph(graph,curves,bounds);
      graph.hidden=false;
      show('[data-value]',()=>curve(point));
      show('[data-slope]',()=>derivative(curve,point));
      show('[data-area]',()=>integrate(curve,x0,x1));
      const header=get('thead'), body=get('tbody');
      header.replaceChildren(); body.replaceChildren();
      const headings=header.insertRow();
      for (const title of ['x','f(x)','g(x)'].slice(0,curves.length+1)) {
        const cell=document.createElement('th');cell.scope='col';cell.textContent=title;headings.append(cell);
      }
      for (let i=0;i<=8;i++) {
        const x=x0+(x1-x0)*i/8;
        const row=body.insertRow();
        for (const number of [x,...curves.map(fn=>fn(x))]) row.insertCell().textContent=format(number);
      }
      error.hidden=true;
    } catch (err) {
      error.textContent=err.message;error.hidden=false;
      graph.replaceChildren(); get('thead').replaceChildren();get('tbody').replaceChildren();
      for(const field of ['value','slope','area']) get('[data-'+field+']').textContent='—';
    }
  }
  form.addEventListener('submit',calculate); calculate();

  const matrixForm=get('[data-matrix]');
  function calculateMatrix(event) {
    event?.preventDefault();
    try {
      const {determinant,inverse}=matrixResult([...matrixForm.querySelectorAll('input')].map(input=>input.valueAsNumber));
      get('[data-det]').textContent=format(determinant);
      get('[data-inverse]').textContent=inverse ? '[ '+inverse.slice(0,2).map(format).join(', ')+' ]  [ '+inverse.slice(2).map(format).join(', ')+' ]' : 'Singular to numerical precision.';
    } catch (err) {
      get('[data-det]').textContent=err.message;get('[data-inverse]').textContent='—';
    }
  }
  matrixForm.addEventListener('submit',calculateMatrix);calculateMatrix();
}
