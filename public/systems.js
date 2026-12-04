const field = (key,label,unit,min,max,step,initial)=>({key,label,unit,min,max,step,initial});
const output = (key,label,unit,decimals=3)=>({key,label,unit,decimals});
const metal='#8d9b9d', dark='#405252', copper='#b97f50', green='#51826b', blue='#7599a9';
const deg=Math.PI/180;

function observations({angle,minor,offset}){
  const a=angle*deg;
  return Array.from({length:12},(_,i)=>{
    const t=2*Math.PI*i/12,u=2*Math.cos(t),v=minor*Math.sin(t);
    return [u*Math.cos(a)-v*Math.sin(a)+(i===0?offset:0),u*Math.sin(a)+v*Math.cos(a)];
  });
}
function principalComponents(p){
  const points=observations(p),mean=[0,0];
  for(const [x,y] of points){mean[0]+=x/points.length;mean[1]+=y/points.length;}
  let xx=0,xy=0,yy=0;
  for(const [x,y] of points){
    xx+=(x-mean[0])**2;xy+=(x-mean[0])*(y-mean[1]);yy+=(y-mean[1])**2;
  }
  const gap=Math.hypot(xx-yy,2*xy),major=(xx+yy+gap)/(2*(points.length-1));
  return {major,minorVariance:(xx+yy-gap)/(2*(points.length-1)),fraction:100*(xx+yy+gap)/(2*(xx+yy)),direction:.5*Math.atan2(2*xy,xx-yy)/deg};
}
function response(time,omega,zeta){
  const ratio=Math.sqrt(1-zeta*zeta),angle=omega*ratio*time;
  return 1-Math.exp(-zeta*omega*time)*(Math.cos(angle)+zeta/ratio*Math.sin(angle));
}

export const systemsExperiments=[
  {
    id:'transformer',title:'Transformer load matching',subject:'Electrical engineering',topic:'AC power conversion',level:'Undergraduate',
    description:'Vary secondary turns and load resistance to measure the impedance presented to an AC source.',
    apparatus:'Laminated closed core, coupled windings, resistive load and RMS meter',
    parameters:[field('turns','Secondary winding','turns',20,200,10,50),field('volts','Primary RMS voltage','V',2,12,.5,6),field('load','Secondary resistance','Ω',10,100,5,30)],
    outputs:[output('vs','Secondary voltage','V RMS'),output('is','Secondary current','A RMS'),output('ip','Primary current','A RMS'),output('impedance','Reflected load','Ω',2)],
    formula:'Vs/Vp = Ns/Np; Is = Vs/R; Ip = IsNs/Np; Zin = R(Np/Ns)²',
    assumption:'Ideal transformer with 100 primary turns and a purely resistive load. Neglect winding losses, magnetizing current, leakage and saturation. Copper bands represent groups of ten turns.',
    steps:['Set the windings to the same turn count.','Double secondary turns and record the source current.','Calculate the apparent load from primary voltage and current and compare it with the reflected reading.'],
    reference:'https://openstax.org/books/university-physics-volume-2/pages/15-6-transformers',
    solve({turns,volts,load}){const ratio=turns/100,vs=volts*ratio,is=vs/load;return {vs,is,ip:is*ratio,impedance:load/ratio**2};}
  },{
    id:'pca',title:'Principal component orientation',subject:'Data science',topic:'Covariance and dimension reduction',level:'Undergraduate',
    description:'Rotate an elliptical point set and move one observation to investigate the direction that explains most variance.',
    apparatus:'Twelve-point coordinate plot with the leading principal axis through the sample mean',
    parameters:[field('angle','Point-set rotation','°',-75,75,5,30),field('minor','Minor-axis radius','',.2,1.5,.1,1),field('offset','First point x offset','',-1,1,.1,0)],
    outputs:[output('major','First component variance',''),output('minorVariance','Second component variance',''),output('fraction','Variance in first component','%',2),output('direction','Principal axis angle','°',2)],
    formula:'S = Σ(xᵢ−μ)(xᵢ−μ)ᵀ/(n−1); S v = λv; share = λ₁ / trace(S)',
    assumption:'Twelve equally spaced parameter angles sample a rotated ellipse with major radius 2. Only the first observation is shifted. Variables have the same units and are mean-centred without standardization. An axis angle is equivalent modulo 180°.',
    steps:['Start with zero offset and record principal variances.','Rotate the point set and compare variance and direction.','Move the first point along x and inspect the fitted axis.'],
    reference:'https://online.stat.psu.edu/stat505/Lesson11',
    solve:principalComponents
  },{
    id:'step-response',title:'Damped positioning response',subject:'Control engineering',topic:'Second-order dynamics',level:'Undergraduate',
    description:'Tune an underdamped stage and sample its response to a unit position command.',
    apparatus:'Linear positioning carriage, reference pointer and time-domain response trace',
    parameters:[field('omega','Natural angular frequency','rad/s',1,6,.25,3),field('zeta','Damping ratio','',.1,.9,.05,.4),field('time','Time after command','s',0,10,.05,1)],
    outputs:[output('position','Normalized position',''),output('peakTime','First peak time','s'),output('overshoot','Peak overshoot','%',2)],
    formula:'ωd = ωn√(1−ζ²); y = 1−exp(−ζωnt)[cos(ωdt)+(ζωn/ωd)sin(ωdt)]',
    assumption:'Linear second-order system with unity static gain, no zeros, zero initial velocity and zero initial displacement. The input steps from zero to one at t = 0.',
    steps:['With light damping, set the sampling time near the reported first peak.','Increase damping at fixed natural frequency and compare overshoot.','Change frequency and check the product of peak time and frequency.'],
    reference:'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Signal_Processing_and_Modeling/Introduction_to_Linear_Time-Invariant_Dynamic_Systems_for_Students_of_Engineering_%28Hallauer%29/09%3A_Damped_Second_Order_Systems/9.06%3A_Step_Response_of_Underdamped_Second_Order_Systems',
    solve({omega,zeta,time}){const ratio=Math.sqrt(1-zeta*zeta);return {position:response(time,omega,zeta),peakTime:Math.PI/(omega*ratio),overshoot:100*Math.exp(-Math.PI*zeta/ratio)};}
  }
];

export function drawSystems(g,id,p,r){
  if(id==='transformer'){
    for(const x of [-.55,.55])g.block(x,.42,0,.26,1.15,.4,metal);
    for(const y of [.28,1.47]){g.block(0,y,0,1.36,.14,.4,dark);for(let j=0;j<4;j++)g.line([-.66,y+.03*j,.206],[.66,y+.03*j,.206],metal,1);}
    for(const [x,n] of [[-.55,10],[.55,p.turns/10]]){
      for(let i=0;i<n;i++)g.ring(x,.52+.85*(i+.5)/n,0,.24,copper,2.3);
    }
    g.line([.55,.56,.22],[1.28,.56,.22],copper,2);g.line([.55,1.35,.22],[1.28,1.35,.22],copper,2);
    g.line([1.28,.56,.22],[1.28,1.35,.22],copper,2);g.tube([1.28,.77,.22],[1.28,1.17,.22],.085,green);
    g.tag([-.66,1.9,0],p.volts.toFixed(1)+' V');g.tag([.67,1.9,0],r.vs.toFixed(2)+' V');
  }else if(id==='pca'){
    const points=observations(p),mx=points.reduce((s,pt)=>s+pt[0],0)/12,my=points.reduce((s,pt)=>s+pt[1],0)/12;
    const pt=(x,y)=>[x*.54,.22,y*.54],angle=r.direction*deg,dx=Math.cos(angle)*2.6,dy=Math.sin(angle)*2.6;
    g.block(0,.12,0,3.8,.06,3,metal);g.line(pt(-3.4,0),pt(3.4,0),dark,1);g.line(pt(0,-2.6),pt(0,2.6),dark,1);
    g.line(pt(mx-dx,my-dy),pt(mx+dx,my+dy),green,3);g.tag(pt(3.4,.1),'x');g.tag(pt(.1,2.7),'y');
    points.forEach(([x,y],i)=>g.ball(pt(x,y),.056,i===0?copper:blue));
  }else if(id==='step-response'){
    const start=-1.45,end=.11,x=start+(end-start)*r.position;
    g.block(0,.25,0,3.35,.12,.55,metal);
    g.line([end,.38,0],[end,.82,0],green,2);g.block(x,.37,0,.23,.23,.41,copper);
    g.tag([end,.95,0],'command');g.tag([x,.72,.17],r.position.toFixed(2));
    const point=t=>[-1.48+t*.296,1.04+.57*response(t,p.omega,p.zeta),-.16];
    g.line([-1.48,1.61,-.16],[1.48,1.61,-.16],metal,1);
    for(let i=1;i<=160;i++)g.line(point((i-1)/16),point(i/16),green,1.8);
    g.ball(point(p.time),.045,copper);
  }else return false;
  return true;
}
