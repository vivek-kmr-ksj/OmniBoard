// Each station has its own model and controls. Values shown are idealised classroom estimates.
import {readings} from './chem-bench-model.js'
const titrationPH=({acid,base})=>readings({contents:{acid,base}}).pH
export const stations={
 titration:{
  title:'Strong acid–base titration',module:0,art:'beaker',
  description:'Add 0.01 M sodium hydroxide to 0.01 M hydrochloric acid. At 25 °C, equal volumes reach equivalence. The colour represents an approximate universal indicator.',
  fields:[['acid','Initial acid volume (mL)',1,50,.1,25],['base','Base delivered (mL)',0,60,.1,0]],
  solve:v=>[['pH',titrationPH(v),''],['Equivalence volume',v.acid,'mL'],['Salt formed',Math.min(v.acid,v.base)*.01,'mmol']]
 },
 fizz:{
  title:'Effervescence in an open beaker',module:0,art:'beaker',
  description:'Acetic acid reacts with bicarbonate to release CO₂. The maximum gas yield follows the limiting reactant at 25 °C and 1 atm. The animation illustrates bubbling; it does not predict reaction time.',
  fields:[['acid','Acetic acid (mmol)',0,5,.1,2],['bicarbonate','Bicarbonate (mmol)',0,5,.1,1]],
  solve:({acid,bicarbonate})=>{const n=Math.min(acid,bicarbonate);return [['CO₂ formed',n,'mmol'],['Ideal gas yield',n*24.47,'mL'],['Excess bicarbonate',bicarbonate-n,'mmol']]}
 },
 chromatogram:{
  title:'Paper chromatography',module:1,art:'tube',
  description:'Two reference dyes travel with a solvent front. This model uses fixed Rf values for a single paper and solvent pair.',
  fields:[['front','Solvent front (cm)',0,10,0.1,6]],
  solve:({front})=>[['Solvent front',front,'cm'],['Blue dye',front*.68,'cm'],['Yellow dye',front*.35,'cm']]
 },
 distribution:{
  title:'Partition between two layers',module:1,art:'funnel',
  description:'An ideal neutral tracer distributes between two immiscible phases at equilibrium. K is the organic-to-aqueous concentration ratio.',
  fields:[['mass','Tracer mass (mg)',0,100,1,30],['aq','Aqueous phase (mL)',1,100,1,50],['org','Organic phase (mL)',1,100,1,25],['k','Partition coefficient',.1,10,.1,2]],
  solve:({mass,aq,org,k})=>{const ca=mass/(aq+k*org);return [['Aqueous tracer',ca*aq,'mg'],['Organic tracer',ca*k*org,'mg'],['Aqueous concentration',ca,'mg/mL']]}
 },
 plating:{
  title:'Copper electrode mass change',module:2,art:'cell',
  description:'Ideal Cu²⁺ deposition at 100% current efficiency. Two electrons transfer per copper atom.',
  fields:[['current','Current (A)',0,2,.05,.5],['time','Elapsed time (s)',0,600,5,120]],
  solve:({current,time})=>{const charge=current*time;return [['Charge',charge,'C'],['Copper deposited',charge*63.546/192970*1000,'mg']]}
 },
 absorbance:{
  title:'Colorimetry calibration',module:0,art:'cylinder',
  description:'An ideal dye follows Beer–Lambert behaviour at one wavelength. The model uses a molar absorptivity of 1000 L mol⁻¹ cm⁻¹.',
  fields:[['concentration','Dye concentration (mmol/L)',0,1,.01,.25],['path','Optical path (cm)',.1,2,.1,1]],
  solve:({concentration,path})=>{const a=concentration*path;return [['Absorbance',a,'AU'],['Transmittance',100*10**(-a),'%']]}
 },
 calorimetry:{
  title:'Mixing warm and cool water',module:0,art:'beaker',
  description:'Water reaches thermal equilibrium in an insulated vessel. Density and specific heat are treated as constant.',
  fields:[['v1','Warm water (mL)',1,200,1,50],['t1','First temperature (°C)',5,80,1,50],['v2','Cool water (mL)',1,200,1,50],['t2','Second temperature (°C)',5,80,1,20]],
  solve:({v1,t1,v2,t2})=>{const t=(v1*t1+v2*t2)/(v1+v2);return [['Final temperature',t,'°C'],['Final volume',v1+v2,'mL'],['Heat gained by second sample',v2*4.184*(t-t2),'J']]}
 }
}
export function makeStation(key){return {key,values:Object.fromEntries(stations[key].fields.map(([name,,,,,value])=>[name,value]))}}
export const stationReading=st=>stations[st.key].solve(st.values).map(([label,v,unit])=>label+' '+Number(v.toFixed(3))+' '+unit).join(' · ')
export function stationArt(st){
 const {key,values:v}=st
 let art
 if(key==='titration'){
  const ph=titrationPH(v),colour=ph<4?'#f07857':ph<6?'#e1b747':ph<=8?'#70b574':ph<10?'#528ec7':'#8c70be';
  const top=96-60*(v.acid+v.base)/110;
  art='<path d="M78 20v79h86V20" fill="none" stroke="#c7dce1" stroke-width="3"/><rect x="80" y="'+top+'" width="82" height="'+(97-top)+'" fill="'+colour+'"/><path d="M119 2v16l4 6 4-6V2" fill="#98bdca"/>';
 }else if(key==='fizz'){
  const count=Math.ceil(Math.min(v.acid,v.bicarbonate)*6)
  art='<path d="M77 24v78h86V24" fill="#81b9ca" fill-opacity=".22" stroke="#cadce3" stroke-width="2"/><rect x="79" y="57" width="82" height="43" fill="#65abc0" opacity=".7"/>'
  for(let i=0;i<count;i++){const cx=87+(i*17)%66;art+='<circle class="chem-fizz-bubble" style="animation-delay:-'+((i*.38)%2)+'s" cx="'+cx+'" cy="96" r="'+(1.7+i%3*.6)+'" fill="#c9f3ff" stroke="#effaff" stroke-width=".6"/>'}
 }else if(key==='chromatogram'){
  const rise=v.front*8
  art='<rect x="85" y="5" width="70" height="104" fill="#f6eed4"/><path d="M85 98h70" stroke="#5a6767"/><path d="M85 '+(98-rise)+'h70" stroke="#4bb6bc" stroke-dasharray="4 2"/><ellipse cx="120" cy="'+(98-rise*.68)+'" rx="9" ry="4" fill="#318bc5"/><ellipse cx="120" cy="'+(98-rise*.35)+'" rx="9" ry="4" fill="#d2aa35"/>'
 }else if(key==='distribution'){
  const boundary=101-78*v.aq/(v.aq+v.org)
  art='<rect x="75" y="22" width="90" height="'+(boundary-22)+'" fill="#bd9952"/><rect x="75" y="'+boundary+'" width="90" height="'+(101-boundary)+'" fill="#5b9eb2"/><path d="M74 15v88h92V15" fill="none" stroke="#d8e8ed" stroke-width="3"/>'
 }else if(key==='plating'){art='<path d="M50 45v56h140V45" fill="#62afba" stroke="#d6e3e8"/><path d="M75 80V15h90v65" fill="none" stroke="#bcc6ce" stroke-width="3"/><rect x="69" y="43" width="12" height="52" fill="#bc8060"/><rect x="159" y="43" width="'+(5+v.current*v.time*.012)+'" height="52" fill="#ce9675"/>'}
 else if(key==='absorbance'){const t=10**(-v.concentration*v.path);art='<rect x="87" y="15" width="60" height="85" fill="#3963b0" fill-opacity="'+(.2+.7*(1-t))+'" stroke="#d1e5e9"/><path d="M15 59h73" stroke="#f8bc63" stroke-width="7"/><path d="M147 59h63" stroke="#f8bc63" stroke-width="7" opacity="'+t+'"/>'}
 else{const t=(v.v1*v.t1+v.v2*v.t2)/(v.v1+v.v2);art='<path d="M69 24v78h102V24" fill="#5c9fb7" stroke="#c6dfe6"/><path d="M121 7v75" stroke="#eaf2ed" stroke-width="8"/><path d="M121 84V'+(84-t*.8)+'" stroke="#d56e42" stroke-width="4"/>'}
 return '<svg viewBox="0 0 240 120" aria-hidden="true">'+art+'</svg>'
}
