import test from 'node:test';
import assert from 'node:assert/strict';
import {chemistryExperiments,drawChemistry} from '../public/chemistry.js';
const model=id=>chemistryExperiments.find(e=>e.id===id);
const close=(a,b,tolerance)=>assert.ok(Math.abs(a-b)<=tolerance,`${a} versus ${b} ± ${tolerance}`);
test('calorimeter returns the midpoint for equal samples and conserves heat with a finite cup',()=>{
 const p={hot:50,cold:50,warm:60,cool:20,cup:0};
 close(model('calorimetry').solve(p).temperature,40,1e-12);
 p.cup=42;const r=model('calorimetry').solve(p);
 close(r.heat,50*4.184*(r.temperature-20)+r.cupHeat,1e-10);
});
test('silver chloride obeys mass balance, saturation and the no-solid threshold',()=>{
 const solve=model('precipitation').solve;
 for(const [silver,chloride,volume] of [[1,1,50],[5,.01,5],[.01,5,100]]){
 const r=solve({silver,chloride,volume}),V=(50+volume)/1000;
 close(r.ag*r.cl*1e-12,1.8e-10,1e-21);
 close(r.ag*1e-6*V+r.solid/143320,silver*.001*.05,1e-13);
 close(r.cl*1e-6*V+r.solid/143320,chloride*.001*volume/1000,1e-13);
 }
 assert.equal(solve({silver:.01,chloride:.01,volume:50}).solid,0);
});
test('acetate equilibrium conserves total acetate and satisfies electroneutrality',()=>{
 for(const [acid,salt] of [[50,50],[100,1],[1,100]]){
 const r=model('buffer').solve({acid,salt}),h=10**(-r.ph);
 close(r.acetate+r.acidLeft,100,1e-10);
 close(h+.1*salt/(acid+salt),r.acetate/1000+1e-14/h,1e-12);
 close(h*r.acetate/r.acidLeft,1.8e-5,1e-13);
 }
});
test('optical kinetics halves the signal at one half-life',()=>{
 const solve=model('kinetics').solve,p={initial:50,rate:.02,time:0},start=solve(p),end=solve({...p,time:start.half});
 close(end.concentration,25,1e-12);close(end.absorbance,start.absorbance/2,1e-12);
});
test('carbon dioxide displacement respects either limiting reagent and room-temperature molar volume',()=>{
 const solve=model('carbon-dioxide').solve,p={bicarb:2,acid:1,temp:25,pressure:100},r=solve(p);
 close(r.gasVolume,24.7896,.0001);assert.equal(r.left,1);assert.equal(solve({...p,bicarb:.5}).yield,.5);assert.equal(solve({...p,acid:0}).gasVolume,0);
});
test('ideal osmometer gives zero pressure for pure solvent and pressure proportional to concentration',()=>{
 const solve=model('osmosis').solve;assert.equal(solve({molarity:0,temp:25}).pressure,0);
 const r=solve({molarity:10,temp:25});close(r.pressure,24.7896,.0001);close(1000*9.80665*r.head,r.pressure*1000,1e-8);
 close(solve({molarity:20,temp:25}).pressure,2*r.pressure,1e-12);
});
test('every chemistry parameter endpoint combination generates finite readings and apparatus geometry',()=>{
 for(const e of chemistryExperiments)for(let mask=0;mask<2**e.parameters.length;mask++){
 const p=Object.fromEntries(e.parameters.map((f,i)=>[f.key,mask&(1<<i)?f.max:f.min])),r=e.solve(p);
 for(const o of e.outputs)assert.ok(Number.isFinite(r[o.key]),e.id+': '+o.key);
 let count=0;const instrument=new Proxy({},{get(){return (...args)=>{count++;for(const a of args.flat(3))if(typeof a==='number')assert.ok(Number.isFinite(a));};}});
 assert.equal(drawChemistry(instrument,e.id,p,r),true);assert.ok(count>=8);
 }
});
