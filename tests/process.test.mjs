import assert from 'node:assert/strict';
import test from 'node:test';
import {processExperiments,drawProcess} from '../public/process.js';
const solve=(id,params)=>processExperiments.find(e=>e.id===id).solve(params);
const close=(a,b,tol=1e-10)=>assert.ok(Math.abs(a-b)<tol,`${a} versus ${b}`);
test('stirred tank closes the steady mole balance at half conversion and zero reaction',()=>{
 const p={volume:5,flow:1,rate:.2,feed:10},r=solve('cstr',p);close(r.conversion,50);close(r.consumption,p.rate*r.outlet*p.volume);
 close(solve('cstr',{...p,rate:0}).outlet,p.feed);
});
test('heat exchanger handles balanced and asymmetric approaches and both capacity flows',()=>{
 const p={hotIn:80,hotOut:60,coldIn:20,coldOut:40,capacity:1,coefficient:500};
 const balanced=solve('exchanger',p);close(balanced.lmtd,40);close(balanced.area,1);
 p.coldOut=60;const r=solve('exchanger',p);close(r.lmtd,20/Math.log(2));
 close(r.duty,r.coldCapacity*(p.coldOut-p.coldIn));close(r.area*p.coefficient*r.lmtd,r.duty*1000,1e-7);
});
test('initial-rate assay reaches half the limiting rate at Km and zero at baseline',()=>{
 const p={substrate:5,km:5,vmax:60};close(solve('enzyme-rate',p).velocity,30);close(solve('enzyme-rate',{...p,substrate:0}).velocity,0);
 assert.ok(solve('enzyme-rate',{...p,substrate:50}).velocity<60);
});
test('membrane flux has correct SI magnitude, direction, area scaling and thickness scaling',()=>{
 const p={left:10,right:0,thickness:100,diffusivity:1,area:10};const r=solve('membrane-flux',p);
 close(r.flux,100);close(r.transport,6);close(solve('membrane-flux',{...p,left:0,right:10}).flux,-100);
 close(solve('membrane-flux',{...p,thickness:200}).transport,3);close(solve('membrane-flux',{...p,area:20}).transport,12);
});
test('all process inputs at their range endpoints produce finite instrument and geometry data',()=>{
 for(const exp of processExperiments)for(let mask=0;mask<2**exp.parameters.length;mask++){
 const p=Object.fromEntries(exp.parameters.map((f,i)=>[f.key,mask&(1<<i)?f.max:f.min])),r=exp.solve(p);
 for(const o of exp.outputs)assert.ok(Number.isFinite(r[o.key]));
 let count=0;const instrument=new Proxy({},{get(){return (...args)=>{count++;for(const n of args.flat(3))if(typeof n==='number')assert.ok(Number.isFinite(n));};}});
 assert.ok(drawProcess(instrument,exp.id,p,r));assert.ok(count>6);
 }
});
