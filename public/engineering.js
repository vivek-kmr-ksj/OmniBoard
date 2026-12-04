// Teaching apparatus are scaled for comparison within each experiment.
const baseURL = 'https://openstax.org/books/';
const field = (key,label,unit,min,max,step,initial) => ({key,label,unit,min,max,step,initial});
const reading = (key,label,unit,decimals=2) => ({key,label,unit,decimals});
const green='#3e7466', brass='#bd965e', metal='#94a8a8', blue='#769da8', dark='#344b4c';
const radians = degrees => degrees*Math.PI/180;

function searchTrace(size,target) {
  const trace=[];
  let lo=0,hi=size-1;
  while(lo<=hi){
    const mid=Math.floor((lo+hi)/2);
    trace.push(mid);
    if(2*mid===target)return {trace,index:mid};
    if(2*mid<target)lo=mid+1;else hi=mid-1;
  }
  return {trace,index:-1};
}
export const engineeringExperiments=[
  {
    id:'rc-charge',title:'Capacitor charging transient',subject:'Electronics engineering',topic:'First-order networks',level:'Undergraduate',
    description:'Sample a capacitor’s step response and locate one time constant on its voltage curve.',
    apparatus:'DC source, series resistor, capacitor and high-impedance voltage monitor',
    parameters:[field('resistance','Series resistance','kΩ',1,10,.5,2),field('capacitance','Capacitance','µF',10,100,5,50),field('time','Time after switching','ms',0,2000,10,100)],
    outputs:[reading('tau','Time constant','ms'),reading('voltage','Capacitor voltage','V',4),reading('current','Charging current','mA',4)],
    formula:'τ = RC; Vc = 5(1 − exp(−t/τ)); I = (5 − Vc)/R',
    assumption:'An initially discharged ideal capacitor is connected to a 5 V step through a linear resistor. The monitor draws zero current.',
    steps:['Set the sampling time to zero and record the initial readings.','Set the sampling time to one time constant and record the capacitor voltage.','Double the resistance and compare readings at the original sampling time.'],
    reference:baseURL+'university-physics-volume-2/pages/10-5-rc-circuits',
    solve({resistance,capacitance,time}){const tau=resistance*capacitance;return {tau,voltage:-5*Math.expm1(-time/tau),current:5*Math.exp(-time/tau)/resistance};}
  },{
    id:'hydraulic',title:'Hydraulic press displacement',subject:'Mechanical engineering',topic:'Fluid power',level:'Undergraduate',
    description:'Choose piston areas and measure the trade between displacement and force.',
    apparatus:'Connected hydraulic cylinders with cutaway pistons and a common fluid line',
    parameters:[field('area','Input area','cm²',1,4,.25,2),field('areaOut','Output area','cm²',4,16,1,8),field('force','Input force','N',5,60,1,20),field('stroke','Input travel','mm',0,40,1,20)],
    outputs:[reading('pressure','Pressure increment','kPa'),reading('forceOut','Output force','N'),reading('rise','Output travel','mm')],
    formula:'Δp = F₁/A₁; F₂ = Δp A₂; A₁s₁ = A₂s₂',
    assumption:'Incompressible liquid and frictionless pistons transmit a quasi-static pressure increment. Elevation head, seal friction and elastic deformation are neglected.',
    steps:['Choose the two piston areas.','Increase input travel and record the output travel.','Compare input and output force times distance.'],
    reference:baseURL+'university-physics-volume-1/pages/14-3-pascals-principle-and-hydraulics',
    solve({area,areaOut,force,stroke}){return {pressure:10*force/area,forceOut:force*areaOut/area,rise:stroke*area/areaOut};}
  },{
    id:'pipe-flow',title:'Viscous pipe flow',subject:'Civil engineering',topic:'Fluid mechanics',level:'Undergraduate',
    description:'Measure the effect of bore size on flow under a fixed pressure drop.',
    apparatus:'Straight circular test pipe with two pressure taps and an axial-velocity profile',
    parameters:[field('radius','Bore radius','mm',1,3,.1,2),field('length','Pressure-tap separation','m',.2,1,.05,.5),field('drop','Pressure drop','Pa',10,100,5,50)],
    outputs:[reading('flow','Volume flow','mL/s',5),reading('speed','Mean speed','mm/s',3),reading('re','Reynolds number','',3)],
    formula:'Q = πr⁴Δp/(8μL); ū = Q/(πr²); Re = ρū(2r)/μ',
    assumption:'Steady fully developed laminar flow in a horizontal rigid pipe. The modeled liquid has fixed density 1000 kg/m³ and dynamic viscosity 0.010 Pa·s. Pressure taps are downstream of the inlet.',
    steps:['Hold length and pressure drop constant.','Record the flow at two radii in a 2:1 ratio.','Check the flow ratio and inspect the calculated Reynolds number.'],
    reference:baseURL+'college-physics-2e/pages/12-4-viscosity-and-laminar-flow-poiseuilles-law',
    solve({radius,length,drop}){const r=radius/1000,velocity=r*r*drop/(8*.010*length);return {flow:1e6*Math.PI*r*r*velocity,speed:1000*velocity,re:1000*velocity*2*r/.010};}
  },{
    id:'projection',title:'Orthographic line projection',subject:'Engineering drawing',topic:'Descriptive geometry',level:'Undergraduate foundation',
    description:'Relate true length and orientation to a line’s plan and front elevation.',
    apparatus:'Hinged reference planes, a spatial line and orthogonal construction lines',
    parameters:[field('length','True length','mm',25,100,1,70),field('elevation','Elevation above horizontal','°',0,90,1,30),field('azimuth','Plan angle from x-axis','°',0,90,1,45)],
    outputs:[reading('plan','Plan length','mm'),reading('front','Front-view length','mm'),reading('height','Vertical rise','mm')],
    formula:'x = L cos θ cos φ; y = L sin θ; z = L cos θ sin φ; plan = √(x²+z²); front = √(x²+y²)',
    assumption:'Plan projects onto the xz plane, front view onto xy. Azimuth is measured within the plan from the shared x-axis. All projections are orthogonal.',
    steps:['Set elevation to zero and compare plan length with true length.','Increase elevation at fixed azimuth.','Rotate the azimuth to ninety degrees and compare front length and rise.'],
    reference:'https://archive.nptel.ac.in/content/syllabus_pdf/112103019.pdf',
    solve({length,elevation,azimuth}){const plan=length*Math.cos(radians(elevation)),height=length*Math.sin(radians(elevation));return {plan,front:Math.hypot(plan*Math.cos(radians(azimuth)),height),height};}
  },{
    id:'binary-search',title:'Binary search trace',subject:'Computer science',topic:'Algorithms',level:'Undergraduate foundation',
    description:'Search an ordered array and trace the exact elements inspected.',
    apparatus:'Indexed array with numbered probe markers and a comparison counter',
    parameters:[field('size','Array length','items',1,20,1,15),field('target','Search key','',0,39,1,18)],
    outputs:[reading('probes','Elements inspected','',0),reading('index','Matching index (−1 if absent)','',0)],
    formula:'mid = floor((lo + hi)/2); compare A[mid] with the key',
    assumption:'A[i] = 2i with zero-based indices. The counter records one three-way key comparison for each element inspected.',
    steps:['Choose a key equal to the middle element.','Search for keys at either end.','Search for an odd key and compare the trace and result.'],
    reference:'https://xlinux.nist.gov/dads/HTML/binarySearch.html',
    solve({size,target}){const {trace,index}=searchTrace(size,target);return {probes:trace.length,index};}
  },{
    id:'quadrature',title:'Midpoint integration bench',subject:'Mathematics',topic:'Numerical analysis',level:'Senior secondary / undergraduate',
    description:'Estimate the area under a parabola with midpoint strips and measure convergence.',
    apparatus:'Parabolic profile with adjustable midpoint strips and an area scale',
    parameters:[field('limit','Upper limit','',.5,3,.25,1),field('n','Number of strips','',1,32,1,4)],
    outputs:[reading('estimate','Midpoint sum','',6),reading('exact','Analytical area','',6),reading('error','Absolute error','',6)],
    formula:'h = b/n; M = h Σ[(i + ½)h]², i = 0…n−1; integral = b³/3',
    assumption:'Integrates x² on [0,b] using equal-width strips. Axes are independently normalized to fit the plotting stage.',
    steps:['Use upper limit 1 and four strips.','Double the strip count.','Compare error before and after doubling.'],
    reference:baseURL+'calculus-volume-2/pages/3-6-numerical-integration',
    solve({limit,n}){const h=limit/n;let estimate=0;for(let i=0;i<n;i++)estimate+=h*((i+.5)*h)**2;const exact=limit**3/3;return {estimate,exact,error:Math.abs(estimate-exact)};}
  },
  {
    id:'aliasing',title:'Sampled signal aliasing',subject:'Electronics engineering',topic:'Digital signal processing',level:'Undergraduate',
    description:'Sample a sinusoid and compare it with the baseband tone that produces the same sequence.',
    apparatus:'Time-domain sampling display with an input trace and ADC sample markers',
    parameters:[field('tone','Input frequency','Hz',1,50,1,18),field('rate','Sampling frequency','Hz',8,40,1,20),field('phase','Input phase','°',0,180,5,30)],
    outputs:[reading('alias','Baseband frequency','Hz'),reading('nyquist','Nyquist frequency','Hz'),reading('sample','Second sample','V',4)],
    formula:'x[n] = sin(2πfn/fs + φ); fbase = |f − fs round(f/fs)|',
    assumption:'Ideal instantaneous sampling of a 1 V peak sine. No anti-alias filter or quantisation. The first sample has index zero. At DC and Nyquist the observed amplitude depends on phase.',
    steps:['Set the tone below half the sample rate.','Set the tone above half the sample rate and inspect the markers.','Compare the frequencies f and fs + f with the same phase.'],
    reference:'https://www.analog.com/media/en/technical-documentation/dsp-book/dsp_book_Ch3.pdf',
    solve({tone,rate,phase}){return {alias:Math.abs(tone-rate*Math.round(tone/rate)),nyquist:rate/2,sample:Math.sin(2*Math.PI*tone/rate+radians(phase))};}
  },{
    id:'adiabatic',title:'Adiabatic piston compression',subject:'Mechanical engineering',topic:'Thermodynamics',level:'Undergraduate',
    description:'Compress a closed ideal gas and measure the work input from its changing pressure and volume.',
    apparatus:'Insulated cutaway cylinder, piston and gas-state monitor',
    parameters:[field('ratio','Initial / final volume','',1,4,.1,2),field('temp','Initial temperature','K',280,340,5,300),field('initialP','Initial pressure','kPa',80,120,5,100)],
    outputs:[reading('pressure','Final pressure','kPa'),reading('temperature','Final temperature','K'),reading('work','Work done on gas','J')],
    formula:'P₂ = P₁rᵞ; T₂ = T₁r^(γ−1); W_on = (P₂V₂ − P₁V₁)/(γ−1)',
    assumption:'Reversible, adiabatic compression of an ideal diatomic gas with constant γ = 1.4. The cylinder starts at one litre. kPa·L is equivalent to J.',
    steps:['Record the initial state at a volume ratio of one.','Compress to half the initial volume.','Compare work input at different initial pressures while holding the ratio constant.'],
    reference:baseURL+'university-physics-volume-2/pages/3-6-adiabatic-processes-for-an-ideal-gas',
    solve({ratio,temp,initialP}){const pressure=initialP*ratio**1.4;return {pressure,temperature:temp*ratio**.4,work:(pressure/ratio-initialP)/.4};}
  },{
    id:'tensile',title:'Elastic bar extension',subject:'Civil engineering',topic:'Mechanics of materials',level:'Undergraduate',
    description:'Apply a tensile load to a circular bar and read engineering stress, strain and extension.',
    apparatus:'Axial load frame, circular specimen and displacement gauge',
    parameters:[field('force','Axial load','kN',0,2,.05,1),field('diameter','Initial diameter','mm',6,14,.5,10),field('length','Gauge length','mm',100,300,10,200)],
    outputs:[reading('stress','Engineering stress','MPa',3),reading('strain','Axial strain','µε',2),reading('extension','Gauge extension','mm',5)],
    formula:'A₀ = πd²/4; σ = F/A₀; ε = σ/E; ΔL = εL₀',
    assumption:'Uniform uniaxial elastic tension with fixed E = 200 GPa. Grip compliance and lateral contraction are omitted. The gauge label gives true extension; elongation in the scene is magnified 100×.',
    steps:['Zero the load and record the gauge reading.','Increase load at constant diameter.','Double gauge length and distinguish changes in strain from changes in extension.'],
    reference:baseURL+'university-physics-volume-1/pages/12-3-stress-strain-and-elastic-modulus',
    solve({force,diameter,length}){const stress=1000*force/(Math.PI*diameter*diameter/4),strain=stress/200000;return {stress,strain:strain*1e6,extension:length*strain};}
  },{
    id:'robot-arm',title:'Two-link arm reach',subject:'Robotics',topic:'Forward kinematics',level:'Undergraduate',
    description:'Position a planar arm and read the tool coordinates in the base frame.',
    apparatus:'Two revolute joints, rigid links and tool-centre position indicator',
    parameters:[field('shoulder','Shoulder angle','°',-90,90,5,30),field('elbow','Relative elbow angle','°',-150,150,5,60),field('link','Second link length','mm',60,140,5,100)],
    outputs:[reading('x','Tool x','mm'),reading('y','Tool y','mm'),reading('radius','Distance from base','mm')],
    formula:'x = L₁ cos q₁ + L₂ cos(q₁ + q₂); y = L₁ sin q₁ + L₂ sin(q₁ + q₂)',
    assumption:'Planar rigid links, ideal joints, 100 mm first link. Both axes are in the bench plane. Positive angles rotate from x toward the labeled y-axis.',
    steps:['Straighten both joints and record the reach.','Rotate the shoulder alone and compare the radial distance.','Adjust the elbow and observe the changed reach.'],
    reference:'https://motion.cs.illinois.edu/RoboticSystems/Kinematics.html',
    solve({shoulder,elbow,link}){const a=radians(shoulder),b=radians(shoulder+elbow),x=100*Math.cos(a)+link*Math.cos(b),y=100*Math.sin(a)+link*Math.sin(b);return {x,y,radius:Math.hypot(x,y)};}
  }
];

export function drawEngineering(g,id,p,r){
  if(id==='rc-charge'){
    g.block(0,.2,0,3,.10,1.3,green);
    const path=[[-1,.45,-.35],[.8,.45,-.35],[.8,.45,.38],[-1,.45,.38],[-1,.45,-.35]];
    for(let i=1;i<path.length;i++)g.line(path[i-1],path[i],brass,3);
    g.block(-1,.30,0,.38,.46,.52,dark);g.tag([-1,.88,0],'5 V');
    g.tube([-.48,.45,-.35],[.10,.45,-.35],.105,'#b4a784');
    g.tag([-.2,.73,-.35],p.resistance+' kΩ');g.tube([.8,.31,.04],[.8,.81,.04],.16,metal);
    g.tag([.8,.98,.04],p.capacitance+' µF');
    g.block(0,.68,-.65,1.4,.68,.14,dark);g.block(0,.8,-.55,1.1,.39,.08,'#d3dcc1');g.tag([0,1.03,-.48],r.voltage.toFixed(3)+' V');
  }else if(id==='hydraulic'){
    g.tube([-.82,.38,0],[.82,.38,0],.07,metal);
    for(const [x,area,h] of [[-.82,p.area,1.45-p.stroke*.018],[.82,p.areaOut,1.03+r.rise*.018]]){
      const radius=.135*Math.sqrt(area);
      g.tube([x,.24,0],[x,.32,0],radius+.04,dark);
      g.tube([x,.32,0],[x,h,0],radius,blue,.67);
      g.tube([x,.32,0],[x,1.92,0],radius+.025,'#b2caca',.13);
      g.tube([x,h,0],[x,h+.09,0],radius,metal);g.tube([x,h+.09,0],[x,h+.35,0],.045,brass);
      g.tag([x,2.12,0],area+' cm²');
    }
  }else if(id==='pipe-flow'){
    const L=.9+1.7*p.length,R=.10*p.radius;
    g.tube([-L/2,1,0],[L/2,1,0],R,blue,.28);
    for(const x of [-L/2,L/2]){g.tube([x,1,0],[x,1.62,0],.035,metal);g.ball([x,1.65,0],.09,brass);}
    for(let i=-4;i<=4;i++){
      const ratio=i/4,offset=2*r.speed/60*(1-ratio**2);
      g.line([0,1+ratio*R,.04],[offset,1+ratio*R,.04],green,2);
    }
    g.tag([0,1.88,0],'Δp '+p.drop+' Pa');
  }else if(id==='projection'){
    const a=[-1,.22,-.78],b=[a[0]+r.plan*Math.cos(radians(p.azimuth))*.017,a[1]+r.height*.017,a[2]+r.plan*Math.sin(radians(p.azimuth))*.017];
    g.face([a,[1,.22,-.78],[1,.22,1.1],[-1,.22,1.1]],'#b4c7bd',.48);
    g.face([a,[1,.22,-.78],[1,2.1,-.78],[-1,2.1,-.78]],'#a4b9c2',.39);
    g.line(a,b,brass,4);g.ball(b,.055,brass);
    for(const pt of [[b[0],a[1],b[2]],[b[0],b[1],a[2]]]){g.line(a,pt,green,2.5);g.line(pt,b,metal,1);}
    g.tag([b[0],b[1]+.14,b[2]],'B');g.tag([a[0]-.1,a[1],a[2]],'A');
  }else if(id==='binary-search'){
    const {trace,index}=searchTrace(p.size,p.target),w=3.3/p.size;
    for(let i=0;i<p.size;i++){
      const x=-1.65+(i+.5)*w,order=trace.indexOf(i);
      g.block(x,.55,0,w*.90,.25,.48,i===index?green:order<0?metal:brass);
      if(p.size<=12||order>=0)g.tag([x,.88,.13],String(i*2));
      if(order>=0){const y=1.2+order*.18;g.line([x,.80,0],[x,y,0],dark,1);g.tag([x,y+.06,0],'#'+(order+1));}
    }
  }else if(id==='quadrature'){
    for(let i=0;i<p.n;i++){
      const w=3/p.n,h=1.55*((i+.5)/p.n)**2;
      g.block(-1.5+(i+.5)*w,.35,0,w*.99,h,.18,i%2?blue:green);
    }
    for(let i=0;i<48;i++){
      const pt=u=>[-1.5+3*u,.35+1.55*u*u,.12];g.line(pt(i/48),pt((i+1)/48),brass,2.3);
    }
    g.tag([1.5,.20,.15],String(p.limit));g.tag([-1.5,.20,.15],'0');
  }else if(id==='aliasing'){
    g.block(0,.49,-.12,3.35,1.58,.17,dark);
    const position=t=>[-1.5+12*t,1.28+.56*Math.sin(2*Math.PI*p.tone*t+radians(p.phase)),0];
    for(let i=0;i<320;i++)g.line(position(i/1280),position((i+1)/1280),metal,1);
    for(let n=0;n<=Math.floor(p.rate/4);n++){const pt=position(n/p.rate);g.line([pt[0],1.28,.01],pt,brass,2);g.ball(pt,.034,brass);}
    g.tag([0,2.18,0],'0–250 ms');
  }else if(id==='adiabatic'){
    const height=1.5/p.ratio,base=.23;
    g.tube([0,base,0],[0,base+height,0],.47,blue,.58);
    g.tube([0,base,0],[0,base+1.6,0],.50,metal,.11);
    g.ring(0,base,0,.50,dark,4);g.ring(0,base+1.6,0,.50,dark,4);
    g.tube([0,base+height,0],[0,base+height+.1,0],.47,metal);
    g.tube([0,base+height+.1,0],[0,base+height+.6,0],.07,brass);
    g.tag([.95,1.33,0],r.pressure.toFixed(1)+' kPa');g.tag([.95,1.12,0],r.temperature.toFixed(1)+' K');
  }else if(id==='tensile'){
    const height=(p.length+100*r.extension)*.004;
    g.block(0,.1,0,1.6,.14,.8,dark);
    for(const x of [-.68,.68])g.tube([x,.24,0],[x,2.32,0],.045,metal);
    g.block(0,.25,0,.34,.2,.32,metal);g.tube([0,.45,0],[0,.45+height,0],p.diameter*.008,brass);
    g.block(0,.45+height,0,1.5,.17,.35,dark);g.tag([0,1.98,0],r.extension.toFixed(4)+' mm');
  }else if(id==='robot-arm'){
    const base=[-.42,.52,0],k=.0075,a=radians(p.shoulder);
    const joint=[base[0]+100*k*Math.cos(a),base[1],100*k*Math.sin(a)],tip=[base[0]+k*r.x,base[1],k*r.y];
    g.block(base[0],.14,0,.6,.18,.6,dark);g.tube([base[0],.32,0],base,.14,metal);
    g.tube(base,joint,.085,green);g.tube(joint,tip,.07,brass);
    g.ball(joint,.115,metal);g.ball(tip,.072,dark);
    g.line([base[0],.1,0],[base[0]+1.8,.1,0],metal,1);g.tag([base[0]+1.85,.1,0],'x');
    g.line([base[0],.1,0],[base[0],.1,1.4],metal,1);g.tag([base[0],.1,1.47],'y');
    g.line(tip,[tip[0],.1,tip[2]],green,1.3);
  }else return false;
  return true;
}
