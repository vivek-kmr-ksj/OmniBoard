import test from 'node:test';
import assert from 'node:assert/strict';
import {experiments,defaults,validParameters} from '../public/science.js';

const solve = (id,p)=>experiments.find(e=>e.id===id).solve(p);
const near = (actual,expected,tolerance=1e-9)=>assert.ok(Math.abs(actual-expected)<=tolerance,`expected ${expected} ± ${tolerance}, received ${actual}`);
test('one-metre pendulum at standard bench gravity and length scaling',()=>{
  const p=solve('pendulum',{length:1,gravity:9.81});
  near(p.period,2.00606668,1e-7);near(p.period*p.frequency,1);
  near(solve('pendulum',{length:.25,gravity:9.81}).period,p.period/2);
});
test('zero voltage dissipates no power and 6 V across 100 Ω gives 60 mA',()=>{
  assert.deepEqual(solve('ohm',{voltage:0,resistance:100}),{current:0,power:0});
  assert.deepEqual(solve('ohm',{voltage:6,resistance:100}),{current:60,power:.36});
});
test('spring extension includes gram and millimetre conversions',()=>{
  const p=solve('spring',{mass:100,stiffness:20});near(p.extension,49.05);near(p.force,.981);
});
test('dilution conserves solute and doubled volume halves concentration',()=>{
  for(const water of [0,50,150]){
    const result=solve('dilution',{water,stock:5});
    near(result.concentration*result.volume,250);
  }
  near(solve('dilution',{water:50,stock:5}).concentration,2.5);
});
test('strong acid and base reproduce the OpenStax table to its printed precision',()=>{
  for(const [base,expected] of [[0,1],[5,1.18],[15,1.60],[24.9,3.70],[25,7],[25.1,10.30],[30,11.96]]){
    near(solve('titration',{base,acid:25}).ph,expected,.005);
  }
});
test('beam has zero deflection at zero load, symmetric reactions and cubic span response',()=>{
  near(solve('beam',{load:0,span:1}).deflection,0);
  const full=solve('beam',{load:100,span:1}),half=solve('beam',{load:100,span:.5});
  near(full.deflection,5);near(full.deflection,half.deflection*8);near(full.reaction*2,100);
});
test('balanced lever conserves moment',()=>{
  const r=solve('lever',{distance:20,force:10});near(r.counterforce,8);near(r.moment,2);
});
test('all experiment defaults and endpoint combinations produce finite instrument readings',()=>{
  for(const exp of experiments){
    const initial=defaults(exp);assert.ok(validParameters(exp,initial));
    let combinations=[{}];
    for(const p of exp.parameters)combinations=combinations.flatMap(a=>[p.min,p.max].map(v=>({...a,[p.key]:v})));
    for(const params of combinations){const r=exp.solve(params);for(const o of exp.outputs)assert.ok(Number.isFinite(r[o.key]),exp.id+' '+o.key);}
    assert.equal(validParameters(exp,null),false);
    for(const bad of [NaN,Infinity,'3',undefined,exp.parameters[0].max+1]){
      assert.equal(validParameters(exp,{...initial,[exp.parameters[0].key]:bad}),false);
    }
  }
});
test('sealed ideal gas doubles pressure when compressed to half volume',()=>{
  const p=solve('gas',{volume:100,temperature:300}).pressure;
  near(p,49.88677571,1e-7);near(solve('gas',{volume:50,temperature:300}).pressure,2*p);
});
test('object at twice the focal length yields a life-size inverted image',()=>{
  const r=solve('lens',{distance:24,focal:12});near(r.image,24);near(r.magnification,-1);
});
test('subdividing cells conserves total volume and exposes internal faces',()=>{
  const a=solve('cell',{edge:20,divisions:1}),b=solve('cell',{edge:20,divisions:2});
  near(a.volume,b.volume);near(b.ratio,.6);near(b.surface,4800);
});
test('a one-AU orbit completes half a revolution in half a year',()=>{
  const r=solve('orbit',{radius:1,day:182.625});near(r.period,1);near(r.angle,180);
});
