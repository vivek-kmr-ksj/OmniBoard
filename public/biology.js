// Local teaching models. All values describe the selected idealized system.
const plantText='https://openstax.org/books/biology-2e/pages/30-5-transport-of-water-and-solutes-in-plants';
const field=(key,label,unit,min,max,step,initial)=>({key,label,unit,min,max,step,initial});
const output=(key,label,unit,decimals)=>({key,label,unit,decimals});
const genotype=copies=>['yy','Yy','YY'][Math.round(copies)];
export const biologyExperiments=[
 {id:'pea-inheritance',title:'Pea seed colour inheritance',level:'Class X',subject:'Biology',topic:'Mendelian genetics',
 description:'Choose two parental genotypes and trace all four possible gamete pairings.',apparatus:'Pea trait board with four equally likely offspring positions',
 parameters:[field('a','Parent A dominant allele copies','copies',0,2,1,1),field('b','Parent B dominant allele copies','copies',0,2,1,1)],
 outputs:[output('YY','YY genotype','%',0),output('Yy','Yy genotype','%',0),output('yy','yy genotype','%',0),output('yellow','Yellow phenotype','%',0)],
 formula:'p = copies in A/2; q = copies in B/2; P(YY) = pq; P(yy) = (1−p)(1−q); P(Yy) = p(1−q) + q(1−p)',
 assumption:'A single diploid locus shows complete dominance of yellow Y over green y. Gametes segregate equally and fertilize independently. Each tile represents a possible pairing, rather than a measured offspring count.',
 steps:['Set both parents to one dominant copy (Yy).','Identify which tile gives the recessive phenotype.','Cross a heterozygote with a recessive parent and compare the probabilities.'],
 reference:'https://openstax.org/books/concepts-biology/pages/8-2-laws-of-inheritance',
 solve({a,b}){const p=a/2,q=b/2,YY=100*p*q,yy=100*(1-p)*(1-q);return {YY,Yy:100-YY-yy,yy,yellow:100-yy};}},
 {id:'microscope-field',title:'Microscope field calibration',level:'Class IX',subject:'Biology',topic:'Microscopy',
 description:'Use a stage scale to determine the visible diameter at different objective powers.',apparatus:'Magnified field stop with stage micrometer divisions and optical axis',
 parameters:[field('objective','Zoom objective magnification','×',4,40,1,10),field('fieldNumber','Eyepiece field number','mm',14,24,1,18),field('ocular','Eyepiece magnification','×',5,15,1,10)],
 outputs:[output('total','Total magnification','×',0),output('diameter','Specimen field diameter','mm',3),output('area','Visible field area','mm²',3)],
 formula:'Mtotal = Mobjective × Meyepiece; d = FN/Mobjective; A = πd²/4',
 assumption:'Continuous zoom, a circular field and a unit intermediate magnification factor. The eyepiece field number is independently adjustable. The inset gives the predicted view of a marked calibration scale.',
 steps:['Set the field number to 18 mm and objective to 10×.','Read the distance across the field in specimen coordinates.','Double objective power and compare diameter and area.'],
 reference:'https://www.microscopyu.com/microscopy-basics/field-of-view',
 solve({objective,fieldNumber,ocular}){const diameter=fieldNumber/objective;return {total:objective*ocular,diameter,area:Math.PI*(diameter/2)**2};}},
 {id:'transpiration-balance',title:'Leaf water loss on a balance',level:'Class XI',subject:'Biology',topic:'Plant water balance',
 description:'Estimate water loss for a known leaf area under a specified steady transpiration flux.',apparatus:'Sealed plant pot, weighing pan and mass display',
 parameters:[field('area','Total transpiring area','cm²',50,300,5,150),field('flux','Specified water flux','mmol/m²/s',.2,4,.1,2),field('time','Elapsed time','min',0,90,1,30)],
 outputs:[output('rate','Mass loss rate','g/h',3),output('lost','Water lost','g',3),output('remaining','Balance reading','g',3)],
 formula:'n = JAt; Δm = nM; balance = 500 g − Δm',
 assumption:'Initial total mass 500 g, sealed soil surface and no water added. Constant water flux is an experimental input. Short-term mass change is attributed entirely to water vapour; 1 mol water is 18.01528 g.',
 steps:['Record the starting mass at time zero.','Keep area and flux fixed and record the mass every ten minutes.','Find the slope and predict how doubling the transpiring area changes it.'],
 reference:plantText,solve({area,flux,time}){const rate=flux*area/1e4/1000*18.01528*3600,lost=rate*time/60;return {rate,lost,remaining:500-lost};}},
 {id:'membrane-osmosis',title:'Water potential across a membrane',level:'Class XI',subject:'Biology',topic:'Osmosis',
 description:'Balance the concentration difference across a model membrane with applied pressure.',apparatus:'Two solution chambers, semipermeable divider and direction indicator',
 parameters:[field('left','Left sucrose concentration','mol/L',0,.15,.005,.05),field('right','Right sucrose concentration','mol/L',0,.15,.005,.1),field('pressure','Pressure applied to right chamber','MPa',0,.5,.005,0),field('temperature','Solution temperature','°C',10,35,1,25)],
 outputs:[output('leftPotential','Left water potential','MPa',4),output('rightPotential','Right water potential','MPa',4),output('driving','Driving difference, left minus right','MPa',4)],
 formula:'Ψ = P − CRT; ΔΨ = Ψleft − Ψright; R = 0.00831446 MPa·L/(mol·K)',
 assumption:'Dilute ideal aqueous sucrose, equal initial chamber heights, impermeant solute and uniform temperature. The sign gives the initial net water-flow direction. Transport rate needs a membrane permeability coefficient.',
 steps:['Apply zero pressure and compare equal concentrations.','Increase the concentration on the right and observe the indicated flow direction.','Increase right-side pressure until the driving difference changes sign.'],
 reference:plantText,solve({left,right,pressure,temperature}){const rt=.008314462618*(temperature+273.15),leftPotential=-left*rt,rightPotential=pressure-right*rt;return {leftPotential,rightPotential,driving:leftPotential-rightPotential};}}
];
const steel='#788e92',green='#558358',brass='#c7a458',ink='#344c48';
function peas(g,p){
 const A=genotype(p.a),B=genotype(p.b);
 for(let i=0;i<2;i++)for(let j=0;j<2;j++){
  const x=(j-.5)*.92,y=.68+(1-i)*.84,alleles=[A[i],B[j]].sort().join('');
  g.block(x,y-.28,-.05,.82,.65,.08,'#e0d4b6');g.ball([x,y+.13,.05],.135,alleles==='yy'?green:brass);
  g.tag([x,y-.12,.12],alleles);
  if(i===0)g.tag([x,2.12,0],B[j]);if(j===0)g.tag([-.99,y+.03,0],A[i]);
 }g.tag([0,2.47,0],A+' × '+B);
}
function microscope(g,p,r){
 const cx=0,y=1.18,rad=.88;
 // The calibration disc faces the viewer. The centred scale changes with
 // specimen diameter; every five short divisions make a whole millimetre.
 const disk=Array.from({length:64},(_,j)=>[cx+rad*Math.cos(j*Math.PI/32),y+rad*Math.sin(j*Math.PI/32),0]);
 g.face(disk,'#d4d9b7');disk.forEach((a,j)=>g.line(a,disk[(j+1)%64],steel,2));
 const step=r.diameter<1?.05:.1,perMm=2*rad/r.diameter;
 for(let n=-Math.floor(r.diameter/(2*step));n<=Math.floor(r.diameter/(2*step));n++){
  const x=n*step*perMm,margin=Math.sqrt(Math.max(0,rad*rad-x*x)),tick=Math.min(margin,n%5===0?.15:.065);
  g.line([x,y,.01],[x,y+tick,.01],ink,1.4);
 }
 g.line([-rad,y,.01],[rad,y,.01],ink,1);g.tag([0,.13,0],'Division '+step+' mm');
 g.tag([0,2.34,0],p.objective+'× objective');
}
function plant(g,p,r){
 g.block(0,.05,0,1.45,.30,.95,steel);g.block(0,.13,.49,.87,.12,.035,'#dce4c0');g.tag([0,.19,.54],r.remaining.toFixed(3)+' g');
 g.tube([0,.35,0],[0,.39,0],.47,ink);g.tube([0,.39,0],[0,.84,0],.30,'#a06f50');g.ring(0,.85,0,.31,ink);
 g.tube([0,.84,0],[0,2.02,0],.023,green);
 const scale=Math.sqrt(p.area/150);
 for(let n=0;n<6;n++){const side=n%2?1:-1,y=.97+n*.15,length=.36*scale;
 const a=[0,y,0],tip=[side*length,y+.24*scale,0],mid=(y+tip[1])/2;
 g.face([a,[side*length*.48,mid-.07*scale,.04],tip,[side*length*.48,mid+.13*scale,.02]],green);
 g.line(a,tip,'#789669');}
}
function membrane(g,p,r){
 for(const [x,con] of [[-.47,p.left],[.47,p.right]]){
 g.block(x,.28,0,.9,.1,.54,steel);g.tube([x,.40,0],[x,1.15,0],.37,'#9bbfc0',.46,24);
 g.tube([x,.4,0],[x,1.4,0],.39,'#b2c5c6',.15,24);g.ring(x,1.4,0,.39,steel);
 g.tag([x,1.64,0],con.toFixed(3)+' M');
 }
 g.tube([-.45,.53,0],[.45,.53,0],.1,'#70949b');
 g.block(0,.38,0,.04,.34,.32,'#bba076');g.tag([0,.10,0],'Selective membrane');
 if(Math.abs(r.driving)>1e-10){const sign=Math.sign(r.driving),end=.29*sign;
 g.line([-end,2.02,0],[end,2.02,0],ink,3);
 for(const dy of [-.09,.09])g.line([end,2.02,0],[end-.10*sign,2.02+dy,0],ink,2);
 }else g.tag([0,2.02,0],'Equilibrium');
}
const scenes={'pea-inheritance':peas,'microscope-field':microscope,'transpiration-balance':plant,'membrane-osmosis':membrane};
export function drawBiology(g,id,p,r){if(!Object.hasOwn(scenes,id))return false;scenes[id](g,p,r);return true;}
