import {test} from 'node:test';
import assert from 'node:assert/strict';
import {engineeringExperiments as experiments,drawEngineering} from '../public/engineering.js';
const solve=(id,p)=>experiments.find(e=>e.id===id).solve(p);
const close=(value,expected)=>assert.ok(Math.abs(value-expected)<=1e-10*Math.max(1,Math.abs(expected)),value+' versus '+expected);
test('RC charging conserves source voltage at zero, one and five time constants',()=>{
  for(const t of [0,100,500]){const r=solve('rc-charge',{time:t,resistance:2,capacitance:50});close(r.voltage,5*(1-Math.exp(-t/100)));close(r.voltage+2*r.current,5);close(r.tau,100);}
});
test('hydraulic displacement conserves volume and work',()=>{
  const r=solve('hydraulic',{area:2,areaOut:8,force:20,stroke:20});
  assert.deepEqual(r,{pressure:100,forceOut:80,rise:5});close(r.rise*r.forceOut,400);
});
test('pipe conductance responds to radius to fourth power and remains laminar at maximum Reynolds number',()=>{
  const setup={radius:1,length:.2,drop:100};
  const r=solve('pipe-flow',setup),big=solve('pipe-flow',{...setup,radius:2});
  close(big.flow/r.flow,16);close(r.flow,Math.PI/160);close(solve('pipe-flow',{...setup,radius:3}).re,33.75);
});
test('front and plan reduce to true length in their own reference planes',()=>{
  for(const a of [0,30,60,90]){const p={length:70,elevation:a,azimuth:0};close(solve('projection',p).front,70);close(solve('projection',{...p,elevation:0,azimuth:a}).plan,70);}
});
test('every selectable binary search returns correct index within logarithmic bound',()=>{
  for(let size=1;size<=20;size++)for(let target=0;target<=39;target++){
    const r=solve('binary-search',{size,target});assert.equal(r.index,target%2===0&&target<2*size?target/2:-1);assert.ok(r.probes<=Math.floor(Math.log2(size))+1);
  }
});
test('midpoint result matches the OpenStax four-strip example and exact error law',()=>{
  close(solve('quadrature',{limit:1,n:4}).estimate,21/64);
  for(const n of [1,2,4,32])for(const limit of [.5,1,3])close(solve('quadrature',{limit,n}).error,limit**3/(12*n*n));
});
test('all engineering scenes are finite and respond to changed instrument settings',()=>{
  for(const e of experiments){
    function render(edge){const p=Object.fromEntries(e.parameters.map(v=>[v.key,v[edge]])),r=e.solve(p),calls=[];
      const geom=new Proxy({},{get:(_,name)=>(...args)=>{assert.ok(args.flat(3).every(v=>typeof v!=='number'||Number.isFinite(v)));calls.push([name,...args]);}});
      assert.ok(drawEngineering(geom,e.id,p,r));assert.ok(calls.length>=3);return calls;
    }
    assert.notDeepEqual(render('min'),render('max'),e.id);
  }
});
test('sampling frequencies separated by one sample rate produce identical samples',()=>{
  const setup={phase:30,rate:20,tone:2},a=solve('aliasing',setup),b=solve('aliasing',{...setup,tone:22});
  close(a.alias,b.alias);close(a.sample,b.sample);close(solve('aliasing',{...setup,tone:18}).alias,2);
});
test('adiabatic compression obeys the first law with constant ideal-gas heat capacity',()=>{
  const setup={ratio:2,temp:300,initialP:100},a=solve('adiabatic',setup);
  close(a.work,100/(.4*300)*(a.temperature-300));close(a.pressure*.5/a.temperature,100/300);
  close(solve('adiabatic',{...setup,ratio:1}).work,0);
});
test('axial bar compliance scales with length and inversely with area',()=>{
  const p={force:1,diameter:6,length:100},a=solve('tensile',p);
  close(a.stress,1000/(9*Math.PI));close(solve('tensile',{...p,diameter:12,length:200}).extension,a.extension/2);
});
test('orthogonal robot links reach known tool positions and preserve radius on shoulder rotation',()=>{
  const p={shoulder:0,elbow:90,link:100},r=solve('robot-arm',p);
  close(r.x,100);close(r.y,100);close(solve('robot-arm',{...p,shoulder:-75}).radius,Math.sqrt(20000));
});
