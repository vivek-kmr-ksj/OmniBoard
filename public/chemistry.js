// Teaching models use the units printed on each instrument. Inputs are
// converted to SI or mol/L within each solver before evaluating the equations.
const field=(key,label,unit,min,max,step,initial)=>({key,label,unit,min,max,step,initial});
const reading=(key,label,unit,decimals=2)=>({key,label,unit,decimals});
const ref=section=>'https://openstax.org/books/chemistry-2e/pages/'+section;
const section=(id,title,topic,level,description,apparatus,parameters,outputs,formula,assumption,steps,reference,solve)=>({
  id,title,topic,level,description,apparatus,parameters,outputs,formula,assumption,steps,reference,solve,subject:'Chemistry'
});
const heatCapacity=4.184, silverChlorideKsp=1.8e-10,aceticKa=1.8e-5;
export const chemistryExperiments=[
 section('calorimetry','Water mixing calorimeter','Energy balance','Class XI',
 'Determine an equilibrium temperature by balancing energy in an insulated cup.',
 'Insulated sample cup, digital thermometer and thermal probe',
 [field('hot','Warm water mass','g',10,100,1,50),field('cold','Cool water mass','g',10,100,1,50),field('warm','Warm water temperature','°C',35,75,1,60),field('cool','Cool water temperature','°C',5,30,1,20),field('cup','Cup heat capacity','J/K',0,80,1,0)],
 [reading('temperature','Final temperature','°C'),reading('heat','Heat released by warm water','J',1),reading('cupHeat','Heat absorbed by cup','J',1)],
 'T = [mₕcTₕ + (m𝚌c + C)T𝚌] / [(mₕ + m𝚌)c + C]',
 'The cup begins at the cool water temperature. The mixture is insulated. Use c = 4.184 J/(g·K) and neglect evaporation. The liquid level assumes 1 g/mL.',
 ['Use equal masses with zero cup heat capacity.','Change the warm water mass and record the final temperature.','Repeat with a finite cup heat capacity and account for the heat absorbed.'],
 ref('5-2-calorimetry'),p=>{const temperature=(p.hot*heatCapacity*p.warm+(p.cold*heatCapacity+p.cup)*p.cool)/((p.hot+p.cold)*heatCapacity+p.cup);
 return {temperature,heat:p.hot*heatCapacity*(p.warm-temperature),cupHeat:p.cup*(temperature-p.cool)};}),
 section('precipitation','Silver chloride precipitation','Solubility equilibrium','Class XI',
 'Mix dilute silver nitrate and sodium chloride and determine the mass of solid at equilibrium.',
 'Graduated mixing beaker, precipitate inspection band and reagent delivery tips',
 [field('silver','Silver nitrate stock','mM',0,5,.01,1),field('chloride','Sodium chloride stock','mM',0,5,.01,1),field('volume','Chloride solution volume','mL',5,100,1,50)],
 [reading('solid','Solid AgCl','mg',4),reading('ag','Dissolved silver','µM',4),reading('cl','Dissolved chloride','µM',4)],
 'Q = [Ag⁺][Cl⁻]; at saturation [Ag⁺][Cl⁻] = 1.8 × 10⁻¹⁰',
 'The silver nitrate aliquot is 50 mL. Volumes add at 25 °C. Activities equal concentrations. Complex formation and kinetic delay are neglected. The white sediment layer is enlarged for visibility.',
 ['Hold both stock concentrations at 1 mM.','Vary the chloride volume through the equal-mole point.','Compare the two dissolved-ion concentrations and the mass of solid.'],
 ref('15-1-precipitation-and-dissolution'),p=>{const volume=(50+p.volume)/1000;
 const a=p.silver*.001*.05/volume,b=p.chloride*.001*(p.volume/1000)/volume;
 if(a*b<=silverChlorideKsp)return {solid:0,ag:a*1e6,cl:b*1e6};
 const diff=Math.abs(a-b),minor=2*silverChlorideKsp/(Math.sqrt(diff*diff+4*silverChlorideKsp)+diff);
 return {solid:(Math.min(a,b)-minor)*volume*143.32*1000,ag:1e6*(minor+Math.max(0,a-b)),cl:1e6*(minor+Math.max(0,b-a))};}),
 section('buffer','Acetate buffer pH','Ionic equilibrium','Class XI',
 'Compare measured model pH with the acid-to-salt ratio in an acetate buffer.',
 'pH meter, combination electrode and graduated mixing vessel',
 [field('acid','0.10 M acetic acid aliquot','mL',1,100,1,50),field('salt','0.10 M sodium acetate aliquot','mL',1,100,1,50)],
 [reading('ph','Equilibrium pH','',3),reading('acetate','Acetate concentration','mM',3),reading('acidLeft','Acetic acid concentration','mM',3)],
 'Kₐ = [H⁺][Ac⁻]/[HAc]; [H⁺] + [Na⁺] = [Ac⁻] + K𝑤/[H⁺]',
 'At 25 °C, use Kₐ = 1.8 × 10⁻⁵ and K𝑤 = 10⁻¹⁴. Volumes add and activity coefficients equal one. Charge and total acetate are conserved.',
 ['Start with equal volumes and compare pH with pKₐ.','Double the salt volume and record pH.','Compare with the effect of doubling the acid volume.'],
 ref('14-3-relative-strengths-of-acids-and-bases'),p=>{const sodium=.1*p.salt/(p.acid+p.salt);let low=1e-14,high=1;
 for(let i=0;i<64;i++){const h=(low+high)/2;if(h+sodium>.1*aceticKa/(aceticKa+h)+1e-14/h)high=h;else low=h;}
 const h=(low+high)/2,acetate=.1*aceticKa/(aceticKa+h);return {ph:-Math.log10(h),acetate:1000*acetate,acidLeft:1000*(.1-acetate)};}),
 section('kinetics','First-order reaction clock','Chemical kinetics','Class XII',
 'Follow the disappearance of a model dye and infer a rate constant from its optical signal.',
 'Sample cuvette, light source and optical detector',
 [field('initial','Initial dye concentration','µM',10,100,1,50),field('rate','First-order rate constant','s⁻¹',.005,.05,.001,.02),field('time','Elapsed time','s',0,180,1,35)],
 [reading('concentration','Dye remaining','µM',3),reading('absorbance','Absorbance','AU',4),reading('half','Half-life','s',2)],
 '[D] = [D]₀ exp(−kt); A = εl[D]; t½ = ln(2)/k',
 'An ideal model dye forms a colourless product irreversibly. The optical path is 1 cm. The nominal molar absorptivity is 10,000 L/(mol·cm). The selected rate constant is a teaching input.',
 ['Record the absorbance at zero time.','Advance time to one calculated half-life and compare the signal.','Repeat with another rate constant.'],
 ref('12-4-integrated-rate-laws'),p=>{const concentration=p.initial*Math.exp(-p.rate*p.time);
 return {concentration,absorbance:.01*concentration,half:Math.LN2/p.rate};}),
 section('carbon-dioxide','Carbon dioxide gas yield','Limiting reagents','Class X',
 'Predict gas displacement when bicarbonate reacts with aqueous acid.',
 'Reaction vessel, delivery line and graduated gas syringe',
 [field('bicarb','Sodium bicarbonate','mmol',0,2,.05,1),field('acid','Available acid equivalents','mmol',0,2,.05,1),field('temp','Gas temperature','°C',15,40,1,25),field('pressure','Gas pressure','kPa',90,110,.5,100)],
 [reading('yield','Carbon dioxide formed','mmol',3),reading('gasVolume','Dry gas displacement','mL',2),reading('left','Bicarbonate remaining','mmol',3)],
 'HCO₃⁻ + H⁺ → CO₂ + H₂O; V = nRT/P',
 'The model treats neutralization as complete and collects all carbon dioxide as dry ideal gas. It neglects dissolved CO₂, water vapour, gas leaks, dead volume and transient pressure changes.',
 ['Keep acid in excess and increase the amount of bicarbonate.','Switch the limiting reagent and record the gas displacement.','Change gas temperature at fixed pressure and reagent amounts.'],
 ref('9-3-stoichiometry-of-gaseous-substances-mixtures-and-reactions'),p=>{const yieldMmol=Math.min(p.bicarb,p.acid);
 return {yield:yieldMmol,gasVolume:yieldMmol*8.314462618*(273.15+p.temp)/p.pressure,left:p.bicarb-yieldMmol};}),
 section('osmosis','Osmotic pressure','Colligative properties','Class XII',
 'Balance the osmotic pressure of an ideal sucrose solution against pure water.',
 'Two-chamber osmometer, semipermeable divider and pressure transducer',
 [field('molarity','Sucrose concentration','mM',0,50,1,10),field('temp','Solution temperature','°C',5,45,1,25)],
 [reading('pressure','Balancing pressure','kPa',3),reading('head','Equivalent water head','m',3)],
 'Π = cRT; h = Π/(ρg)',
 'Sucrose is an ideal non-electrolyte. The divider passes only water. Use ρ = 1000 kg/m³ and g = 9.80665 m/s for the equivalent hydrostatic head. The apparatus displays balancing pressure at fixed volume.',
 ['Set the concentration to zero and record the baseline.','Double the concentration at fixed temperature.','Hold concentration fixed and compare the pressure at two temperatures.'],
 ref('11-4-colligative-properties'),p=>{const pressure=p.molarity*8.314462618*(p.temp+273.15)/1000;return {pressure,head:pressure/9.80665};})
];

const wall='#c6dbdc',water='#a5c5cc',steel='#668080',housing='#36524e';
function vessel(g,x,level,r=.47){
 const top=1.55;
 g.tube([x,.06,0],[x,.06+1.35*level,0],r-.018,water,.45,24);
 g.tube([x,.04,0],[x,top,0],r,wall,.10,24);
 g.ring(x,.04,0,r,steel);g.ring(x,top,0,r,steel);
 for(let i=1;i<=8;i++){const h=.06+i*1.35/8;g.line([x-.12,h,r],[x+(i%2?.03:.12),h,r],steel);}
}
function meter(g,label,x=1.1){
 g.block(x,.02,.02,.89,.57,.48,housing);g.block(x,.29,.27,.78,.23,.025,'#d0dec6');g.tag([x,.41,.31],label);
}
export function drawChemistry(g,id,p,r){
 if(id==='calorimetry'||id==='buffer'){
 const thermal=id==='calorimetry';vessel(g,-.35,(thermal?p.hot+p.cold:p.acid+p.salt)/200);
 if(thermal){g.tube([-.35,.02,0],[-.35,.41,0],.51,'#e9e6d8');g.ring(-.35,1.56,0,.50,'#777c73',3);}
 g.tube([-.22,.14,0],[-.22,1.89,0],.041,steel);g.tube([-.22,1.6,0],[-.22,1.94,0],.060,housing);
 g.line([-.22,1.94,0],[1.13,1.09,0],housing,2);g.line([1.13,1.09,0],[1.1,.57,0],housing,2);
 meter(g,thermal?r.temperature.toFixed(1)+' °C':'pH '+r.ph.toFixed(2));
 }else if(id==='precipitation'){
 vessel(g,0,(50+p.volume)/160,.56);
 if(r.solid>0)g.tube([0,.061,0],[0,.061+Math.min(.25,r.solid*.006),0],.52,'#f7f5e9',.93,24);
 for(const [x,label] of [[-.30,'AgNO₃'],[.30,'NaCl']]){g.tube([x,1.83,0],[x,2.29,0],.055,wall,.56);g.tube([x,1.70,0],[x,1.83,0],.024,steel);g.tag([x,2.44,0],label);}
 }else if(id==='kinetics'){
 g.block(0,.02,0,2.65,.22,.88,housing);
 g.block(-.98,.24,0,.60,.64,.62,'#71807a');g.block(.98,.24,0,.60,.64,.62,'#71807a');
 const sides=[[-.23,-.2],[.23,-.2],[.23,.2],[-.23,.2]];
 for(const [i,[x,z]] of sides.entries()){const [xx,zz]=sides[(i+1)%4];g.face([[x,.24,z],[xx,.24,zz],[xx,.99,zz],[x,.99,z]],wall,.18);g.face([[x,.25,z],[xx,.25,zz],[xx,.83,zz],[x,.83,z]],'#4366a0',1-10**(-r.absorbance));}
 g.line([-.67,.58,0],[-.23,.58,0],'#d09a49',3);g.line([.23,.58,0],[.67,.58,0],'#d09a49',3*10**(-r.absorbance));
 g.tag([.97,1,0],r.absorbance.toFixed(3)+' AU');
 }else if(id==='carbon-dioxide'){
 vessel(g,-.86,.33,.37);g.tube([-.86,1.54,0],[-.86,1.63,0],.38,housing);
 g.tube([-.86,1.63,0],[-.86,1.86,0],.026,steel);g.tube([-.86,1.86,0],[-.19,1.86,0],.026,steel);
 g.tube([-.19,1.86,0],[1.30,1.86,0],.18,wall,.20,24);
 const x=-.18+1.45*r.gasVolume/60;
 g.tube([x,1.86,0],[x+.055,1.86,0],.163,housing);
 g.tube([x+.055,1.86,0],[x+.62,1.86,0],.040,steel);
 for(let i=0;i<=6;i++){const pos=-.18+1.45*i/6;g.line([pos,1.89,.176],[pos,2.00,.12],steel);if(i%2===0)g.tag([pos,2.16,0],String(i*10));}
 g.tag([.53,2.40,0],'mL');
 }else if(id==='osmosis'){
 for(const [x,label] of [[-.5,'H₂O'],[.5,'Sucrose']]){vessel(g,x,.68,.39);g.tag([x,1.85,0],label);}
 g.tube([-.5,.37,0],[.5,.37,0],.12,wall,.35);g.block(0,.21,0,.045,.33,.37,'#af946d');
 g.tube([.5,.96,0],[.5,1.65,0],.032,steel);g.line([.5,1.65,0],[1.40,.57,0],steel,2);meter(g,r.pressure.toFixed(1)+' kPa',1.57);
 }else return false;
 return true;
}
