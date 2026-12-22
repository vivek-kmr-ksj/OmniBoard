import { workspaceId } from './workspace-id.js';
export const modules=['Inorganic chemistry','Organic chemistry','Electrochemistry']
export const vessels={
 'Beaker (100 mL)':['beaker',100],'Beaker (250 mL)':['beaker',250],'Beaker (1000 mL)':['beaker',1000],
 'Erlenmeyer flask':['flask',250],'Round-bottom flask':['round',100],'Test tube':['tube',20],
 'Graduated cylinder':['cylinder',100],'Separatory funnel':['funnel',100],'Reagent bottle':['bottle',250]
}
for(const [label,kind,sizes] of [
 ['Volumetric flask','volumetric',[50,100,250]],['Graduated cylinder','cylinder',[10,50,100]],
 ['Erlenmeyer flask','flask',[100,250]],['Test tube','tube',[10,25]],['Beaker','beaker',[50,500]],
 ['Measuring pipette','pipette',[5,10,25]],['Burette','burette',[25,50]],
 ['Wash bottle','wash',[250]],['Wide-mouth bottle','wide',[100,250]],['Watch glass','dish',[10]],
 ['Evaporating dish','dish',[50,100]],['Insulated beaker','insulated',[250]],['Waste cup','beaker',[500]]
]){
 for(const capacity of sizes)vessels[label+' ('+capacity+' mL)']=[kind,capacity]
}
export const bottomOutlet=v=>['funnel','burette','pipette'].includes(vessels[v.type]?.[0])
export const liquids={
 water:['Distilled water','#79c9e6'],saline:['1% salt solution','#82c5cf'],oil:['Vegetable oil','#ebc04c'],
 acid:['0.01 M acid (HCl)','#80c6db'],base:['0.01 M base (NaOH)','#80c6db']
}
export function vessel(type,x=45,y=59){
 if(!Object.hasOwn(vessels,type))throw Error('Unknown apparatus')
 return {id:workspaceId(),type,x,y,contents:{}}
}
export const volume=v=>Object.values(v.contents).reduce((n,x)=>n+x,0)
export function dispense(v,key,ml){
 if(!Object.hasOwn(liquids,key)||!Number.isFinite(ml)||ml<=0)throw Error('Enter a positive volume.')
 if(volume(v)+ml>vessels[v.type][1]+1e-8)throw Error('The vessel has insufficient capacity.')
 if(v.temperature!=null)v.temperature=(v.temperature*volume(v)+25*ml)/(volume(v)+ml)
 v.contents[key]=(v.contents[key]||0)+ml
}
export function addSalt(v,grams){
 const water=volume(v)-(v.contents.oil||0)
 if(!Number.isFinite(grams)||grams<=0||water<=0)throw Error('Add water and enter a positive salt mass.')
 if(((v.saltGrams||0)+(v.contents.saline||0)*.01+grams)/water>.05)throw Error('This dilute-solution model supports up to 5 g of salt per 100 mL.')
 v.saltGrams=(v.saltGrams||0)+grams
}
export function transfer(source,target,ml,fromRim=false){
 if(source===target||!Number.isFinite(ml)||ml<=0||ml>volume(source)+1e-8)throw Error('Choose a different vessel and an available volume.')
 if(volume(target)+ml>vessels[target.type][1]+1e-8)throw Error('The receiving vessel is too small.')
 if(source.temperature!=null||target.temperature!=null)target.temperature=((target.temperature??25)*volume(target)+(source.temperature??25)*ml)/(volume(target)+ml)
 const oil=source.contents.oil||0,aqueous=volume(source)-oil
 // A stopcock drains the bottom aqueous layer first. Pouring removes the top oil first.
 const drawOil=!fromRim&&bottomOutlet(source)?Math.max(0,ml-aqueous):Math.min(oil,ml)
 const saltMoved=aqueous>0?(source.saltGrams||0)*(ml-drawOil)/aqueous:0
 source.saltGrams=Math.max(0,(source.saltGrams||0)-saltMoved);target.saltGrams=(target.saltGrams||0)+saltMoved
 for(const [key,amount] of Object.entries(source.contents)){
  const moved=key==='oil'?drawOil:aqueous>0?(ml-drawOil)*amount/aqueous:0
  target.contents[key]=(target.contents[key]||0)+moved
  source.contents[key]=Math.max(0,amount-moved)
  if(source.contents[key]<1e-10)delete source.contents[key]
 }
}
export function readings(v){
 const total=volume(v),oil=v.contents.oil||0,water=total-oil
 const excess=water?((v.contents.acid||0)-(v.contents.base||0))*.01/water:0
 const ion=(Math.abs(excess)+Math.hypot(excess,2e-7))/2
 return {total,oil,water,pH:water>1e-8?(excess>=0?-Math.log10(ion):14+Math.log10(ion)):null,
   salt:water>1e-8?((v.contents.saline||0)*10+(v.saltGrams||0)*1000+Math.min(v.contents.acid||0,v.contents.base||0)*.01*58.44)/water:null}
}
export function cellVoltage(zinc,copper){
 if(!(zinc>0&&copper>0))throw Error('Ion concentrations must be positive.')
 return 1.10-.05916/2*Math.log10(zinc/copper)
}
export function newExperiment(module,template='Blank bench'){
 const s={id:workspaceId(),title:template==='Blank bench'?'Untitled experiment':template,module,items:[],observations:[],zoom:100,labels:true,cell:false,zinc:1,copper:1,bridge:true,annotations:[]}
 if(template==='Blank bench')return s
 if(module===modules[2]){s.cell=true;return s}
 const a=vessel(template==='Oil and water'?'Separatory funnel':'Beaker (100 mL)',30),b=vessel('Beaker (250 mL)',67)
 if(template==='Oil and water'){dispense(a,'water',45);dispense(a,'oil',25)}
 else if(template==='Neutralisation'){dispense(a,'acid',30);dispense(b,'base',30)}
 else{dispense(a,'saline',50);dispense(b,'water',50)}
 s.items.push(a,b);return s
}

// An open vessel of pure water at 1 atm: density 1 g/mL, heat capacity
// 4.184 J/(g K), latent heat 2257 J/g. Watts are power reaching the water.
export function heatWater(v,joules){
 if(!Number.isFinite(joules)||joules<0)throw Error('Invalid heat input.')
 if(!(v.contents.water>0)||Object.entries(v.contents).some(([k,n])=>k!=='water'&&n>1e-9)||(v.saltGrams||0)>0)throw Error('This heating model needs pure water.')
 const ml=v.contents.water,temp=v.temperature??25
 const sensible=Math.min(joules,Math.max(0,(100-temp)*ml*4.184))
 v.temperature=Math.min(100,temp+sensible/(ml*4.184))
 const lost=Math.min(ml,Math.max(0,joules-sensible)/2257)
 v.contents.water=ml-lost
 return lost
}
