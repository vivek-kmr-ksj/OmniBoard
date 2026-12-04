const parameter=(key,label,unit,min,max,step,initial)=>({key,label,unit,min,max,step,initial});
const reading=(key,label,unit,decimals=3)=>({key,label,unit,decimals});
export const processExperiments=[
 {
 id:'cstr',title:'Continuous stirred-tank conversion',subject:'Chemical engineering',level:'B.Tech / Process engineering',topic:'Reactor design',
 description:'Size a stirred tank for a steady-state conversion, then change its feed flow.',
 apparatus:'Continuous stirred tank with inlet pipe, impeller and overflow outlet',
 parameters:[parameter('volume','Active vessel volume','L',1,10,.1,5),parameter('flow','Volumetric flow','L/min',.2,5,.1,1),parameter('rate','First-order constant','min⁻¹',0,1,.01,.2),parameter('feed','Feed concentration','mmol/L',1,50,1,10)],
 outputs:[reading('residence','Mean residence time','min'),reading('conversion','Reactant conversion','%'),reading('outlet','Outlet concentration','mmol/L'),reading('consumption','Reactant consumption','mmol/min')],
 formula:'τ = V/F; Cₒ = Cᵢ/(1 + kτ); X = 1 − Cₒ/Cᵢ',
 assumption:'An ideal isothermal stirred tank operates at steady state. The irreversible model reaction is first order. Inlet and outlet volumetric flows are equal and the outlet samples the well-mixed bulk.',
 steps:['Choose a feed concentration and record the outlet at baseline flow.','Double the volume at fixed flow and compare conversion.','Double the flow and test whether the original conversion returns.'],
 reference:'https://public.websites.umich.edu/~elements/7e/05chap/faq.html',
 solve(p){const residence=p.volume/p.flow,outlet=p.feed/(1+p.rate*residence);return {residence,outlet,conversion:100*(1-outlet/p.feed),consumption:p.flow*(p.feed-outlet)};}
 },{
 id:'exchanger',title:'Counterflow heat exchanger',subject:'Mechanical engineering',level:'B.Tech / Thermal engineering',topic:'Heat transfer',
 description:'Measure the logarithmic mean driving temperature and infer the required heat-transfer area.',
 apparatus:'Counterflow concentric-tube exchanger with four temperature ports',
 parameters:[parameter('hotIn','Hot inlet','°C',70,100,1,80),parameter('hotOut','Hot outlet','°C',45,65,1,60),parameter('coldIn','Cold inlet','°C',5,25,1,20),parameter('coldOut','Cold outlet','°C',30,60,1,40),parameter('capacity','Hot capacity flow','kW/K',.1,5,.1,1),parameter('coefficient','Overall coefficient','W/(m²·K)',100,1000,10,500)],
 outputs:[reading('lmtd','Log mean temperature difference','K'),reading('duty','Heat duty','kW'),reading('area','Required area','m²'),reading('coldCapacity','Implied cold capacity flow','kW/K')],
 formula:'ΔT₁ = Tₕᵢ − T𝚌ₒ; ΔT₂ = Tₕₒ − T𝚌ᵢ; ΔTₗₘ = (ΔT₁ − ΔT₂)/ln(ΔT₁/ΔT₂); A = Q/(UΔTₗₘ)',
 assumption:'Pure counterflow with positive terminal approaches, constant heat capacities and U, zero heat loss and no phase change. The cold-side capacity flow follows from energy balance. The cutaway shows the outer jacket and inner tube.',
 steps:['Start with equal terminal approaches and record the required area.','Change the cold outlet temperature while keeping the hot stream fixed.','Double the coefficient to check its effect on area.'],
 reference:'https://web.mit.edu/16.unified/www/SPRING/thermodynamics/notes/node131.html',
 solve(p){const a=p.hotIn-p.coldOut,b=p.hotOut-p.coldIn,delta=a-b;
 const lmtd=delta===0?a:delta/Math.log1p(delta/b),duty=p.capacity*(p.hotIn-p.hotOut);
 return {lmtd,duty,area:duty*1000/(p.coefficient*lmtd),coldCapacity:duty/(p.coldOut-p.coldIn)};}
 },{
 id:'enzyme-rate',title:'Enzyme saturation curve',subject:'Biochemical engineering',level:'B.Tech / Biochemical engineering',topic:'Initial-rate kinetics',
 description:'Measure the initial rate of a model enzyme over a range of substrate concentrations.',
 apparatus:'Assay cuvette, pipette and initial-rate readout',
 parameters:[parameter('substrate','Initial substrate','mM',0,50,.25,5),parameter('km','Michaelis constant','mM',.25,10,.25,5),parameter('vmax','Limiting rate','µM/min',1,100,1,60)],
 outputs:[reading('velocity','Initial reaction rate','µM/min'),reading('fraction','Fraction of limiting rate','%')],
 formula:'v₀ = Vₘₐₓ[S]/(Kₘ + [S])',
 assumption:'A hypothetical single-substrate enzyme follows Michaelis–Menten initial-rate kinetics. Temperature and enzyme concentration remain fixed within each run. Model constants are learner-selected. Product accumulation and inhibition are omitted.',
 steps:['Set the substrate concentration equal to Kₘ.','Record a concentration series from zero to several times Kₘ.','Change the limiting rate and compare normalized rates.'],
 reference:'https://goldbook.iupac.org/terms/view/11546',
 solve(p){const f=p.substrate/(p.km+p.substrate);return {velocity:p.vmax*f,fraction:100*f};}
 },{
 id:'membrane-flux',title:'Diffusion through a flat membrane',subject:'Chemical engineering',level:'B.Tech / Mass transfer',topic:'Steady molecular diffusion',
 description:'Reverse a concentration gradient and measure the signed solute flux through a membrane.',
 apparatus:'Diffusion cell with two stirred reservoirs and replaceable membrane',
 parameters:[parameter('left','Left solute concentration','mM',0,20,.5,10),parameter('right','Right solute concentration','mM',0,20,.5,0),parameter('thickness','Membrane thickness','µm',10,500,10,100),parameter('diffusivity','Effective diffusivity','10⁻⁹ m²/s',.1,2,.1,1),parameter('area','Exposed area','cm²',1,20,1,10)],
 outputs:[reading('flux','Left-to-right molar flux','µmol/(m²·s)'),reading('transport','Solute transfer rate','µmol/min')],
 formula:'J = D(Cₗ − Cᵣ)/L; ṅ = JA',
 assumption:'One-dimensional steady diffusion through a flat homogeneous film. Both reservoirs maintain constant concentration, the partition coefficient is one, and boundary-layer resistance is negligible. Membrane thickness is enlarged in the drawing.',
 steps:['Set equal concentrations and check the flux.','Reverse the gradient and observe the sign.','Double membrane thickness and compare the transport rate.'],
 reference:'https://goldbook.iupac.org/terms/view/D01719',
 solve(p){const flux=p.diffusivity*1e-9*(p.left-p.right)/(p.thickness*1e-6)*1e6;
 return {flux,transport:flux*p.area*1e-4*60};}
 }
];
const metal='#7e9496',base='#385650',glass='#b3d1d3',bronze='#b78d67',liquid='#7ba7b3';
export function drawProcess(g,id,p,r){
 if(id==='cstr'){
 const x=-.19,y=.23+1.35*p.volume/10;
 g.block(x,.0,0,1.45,.14,1.2,base);g.tube([x,.16,0],[x,1.69,0],.55,glass,.17,24);
 g.tube([x,.17,0],[x,y,0],.53,liquid,.38,24);g.ring(x,y,0,.53,metal);g.ring(x,1.70,0,.55,metal);
 g.block(x,1.72,0,1.23,.085,.17,metal);g.tube([x,1.81,0],[x,2.10,0],.15,base);g.tube([x,.24,0],[x,1.83,0],.035,metal);
 g.block(x,.24,0,.67,.06,.12,metal);g.block(x,.24,0,.12,.06,.65,metal);
 g.tube([-1.4,1.94,0],[-.56,1.94,0],.043,metal);g.tube([-.56,1.94,0],[-.56,1.59,0],.043,metal);
 g.tube([x+.51,y,0],[1.12,y,0],.044,metal);g.tag([1.12,y+.22,0],r.outlet.toFixed(1)+' mM');
 }else if(id==='exchanger'){
 for(const x of [-.87,.87])g.block(x,0,0,.19,.58,.55,base);
 g.tube([-1.19,.80,0],[1.19,.80,0],.32,glass,.23,24);g.tube([-1.50,.80,0],[1.50,.80,0],.12,bronze);
 for(const [x,label] of [[-1.25,p.hotIn],[1.25,p.hotOut]])g.tag([x,.58,.39],label+' °C');
 for(const [x,label] of [[-.94,p.coldOut],[.94,p.coldIn]]){
 g.tube([x,.99,0],[x,1.40,0],.092,metal);g.tag([x,1.62,0],label+' °C');}
 g.tag([0,2.02,0],'Counterflow · '+r.duty.toFixed(1)+' kW');
 }else if(id==='enzyme-rate'){
 g.block(-.25,.04,0,1.48,.26,.86,base);g.block(1,.05,0,.82,.54,.56,base);
 g.block(1,.29,.29,.74,.22,.02,'#d1e0c7');g.tag([1,.40,.32],r.velocity.toFixed(1));
 const x=-.25;
 g.tube([x,.31,0],[x,1.16,0],.25,glass,.20);g.tube([x,.32,0],[x,.94,0],.23,liquid,.44);
 g.tube([x,1.41,0],[x,1.76,0],.03,glass,.6);g.tube([x,1.76,0],[x,2.24,0],.079,metal);
 g.tag([x,1.16,.30],p.substrate+' mM');g.tag([1,.74,0],'µM/min');
 }else if(id==='membrane-flux'){
 const divider=.035+.11*p.thickness/500;
 for(const [x,c] of [[-.61,p.left],[.61,p.right]]){
 g.tube([x,.18,0],[x,1.38,0],.46,glass,.19,24);
 g.tube([x,.19,0],[x,1.06,0],.444,liquid,.18+.47*c/20,24);
 g.ring(x,1.38,0,.46,metal);g.tag([x,1.64,0],c+' mM');}
 g.tube([-.61,.69,0],[.61,.69,0],.16,glass,.48);g.block(0,.39,0,divider,.60,.57,bronze);
 g.tag([0,2.12,0],r.transport.toFixed(3)+' µmol/min');
 }else return false;
 return true;
}
