// Local HTML5 activities covering the same topic as a legacy lesson.
export const relatedActivities={
 'sugar-and-salt-solutions':'concentration',
 'reactions-and-rates':'reactants-products-and-leftovers',
 'soluble-salts':'molarity',
 'reversible-reactions':'reactants-products-and-leftovers',

 'gene-expression-basics':'gene-expression-essentials','membrane-channels':'membrane-transport',
 'capacitor-lab':'capacitor-lab-basics','forces-and-motion':'forces-and-motion-basics',
 'hydrogen-atom':'models-of-the-hydrogen-atom','bound-states':'quantum-bound-states',
 'covalent-bonds':'double-wells-and-covalent-bonds','photoelectric':'photoelectric-effect',
 fourier:'fourier-making-waves','balloons-and-buoyancy':'buoyancy',faraday:'faradays-electromagnetic-lab',
 'forces-1d':'forces-and-motion-basics',balloons:'balloons-and-static-electricity',
 'battery-resistor-circuit':'circuit-construction-kit-dc','battery-voltage':'circuit-construction-kit-dc',
 efield:'charges-and-fields','electric-hockey':'charges-and-fields',greenhouse:'greenhouse-effect',
 microwaves:'molecules-and-light',semiconductor:'band-structure',travoltage:'john-travoltage',
 sound:'waves-intro'
};
// Quantitative classroom activities. Slider ranges and model assumptions are shown to students.
const model=(formula,inputs,label,unit,measure)=>({formula,inputs,output:[label,unit],measure});
const time=['Time','s',0,10,.1,2],speed=['Speed','m/s',0,10,.1,2];
const incline=model('F = mg sin θ along a frictionless incline.',[['Angle','°',0,90,1,30],['Mass','kg',.1,20,.1,2]],'Downslope force','N',(a,m)=>m*9.81*Math.sin(a*Math.PI/180));
const motion=model('x = vt cos θ for motion at constant velocity from the origin.',[time,speed,['Heading','°',0,90,1,30]],'Horizontal position','m',(t,v,a)=>t*v*Math.cos(a*Math.PI/180));
export const browserMeasurements={
 'plate-tectonics':model('Separation at a constant spreading rate.',[['Time','million years',0,100,1,10],['Full spreading rate','cm/year',1,15,.1,5]],'Separation','km',(t,v)=>10*t*v),
 'fluid-pressure-and-flow':model('Q = Av for steady incompressible flow.',[['Pipe area','cm²',1,50,1,5],speed],'Volume flow','L/s',(a,v)=>.1*a*v),
 'ramp-forces-and-motion':incline,'the-ramp':incline,'motion-2d':motion,'ladybug-motion-2d':motion,'maze-game':motion,
 'gene-machine-lac-operon':model('Illustrative single-site repressor binding at equilibrium. Increasing free active repressor reduces the unbound operator fraction.',[['Active repressor','nM',0,100,1,10],['Dissociation constant','nM',1,30,1,10]],'Unbound operators','%',(r,k)=>100*k/(k+r)),
 'eating-and-exercise':model('Energy expended during a session at constant power.',[['Duration','min',0,120,1,30],['Metabolic power','W',50,800,10,300]],'Energy expended','kcal',(t,p)=>60*t*p/4184),
 glaciers:model('Net annual accumulation at a fixed location. Negative balance indicates thinning.',[['Accumulation','m water equivalent/year',0,5,.1,2],['Ablation','m water equivalent/year',0,5,.1,1]],'Mass balance','m w.e./year',(a,b)=>a-b),
 torque:model('τ = rF for force perpendicular to the lever.',[['Lever arm','m',0,3,.01,.5],['Force','N',0,100,1,20]],'Torque','N·m',(r,f)=>r*f),
 'molecular-motors':model('Forward distance for an ideal motor with fixed step length and no backsteps.',[['Steps','',0,100,1,10],['Step length','nm',1,20,1,8]],'Travel','nm',(n,l)=>n*l),
 'stretching-dna':model('Worm-like chain approximation for the force on a DNA strand at room temperature.',[['Fraction of contour length','',.01,.9,.01,.5],['Persistence length','nm',30,70,1,50]],'Tension','pN',(x,l)=>4.11/l*(1/(4*(1-x)**2)-.25+x)),
 'optical-tweezers':model('Restoring force magnitude near the centre of a harmonic trap.',[['Displacement','nm',0,100,1,20],['Trap stiffness','pN/nm',.01,.2,.01,.05]],'Force magnitude','pN',(x,k)=>x*k),
 rotation:model('θ = ωt for constant angular velocity.',[time,['Angular speed','rad/s',0,10,.1,2]],'Angle swept','rad',(t,w)=>t*w),
 mri:model('Hydrogen Larmor frequency in a uniform magnetic field.',[['Field strength','T',0,7,.1,1.5]],'Frequency','MHz',b=>42.58*b),
 'davisson-germer':model('Electron de Broglie wavelength after acceleration from rest (nonrelativistic).',[['Accelerating voltage','V',1,200,1,54]],'Wavelength','nm',v=>1.226/Math.sqrt(v)),
 'quantum-tunneling':model('Exponential attenuation factor for an electron in a rectangular barrier, excluding interface effects.',[['Barrier width','nm',.01,2,.01,.3],['Barrier energy above electron','eV',.1,5,.1,1]],'Attenuation factor','', (w,e)=>Math.exp(-10.25*w*Math.sqrt(e))),
 'discharge-lamps':model('Wavelength emitted in an isolated atomic transition.',[['Energy gap','eV',1,8,.1,2]],'Wavelength','nm',e=>1239.84/e),
 'optical-quantum-control':model('Two equal coherent fields at one point. Vary relative phase to change interference.',[['Phase difference','°',0,360,1,90]],'Relative intensity','%',a=>50*(1+Math.cos(a*Math.PI/180))),
 'signal-circuit':model('Signal travel time in a uniform transmission line.',[['Wire length','m',0,1000,1,100],['Propagation speed','million m/s',100,300,1,200]],'Delay','ns',(l,v)=>1000*l/v),
 conductivity:model('Conductance of a uniform sample, G = σA/L.',[['Conductivity','S/m',0,100,1,10],['Area','cm²',1,10,1,2],['Length','cm',1,20,1,5]],'Conductance','mS',(s,a,l)=>10*s*a/l),
 lasers:model('Allowed longitudinal frequencies of an ideal empty two-mirror cavity.',[['Cavity length','cm',1,100,1,30],['Mode number','',1,10,1,2]],'Mode frequency','GHz',(l,n)=>14.9896*n/l),
 'moving-man':model('Position from rest at the origin under constant acceleration.',[time,['Acceleration','m/s²',0,8,.1,2]],'Position','m',(t,a)=>.5*a*t*t),
 'radio-waves':model('Vacuum wavelength λ = c/f.',[['Frequency','MHz',1,200,1,100]],'Wavelength','m',f=>299.792458/f)
};
