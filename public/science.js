import {chemistryExperiments} from './chemistry.js';
import {engineeringExperiments} from './engineering.js';
import {schoolExperiments} from './school.js';
const open = 'https://openstax.org/books/';
const field = (key, label, unit, min, max, step, initial) => ({key, label, unit, min, max, step, initial});
const result = (key, label, unit, decimals = 2) => ({key, label, unit, decimals});

export const experiments = [
  ...chemistryExperiments,
  ...engineeringExperiments,
  ...schoolExperiments,
  {
    id: 'pendulum', title: 'Simple pendulum', subject: 'Physics', topic: 'Oscillations',
    description: 'Compare the time for one swing at different string lengths.',
    apparatus: 'Retort stand, light string and brass bob', level: 'Class XI',
    parameters: [field('length','Pivot to bob centre','m',0.2,1.4,0.01,1),field('gravity','Gravity','m/s²',1.62,15,0.01,9.81)],
    outputs: [result('period','Period','s',3), result('frequency','Frequency','Hz',3)],
    formula: 'T = 2π√(L/g)', assumption: 'The bob starts 8° from vertical. Air drag and the mass and stretch of the string are neglected.',
    steps: ['Set the pivot-to-centre length.','Release the bob and observe a full oscillation.','Record the period, change the length and compare.'],
    reference: open+'college-physics/pages/16-4-the-simple-pendulum',
    solve({length,gravity}) { const period = 2*Math.PI*Math.sqrt(length/gravity); return {period, frequency:1/period}; }
  },
  {
    id: 'ohm', title: 'Ohm’s law', subject: 'Electrical engineering', topic: 'DC circuits',
    description: 'Measure current as the supply voltage and resistance change.',
    apparatus: 'DC supply, resistor, connecting leads and series ammeter', level: 'Secondary / foundation',
    parameters: [field('voltage','Supply voltage','V',0,12,0.1,6),field('resistance','Resistance','Ω',10,200,1,100)],
    outputs: [result('current','Current','mA',1), result('power','Resistor power','W',3)],
    formula: 'I = V/R   ·   P = VI', assumption: 'The source and meter are ideal. Resistance stays constant as the resistor dissipates power.',
    steps: ['Set the resistance and start with zero supply voltage.','Increase the voltage in equal steps, recording the current each time.','Compare the slope of the current-versus-voltage graph at two resistances.'],
    reference: open+'college-physics-2e/pages/20-2-ohms-law-resistance-and-simple-circuits',
    solve({voltage,resistance}) { return {current:1000*voltage/resistance,power:voltage**2/resistance}; }
  },
  {
    id:'spring',title:'Spring extension',subject:'Physics',topic:'Elasticity',
    description:'Measure the static extension of a spring under load.',
    apparatus:'Stand, helical spring and hanging mass',level:'Class XI',
    parameters:[field('mass','Hanging mass','g',10,300,5,100),field('stiffness','Spring constant','N/m',10,50,1,20)],
    outputs:[result('extension','Extension','mm',2),result('force','Load','N',3)],
    formula:'x = mg/k',assumption:'The massless spring is linear throughout the selected range. The apparatus is shown at static equilibrium with g = 9.81 m/s².',
    steps:['Choose a spring constant.','Increase the hanging mass and record the equilibrium extension.','Calculate stiffness from the change in force divided by the change in extension.'],
    reference:open+'physics/pages/5-key-equations',
    solve({mass,stiffness}) { const force=mass*9.81/1000; return {extension:1000*force/stiffness,force}; }
  },
  {
    id:'dilution',title:'Solution dilution',subject:'Chemistry',topic:'Molarity',
    description:'Track how adding water changes a solution’s concentration.',
    apparatus:'Graduated vessel, stock dye solution and distilled water',level:'Secondary / foundation',
    parameters:[field('water','Water added','mL',0,150,5,50),field('stock','Stock concentration','mmol/L',1,10,0.5,5)],
    outputs:[result('concentration','Final concentration','mmol/L',3),result('volume','Total volume','mL',0)],
    formula:'C₂ = C₁V₁ / (V₁ + Vwater)',assumption:'Start with 50 mL of stock solution. Volumes are additive and mixing is complete. Colour indicates relative dilution qualitatively.',
    steps:['Choose the concentration of the 50 mL stock sample.','Add measured amounts of water.','Compare concentration before and after doubling the total volume.'],
    reference:open+'chemistry-2e/pages/3-3-molarity',
    solve({water,stock}) { return {concentration:stock*50/(50+water),volume:50+water}; }
  },
  {
    id:'titration',title:'Acid–base titration',subject:'Chemistry',topic:'Aqueous equilibrium',
    description:'Locate the equivalence point of a strong acid and strong base.',
    apparatus:'Burette, graduated beaker and pH meter',level:'Senior secondary / foundation',
    parameters:[field('base','NaOH delivered','mL',0,50,0.1,0),field('acid','HCl sample','mL',10,40,0.5,25)],
    outputs:[result('ph','pH','',3),result('volume','Mixture volume','mL',1)],
    formula:'D = (nHCl − nNaOH) / Vtotal   ·   [H⁺] − Kw/[H⁺] = D',
    assumption:'Both solutions are 0.100 mol/L at 25 °C. The model assumes full dissociation, ideal activities, additive volumes and Kw = 10⁻¹⁴.',
    steps:['Choose the starting volume of acid.','Deliver base in small increments and record pH.','Compare the volumes at the steepest rise and at pH 7.'],
    reference:open+'chemistry-2e/pages/14-7-acid-base-titrations',
    solve({base,acid}) {
      const d=0.1*(acid-base)/(acid+base), root=Math.hypot(d,2e-7);
      const hydrogen=d>=0?(d+root)/2:2e-14/(root-d);
      return {ph:-Math.log10(hydrogen),volume:base+acid};
    }
  },
  {
    id:'beam',title:'Beam deflection',subject:'Civil engineering',topic:'Elastic bending',
    description:'Read midspan deflection under a central point load.',
    apparatus:'Rectangular steel beam, two supports and central load',level:'Engineering foundation',
    parameters:[field('load','Central force','N',0,100,1,50),field('span','Support spacing','m',0.4,1,0.01,0.8)],
    outputs:[result('deflection','Midspan deflection','mm',3),result('reaction','Reaction per support','N',1)],
    formula:'δ = PL³/(48EI)   ·   I = bh³/12',assumption:'Simply supported 25 × 10 mm rectangular steel section, E = 200 GPa. Linear elastic small-deflection bending. Scene vertical deflection is magnified 12×.',
    steps:['Set the distance between the supports.','Record midspan deflection for several central loads.','Hold the load constant and investigate the cubic effect of span.'],
    reference:'https://eng.libretexts.org/Bookshelves/Mechanical_Engineering/Strength_of_Materials/16%3A_Appendices/16.02%3A_Slope_and_Deflection_Tables',
    solve({load,span}) { const inertia=0.025*0.010**3/12; return {deflection:1000*load*span**3/(48*200e9*inertia),reaction:load/2}; }
  },
  {
    id:'lever',title:'Lever equilibrium',subject:'Mechanical engineering',topic:'Moments',
    description:'Find the counterforce that balances a load about a pivot.',
    apparatus:'Pivoted balance arm, weight and counterforce hanger',level:'Engineering foundation',
    parameters:[field('distance','Load arm','cm',5,40,1,20),field('force','Downward load','N',1,20,0.5,10)],
    outputs:[result('counterforce','Balancing force','N',2),result('moment','Load moment','N·m',2)],
    formula:'Fload × rload = Fbalance × 0.25 m',assumption:'The horizontal arm is massless with a frictionless pivot. The calculated counterforce acts downwards at 25 cm on the opposite side.',
    steps:['Select a load and position it along the arm.','Record the balancing force.','Double the load arm and compare the two moments.'],
    reference:open+'college-physics-2e/pages/9-2-the-second-condition-for-equilibrium',
    solve({distance,force}) { const moment=distance*force/100; return {counterforce:moment/0.25,moment}; }
  },
  {
    id:'gas',title:'Gas compression',subject:'Physics',topic:'Thermodynamics',level:'Class XI',
    description:'Move a piston and read the pressure of a sealed gas sample.',
    apparatus:'Graduated gas cylinder, movable piston and pressure gauge',
    parameters:[field('volume','Cylinder volume','mL',20,100,1,50),field('temperature','Bath temperature','K',270,350,1,300)],
    outputs:[result('pressure','Absolute pressure','kPa',2),result('inverse','Inverse volume','mL⁻¹',4)],
    formula:'P = nRT/V',assumption:'A sealed sample contains 2.000 mmol of ideal gas. Each setting describes thermal equilibrium. Hold the bath temperature constant when checking Boyle’s law.',
    steps:['Set one bath temperature.','Move the piston through several volumes and record the pressure.','Multiply pressure by volume for each row.'],
    reference:open+'chemistry/pages/9-2-relating-pressure-volume-amount-and-temperature-the-ideal-gas-law',
    solve({volume,temperature}){return {pressure:2*8.31446261815324*temperature/volume,inverse:1/volume};}
  },
  {
    id:'lens',title:'Convex lens bench',subject:'Physics',topic:'Geometrical optics',level:'Class XII',
    description:'Move an object along an optical rail and locate its real image.',
    apparatus:'Optical rail, illuminated arrow, converging lens and screen',
    parameters:[field('distance','Object distance','cm',21,60,1,40),field('focal','Focal length','cm',5,15,0.5,10)],
    outputs:[result('image','Image distance','cm',2),result('magnification','Signed magnification','×',3)],
    formula:'1/f = 1/u + 1/v   ·   m = −v/u',assumption:'An ideal thin converging lens forms a real, inverted paraxial image. Distances are positive physical distances from the lens. The screen tracks the image.',
    steps:['Select a focal length and object distance.','Trace the parallel and central rays to their intersection.','Record several distance pairs and use their reciprocals to recover the focal length.'],
    reference:open+'college-physics-2e/pages/25-6-image-formation-by-lenses',
    solve({distance,focal}){const image=focal*distance/(distance-focal);return {image,magnification:-image/distance};}
  },
  {
    id:'cell',title:'Cell surface and volume',subject:'Biology',topic:'Cell size',level:'Secondary / foundation',
    description:'Explore how subdividing a fixed volume changes the exposed cell surface.',
    apparatus:'Magnified three-dimensional cubic cell models',
    parameters:[field('edge','Original edge','µm',10,40,1,20),field('divisions','Cells per edge','',1,4,1,1)],
    outputs:[result('ratio','Surface-to-volume ratio','µm⁻¹',3),result('surface','Total surface area','µm²',0),result('volume','Total volume','µm³',0)],
    formula:'A = 6nL²   ·   V = L³   ·   A/V = 6n/L',assumption:'The original cube is divided into n³ independent cubic cells. Gaps in the view separate the cells for inspection. All six faces of each cell are exposed.',
    steps:['Record the area and volume of one cell.','Keep the original edge fixed and subdivide it.','Compare total volume and exposed area across the readings.'],
    reference:open+'biology-ap-courses/pages/4-2-prokaryotic-cells',
    solve({edge,divisions}){return {ratio:6*divisions/edge,surface:6*divisions*edge**2,volume:edge**3};}
  },
  {
    id:'orbit',title:'Orbital periods',subject:'Astronomy',topic:'Kepler’s third law',level:'Senior secondary / foundation',
    description:'Compare the periods of circular orbits around a Sun-mass star.',
    apparatus:'Orbital plane model with star, planet and heliocentric radius',
    parameters:[field('radius','Orbit radius','AU',0.3,2,0.1,1),field('day','Elapsed time','d',0,730,1,0)],
    outputs:[result('period','Orbital period','yr',3),result('angle','Orbital phase','°',2)],
    formula:'T² = a³   ·   θ = 360° × (t/T mod 1)',assumption:'A negligible-mass planet travels in a circular orbit around one solar mass. One reference year is 365.25 days. Body sizes are enlarged for visibility.',
    steps:['Choose the orbit radius.','Advance elapsed time and inspect the orbital phase.','Compare T² with the cube of the chosen radius.'],
    reference:'https://science.nasa.gov/solar-system/orbits-and-keplers-laws/',
    solve({radius,day}){const period=radius**1.5;return {period,angle:360*((day/(365.25*period))%1)};}
  }
];

export const defaults = experiment => Object.fromEntries(experiment.parameters.map(p=>[p.key,p.initial]));
export function validParameters(experiment, values) {
  return !!values && experiment.parameters.every(p=>typeof values[p.key]==='number' && Number.isFinite(values[p.key]) && values[p.key]>=p.min && values[p.key]<=p.max);
}
