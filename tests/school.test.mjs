import test from 'node:test';
import assert from 'node:assert/strict';
import {schoolExperiments,drawSchool} from '../public/school.js';
const run=(id,p)=>schoolExperiments.find(e=>e.id===id).solve(p);
function near(a,b,tol=1e-9){assert.ok(Math.abs(a-b)<tol,`expected ${b}, got ${a}`);}
test('incline and pulley satisfy force and motion balances',()=>{
 const a=run('incline-cart',{angle:10,time:1});near(a.velocity,1.7029069,1e-5);near(a.displacement*2,a.velocity);
 const b=run('pulley-cart',{mass:.6,load:60,time:.25});near(.06*9.80665-b.tension,.06*b.acceleration);near(.6*b.acceleration,b.tension);
});
test('string speed gives a two metre transit in 200 ms',()=>{const s=run('pulse-string',{tension:4,density:40,time:100});near(s.speed,10);near(s.arrival,200);near(s.position,1);});
test('glass slab emerges parallel and has zero shift at normal incidence',()=>{const r=run('glass-slab',{incidence:30,index:1.5,thickness:3});near(r.inside,19.47122,.0001);near(r.emergence,30);near(r.shift,.58140,.001);near(run('glass-slab',{incidence:0,index:1.7,thickness:5}).shift,0);});
test('equilateral crown-glass prism symmetric angle',()=>{const r=run('prism-minimum',{apex:60,index:1.5});near(r.internal,30);near(r.deviation,37.18076,.0001);});
test('vernier positive and negative zero corrections',()=>{for(const zero of [-.5,0,.5])for(const dimension of [5,16.4,27.9]){const r=run('vernier-jaws',{zero,dimension});near(r.corrected,dimension);near(r.main+.1*r.coincident,r.indicated);}});
test('pendulum release energy is conserved at every angle',()=>{const p={length:1,mass:100,release:60};for(const fraction of [0,25,70,100]){const r=run('pendulum-energy',{...p,fraction});near(r.kinetic+r.potential,.4903325);}});
test('capillary pressure and hydrostatic head agree',()=>{const r=run('capillary-rise',{radius:.5,angle:0});near(r.pressure,291.2);near(r.height,29.74697,.01);});
test('bridge ratios recover a 3 ohm specimen at 25 cm',()=>{const r=run('meter-bridge',{unknown:3,referenceR:9,length:25});near(r.voltage,0);near(r.estimate,3);});
test('standing-wave length difference cancels end correction',()=>{const p={temperature:20,radius:10,frequency:512};const a=run('resonance-column',{...p,mode:1}),b=run('resonance-column',{...p,mode:2});near(2*(b.length-a.length)*512/100,a.speed);near(a.speed,343.23,.1);});
test('every school apparatus draws finite geometry at control extremes',()=>{
 for(const ex of schoolExperiments){for(const bound of ['min','max','initial']){const p=Object.fromEntries(ex.parameters.map(k=>[k.key,k[bound]]));const r=ex.solve(p);for(const k of ex.outputs)assert.ok(Number.isFinite(r[k.key]),ex.id);
 let count=0;const g=new Proxy({},{get:()=> (...args)=>{count++;for(const v of args.flat(4)){if(typeof v==='number')assert.ok(Number.isFinite(v),ex.id);}}});assert.equal(drawSchool(g,ex.id,p,r,0),true);assert.ok(count>4);}}
 assert.equal(drawSchool({},'other',{},{}),false);
});
