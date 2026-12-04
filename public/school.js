// SI units in each solver except where the controls explicitly give degrees,
// centimetres, grams or milliseconds. Apparatus dimensions use display units.
const rad=Math.PI/180, gravity=9.80665;
const syllabus='https://cbseacademic.nic.in/web_material/CurriculumMain27/';
const grade9=syllabus+'SecPart1/ScienceSt_SecP1_2026-27.pdf';
const grade10=syllabus+'SecPart1/Science_SecP1_2026-27.pdf';
const grade11=syllabus+'SecPart2/Physics_SecP2_2026-27.pdf';
const field=(key,label,unit,min,max,step,initial)=>({key,label,unit,min,max,step,initial});
const out=(key,label,unit,decimals=3)=>({key,label,unit,decimals});
const mass=field('mass','Cart mass','kg',0.2,1,0.05,0.6);
export const schoolExperiments=[
 {id:'incline-cart',title:'Motion on an inclined track',level:'Class IX',subject:'Physics',topic:'Motion',reference:grade9,
 description:'Compare displacement and velocity at successive instants after release.',apparatus:'Inclined rail, low-friction cart and time cursor',
 parameters:[field('angle','Track inclination','°',2,15,1,8),field('time','Time since release','s',0,1,.01,.5)],
 outputs:[out('acceleration','Acceleration','m/s²'),out('displacement','Distance along track','m'),out('velocity','Downhill speed','m/s')],
 formula:'a = g sin θ; s = ½at²; v = at', assumption:'Released from rest on a straight 1.5 m air track. Drag and wheel inertia are neglected. Standard gravity is 9.80665 m/s².',
 steps:['Choose an inclination and set the time to zero.','Advance the time cursor in equal intervals and record each reading.','Plot distance and speed separately against time.'],
 solve({angle,time}){const acceleration=gravity*Math.sin(angle*rad);return {acceleration,displacement:acceleration*time*time/2,velocity:acceleration*time};}},
 {id:'pulley-cart',title:'Trolley and hanging mass',level:'Class IX',subject:'Physics',topic:'Newton’s second law',reference:grade9,
 description:'Investigate how the moving mass and driving weight determine trolley acceleration.',apparatus:'Horizontal rail, trolley, cord, pulley and suspended load',
 parameters:[mass,field('load','Hanging mass','g',10,150,5,60),field('time','Time after release','s',0,.45,.01,.25)],
 outputs:[out('acceleration','System acceleration','m/s²'),out('tension','Cord tension','N'),out('distance','Distance travelled','m')],
 formula:'a = mg/(M + m); T = Ma; x = ½at²',assumption:'The cord remains taut and massless. Bearing friction and pulley inertia are neglected. The trolley and hanging mass share one acceleration magnitude.',
 steps:['Keep the hanging mass fixed and vary trolley mass.','Keep trolley mass fixed and change the hanging mass.','Compare cord tension with the hanging weight.'],
 solve({mass,load,time}){const m=load/1000,acceleration=gravity*m/(mass+m);return {acceleration,tension:mass*acceleration,distance:acceleration*time*time/2};}},
 {id:'pulse-string',title:'Pulse travel on a string',level:'Class IX',subject:'Physics',topic:'Travel time',reference:grade9,
 description:'Follow a transverse pulse and compare its arrival time at a fixed marker.',apparatus:'Two-metre string, supports, metre marks and pulse cursor',
 parameters:[field('tension','String tension','N',1,9,.1,4),field('density','Linear mass density','g/m',10,50,1,40),field('time','Time cursor','ms',0,400,1,100)],
 outputs:[out('speed','Wave speed','m/s'),out('arrival','Arrival at 2 m','ms',1),out('position','Pulse centre','m')],
 formula:'v = √(T/μ); τ = L/v; x = vt',assumption:'Uniform flexible string under constant tension. A narrow pulse propagates without dispersion. The receiving end absorbs the pulse; the cursor stops at the instant of arrival.',
 steps:['Set tension and mass per metre, then measure the time required to reach the far marker.','Double the tension at fixed density and compare arrival times.','Calculate speed from the known distance and time.'],
 solve({tension,density,time}){const speed=Math.sqrt(tension/(density/1000)),arrival=2000/speed;return {speed,arrival,position:Math.min(2,speed*time/1000)};}},
 {id:'glass-slab',title:'Ray tracing through a glass slab',level:'Class X',subject:'Physics',topic:'Refraction',reference:grade10,
 description:'Measure the angles and lateral displacement of light across parallel faces.',apparatus:'Transparent slab, incident ray guide and two surface normals',
 parameters:[field('incidence','Incidence angle','°',0,65,1,30),field('index','Glass refractive index','',1.3,1.7,.01,1.5),field('thickness','Slab thickness','cm',1,5,.1,3)],
 outputs:[out('inside','Refracted angle','°',2),out('emergence','Emergent angle','°',2),out('shift','Lateral displacement','cm')],
 formula:'sin r = sin i/n; e = i; d = t sin(i − r)/cos r',assumption:'Plane-parallel faces, air index 1, uniform glass, monochromatic light and no reflection losses. Angles are measured from the normal.',
 steps:['Begin at normal incidence and record the displacement.','Change incidence while holding glass thickness fixed.','Compare entry and exit directions.'],
 solve({incidence,index,thickness}){const i=incidence*rad,r=Math.asin(Math.sin(i)/index);return {inside:r/rad,emergence:incidence,shift:thickness*Math.sin(i-r)/Math.cos(r)};}},
 {id:'prism-minimum',title:'Prism at minimum deviation',level:'Class X',subject:'Physics',topic:'Prism refraction',reference:grade10,
 description:'Measure the symmetric ray path through a prism as its apex angle and index change.',apparatus:'Triangular optical prism and symmetric ray guides',
 parameters:[field('apex','Prism apex angle','°',30,60,1,60),field('index','Prism refractive index','',1.3,1.65,.01,1.5)],
 outputs:[out('internal','Internal refraction angle','°',2),out('incidence','Required incidence','°',2),out('deviation','Minimum deviation','°',2)],
 formula:'r = A/2; i = asin[n sin(A/2)]; δmin = 2i − A',assumption:'The prism is automatically oriented for a symmetric path in air. This setup measures the minimum; it does not sweep arbitrary incidence.',
 steps:['Set the apex to 60° and record the symmetric path.','Vary the index at fixed apex angle.','Recover n from the two measured angles A and δmin.'],
 solve({apex,index}){const internal=apex/2,incidence=Math.asin(index*Math.sin(internal*rad))/rad;return {internal,incidence,deviation:2*incidence-apex};}},
 {id:'vernier-jaws',title:'Vernier outside measurement',level:'Class XI',subject:'Physics',topic:'Length and resolution',reference:grade11,
 description:'Read the main scale and coincident vernier division as the jaws close on a gauge block.',apparatus:'Direct vernier, outside jaws and parallel gauge faces',
 parameters:[field('dimension','Gauge width','mm',5,28,.1,16.4),field('zero','Signed zero offset','mm',-.5,.5,.1,.2)],
 outputs:[out('main','Main scale','mm',0),out('coincident','Coincident division','',0),out('indicated','Indicated width','mm',1),out('corrected','Corrected width','mm',1)],
 formula:'10 VSD = 9 MSD; LC = 0.1 mm; corrected = main + division × LC − zero offset',assumption:'Ideal 1 mm main divisions, a direct vernier and a gauge width on a 0.1 mm grid. Offset represents a displaced vernier scale at zero jaw separation.',
 steps:['Read the last main tick before vernier zero.','Find the pair of aligned ticks and record the vernier division.','Apply the signed zero correction and compare the result with the gauge.'],
 solve({dimension,zero}){const count=Math.round((dimension+zero)*10),main=Math.floor(count/10);return {main,coincident:count%10,indicated:count/10,corrected:count/10-zero};}}
];

const steel='#728d91',rubber='#344647',brass='#b49466',ray='#aa4929',normal='#627482';
function cart(g,x,y){
 g.block(x,y+.08,0,.34,.14,.28,brass);
 for(const dx of [-.11,.11])g.tube([x+dx,y+.06,-.18],[x+dx,y+.06,.18],.06,rubber);
}
function slope(g,p,r){
 const angle=p.angle*rad,dx=Math.cos(angle),dy=Math.sin(angle);
 const start=[-1.5,.36+3*dy,0],end=[start[0]+3*dx,.36,0];
 for(const z of [-.13,.13])g.tube([start[0],start[1],z],[end[0],end[1],z],.035,steel);
 for(const [x,y] of [start,end])g.block(x,0,0,.18,y,.5,rubber);
 cart(g,start[0]+(.18+2*r.displacement)*dx,start[1]-(.18+2*r.displacement)*dy);
 g.tag([0,1.35,0],p.angle+'°');
}
function pulley(g,p,r){
 g.block(-.1,.9,0,2.7,.1,.37,steel);
 const x=-1.05+r.distance*2,y=.98-r.distance*2;
 cart(g,x,1);g.tube([1.22,1.09,-.14],[1.22,1.09,.14],.11,brass);
 g.line([x+.17,1.2,0],[1.22,1.2,0],rubber,2);
 g.line([1.33,1.09,0],[1.33,y,0],rubber,2);
 g.tube([1.33,y-.08-.001*p.load,0],[1.33,y,0],.1,steel);
 g.tag([x,1.52,0],p.mass+' kg');g.tag([1.65,y-.12,0],p.load+' g');
}
function stringPulse(g,p,r){
 for(const x of [-1.5,1.5])g.block(x,.1,0,.1,1.05,.18,steel);
 const center=r.position,profile=x=>1.12+.23*Math.exp(-((x-center)**2)/.008);
 let last=[-1.5,profile(0),0];for(let j=1;j<=100;j++){const x=j/50,next=[1.5*x-1.5,profile(x),0];g.line(last,next,ray,2.5);last=next;}
 for(let j=0;j<=20;j++){const x=-1.5+j*.15;g.line([x,.47,0],[x,.47+(j%5?.06:.13),0],steel);if(j%5===0)g.tag([x,.34,0],(j/10)+' m');}g.line([-1.5,.47,0],[1.5,.47,0],rubber);
}
function slab(g,p,r){
 const depth=p.thickness*.18,i=p.incidence*rad,inside=r.inside*rad;
 const left=-depth/2,right=depth/2,entry=[left,.56,-depth*Math.tan(inside)/2],exit=[right,.56,-entry[2]];
 g.block(0,.14,0,depth,.17,2.35,'#92bdbb');
 const corners=[[left,.32,-1.17],[right,.32,-1.17],[right,.32,1.17],[left,.32,1.17]];
 for(let j=0;j<4;j++){const a=corners[j],b=corners[(j+1)%4],top=v=>[v[0],.8,v[2]];g.face([a,b,top(b),top(a)],'#91c4c6',.19);g.line(top(a),top(b),steel);}
 for(const pt of [entry,exit])g.line([pt[0]-.36,pt[1],pt[2]],[pt[0]+.36,pt[1],pt[2]],normal);
 g.line([left-1.2*Math.cos(i),.56,entry[2]-1.2*Math.sin(i)],entry,ray,3);g.line(entry,exit,ray,3);g.line(exit,[right+1.2*Math.cos(i),.56,exit[2]+1.2*Math.sin(i)],ray,3);
}
function prism(g,p,r){
 const half=p.apex*rad/2,w=.95*Math.tan(half),vertices=[[-w,1.18],[w,1.18],[0,.23]];
 const pt=([x,y],z)=>[x,y,z];for(const z of [-.28,.28])g.face(vertices.map(v=>pt(v,z)),'#add0cd',.25);
 vertices.forEach((v,j)=>{const b=vertices[(j+1)%3];g.face([pt(v,-.28),pt(b,-.28),pt(b,.28),pt(v,.28)],'#9bbdbf',.22);g.line(pt(v,.28),pt(b,.28),steel);});
 const angle=r.deviation*rad/2,entry=[-w/2,.705,0],exit=[w/2,.705,0];
 g.line([entry[0]-1.05*Math.cos(angle),entry[1]+1.05*Math.sin(angle),0],entry,ray,3);
 g.line(entry,exit,ray,3);g.line(exit,[exit[0]+1.05*Math.cos(angle),exit[1]+1.05*Math.sin(angle),0],ray,3);
 g.tag([0,1.45,0],p.apex+'° apex');
}
function vernier(g,p,r){
 const x=mm=>-1.65+mm*.082,zero=x(r.indicated),jaw=x(p.dimension);
 g.block(0,1.08,0,3.55,.26,.15,steel);g.block(x(0)-.055,.57,0,.11,.56,.15,steel);g.block(jaw+.055,.57,0,.11,.56,.15,steel);
 g.block((x(0)+jaw)/2,.6,0,jaw-x(0),.28,.14,brass);g.block(zero+.37,.9,.04,.87,.18,.19,'#9cadaf');
 for(let j=0;j<=40;j++){let xx=x(j);g.line([xx,1.08,.081],[xx,1.08+(j%5?.07:.14),.081],rubber);if(j%5===0)g.tag([xx,1.45,0],String(j));}
 for(let j=0;j<=10;j++){const xx=zero+.082*.9*j;g.line([xx,1.075,.145],[xx,.97,.145],j===r.coincident?ray:rubber,j===r.coincident?2:1);}
 g.tag([0,.36,0],'Main scale in mm');
}
const schoolScenes={'incline-cart':slope,'pulley-cart':pulley,'pulse-string':stringPulse,'glass-slab':slab,'prism-minimum':prism,'vernier-jaws':vernier};
export function drawSchool(g,id,p,r){if(!Object.hasOwn(schoolScenes,id))return false;schoolScenes[id](g,p,r);return true;}

schoolExperiments.push(
 {id:'pendulum-energy',title:'Energy along a pendulum arc',level:'Class IX',subject:'Physics',topic:'Energy conservation',reference:grade9,
 description:'Move the bob along its first descent and account for the released gravitational energy.',apparatus:'Pendulum, pivot and bottom-height reference',
 parameters:[field('length','Pendulum length','m',.4,1.4,.05,1),field('mass','Bob mass','g',50,250,10,100),field('release','Release angle','°',5,60,1,30),field('fraction','Fraction of release angle remaining','%',0,100,1,50)],
 outputs:[out('height','Height above lowest point','m',4),out('speed','Speed','m/s'),out('kinetic','Kinetic energy','J',4),out('potential','Potential energy','J',4)],
 formula:'h = L(1 − cos θ); v² = 2g(h₀ − h); K = ½mv²; U = mgh',assumption:'Released from rest. An inextensible, massless string supports a point mass. Position controls select a point along the descent. No small-angle approximation is used.',
 steps:['Record both energies at release.','Move through the arc to the lowest point.','Add the two energies at each recorded angle.'],
 solve({length,mass,release,fraction}){const initial=length*(1-Math.cos(release*rad)),height=length*(1-Math.cos(release*rad*fraction/100)),speed=Math.sqrt(2*gravity*(initial-height));return {height,speed,kinetic:mass/2000*speed**2,potential:mass/1000*gravity*height};}},
 {id:'capillary-rise',title:'Capillary rise in a wetting tube',level:'Class XI',subject:'Physics',topic:'Surface tension',reference:grade11,
 description:'Measure the equilibrium water column for different tube radii and contact angles.',apparatus:'Water reservoir, capillary bore and vertical scale',
 parameters:[field('radius','Internal radius','mm',.2,1,.05,.5),field('angle','Contact angle','°',0,60,1,0)],
 outputs:[out('height','Capillary rise','mm',2),out('pressure','Laplace pressure','Pa',2)],
 formula:'ΔP = 2γ cos θ/r; h = ΔP/(ρg)',assumption:'Water at approximately 20 °C with γ = 0.0728 N/m and ρ = 998.2 kg/m³. Cylindrical tube, fixed contact angle and negligible meniscus volume. Bore size enlarged for viewing.',
 steps:['Set a wetting surface and record column height.','Double the bore radius.','Calculate surface tension from the measured rise.'],
 solve({radius,angle}){const pressure=2*.0728*Math.cos(angle*rad)/(radius/1000);return {height:1000*pressure/(998.2*gravity),pressure};}},
 {id:'meter-bridge',title:'Metre bridge null measurement',level:'Class XII',subject:'Physics',topic:'Wheatstone balance',reference:grade11,
 description:'Slide the contact to find the null voltage and recover the unknown resistance.',apparatus:'One-metre uniform wire, contact, two resistance arms and null voltmeter',
 parameters:[field('unknown','Specimen resistance','Ω',1,20,.5,5),field('referenceR','Reference resistance','Ω',1,20,.5,5),field('length','Contact position from left','cm',1,99,.1,50)],
 outputs:[out('voltage','Wire contact minus resistor junction','mV',2),out('estimate','Null-method estimate','Ω',3)],
 formula:'Vdiff = 1000 × 1.5 [l/100 − X/(X+R)]; X = Rl/(100−l) at null',assumption:'Ideal 1.5 V bridge supply, uniform wire and infinite detector impedance. The resistance estimate applies only when the detector reads zero.',
 steps:['Set the two resistance arms.','Move the contact until the detector crosses zero.','Use the ratio of wire lengths to estimate the specimen resistance.'],
 solve({unknown,referenceR,length}){return {voltage:1500*(length/100-unknown/(unknown+referenceR)),estimate:referenceR*length/(100-length)};}},
 {id:'resonance-column',title:'Air-column resonance',level:'Class XI',subject:'Physics',topic:'Sound waves',reference:grade11,
 description:'Compare the first two resonant air-column lengths and infer the speed of sound.',apparatus:'Vertical water tube, tuning fork and selectable resonance mode',
 parameters:[field('temperature','Dry-air temperature','°C',0,35,1,20),field('frequency','Fork frequency','Hz',300,750,1,512),field('radius','Tube radius','mm',5,15,1,10),field('mode','Resonance number','',1,2,1,1)],
 outputs:[out('speed','Sound speed','m/s',2),out('length','Air-column length','cm',2),out('spacing','Spacing of resonances','cm',2)],
 formula:'c = √(γRT/M); Lₙ = (2n−1)c/(4f) − 0.61r; L₂−L₁ = c/(2f)',assumption:'Dry ideal air with γ = 1.4 and molar mass 0.028965 kg/mol. The water surface is a closed end and the unflanged upper end has an approximate 0.61r correction. The simulation places the water at resonance.',
 steps:['Select a fork frequency and record the first resonance.','Switch to the second resonance and record the new length.','Find c from twice the length difference multiplied by the frequency.'],
 solve({temperature,frequency,radius,mode}){const speed=Math.sqrt(1.4*8.314462618*(temperature+273.15)/.028965),spacing=50*speed/frequency;return {speed,length:(2*mode-1)*spacing/2-.061*radius,spacing};}}
);
schoolScenes['pendulum-energy']=(g,p,r)=>{
 const a=p.release*rad*p.fraction/100,bob=[p.length*Math.sin(a),2.2-p.length*Math.cos(a),0];
 g.block(-.4,0,0,1,.1,.5,steel);g.tube([-.65,.1,0],[-.65,2.2,0],.045,steel);g.tube([-.65,2.2,0],[0,2.2,0],.04,steel);
 g.line([0,2.2,0],bob,rubber,2);g.ball(bob,.066*Math.cbrt(p.mass/50),brass);
 g.line([-.2,2.2-p.length,0],[1.45,2.2-p.length,0],normal);g.tag([.85,2.4,0],r.speed.toFixed(2)+' m/s');
};
schoolScenes['capillary-rise']=(g,p,r)=>{
 const level=.48,top=level+r.height*.022,radView=.055+.035*p.radius;
 g.tube([0,.06,0],[0,level,0],.54,'#6bafb6',.53);g.tube([0,.05,0],[0,.65,0],.56,'#adcccd',.16);
 g.tube([0,.22,0],[0,2.32,0],radView+.012,'#9fbfc4',.2);g.tube([0,level,0],[0,top,0],radView,'#619eab',.8);
 g.block(.25,level,-.08,.14,1.78,.04,'#c5b58e');for(let i=0;i<=80;i+=2){const y=level+i*.022;g.line([.18,y,-.05],[i%10?.22:.28,y,-.05],rubber);if(i%20===0)g.tag([.46,y,0],i+' mm');}
};
schoolScenes['meter-bridge']=(g,p,r)=>{
 g.block(0,.25,0,3.1,.14,.82,'#bc9d75');
 g.line([-1.4,.49,.25],[1.4,.49,.25],brass,3);
 const x=-1.4+2.8*p.length/100;g.tube([x,.49,.25],[x,.9,.25],.045,steel);
 for(let j=0;j<=10;j++)g.line([-1.4+j*.28,.4,.23],[-1.4+j*.28,.4,.37],rubber);
 const track=[[-1.4,.49,.25],[-1.4,.49,-.3],[1.4,.49,-.3],[1.4,.49,.25]];
 for(let j=1;j<track.length;j++)g.line(track[j-1],track[j],rubber,2);
 for(const [x,val] of [[-.55,p.unknown],[.55,p.referenceR]]){g.block(x,.4,-.3,.48,.16,.21,brass);g.tag([x,.74,-.3],val+' Ω');}
 g.tag([0,1.38,0],r.voltage.toFixed(2)+' mV');
};
schoolScenes['resonance-column']=(g,p,r)=>{
 const rim=2.38,water=rim-r.length*.023;
 g.block(0,0,0,.62,.08,.5,rubber);g.tube([0,.09,0],[0,rim,0],.15,'#a3c6c9',.17);
 g.tube([0,.09,0],[0,water,0],.136,'#74aeb2',.62);g.ring(0,rim,0,.15,steel);
 for(let j=0;j<90;j+=5){const y=rim-j*.023;g.line([.17,y,0],[j%10?.22:.28,y,0],rubber);}
 for(const x of [-.085,.085])g.tube([x,2.48,0],[x,2.77,0],.024,steel);
 g.tube([-.085,2.48,0],[.085,2.48,0],.025,steel);g.tag([.68,2.25,0],p.frequency+' Hz');
};
