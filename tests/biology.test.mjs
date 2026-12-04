import test from 'node:test';
import assert from 'node:assert/strict';
import {biologyExperiments,drawBiology} from '../public/biology.js';
const solve=(id,p)=>biologyExperiments.find(x=>x.id===id).solve(p);
function near(a,b){assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);}
test('one-locus cross agrees with enumeration of four gamete pairings for all nine parent combinations',()=>{
 for(let a=0;a<3;a++)for(let b=0;b<3;b++){
 const expected=[0,0,0];for(let i=0;i<2;i++)for(let j=0;j<2;j++)expected[Number(i<a)+Number(j<b)]+=25;
 const r=solve('pea-inheritance',{a,b});assert.deepEqual([r.yy,r.Yy,r.YY],expected);assert.equal(r.yellow,100-r.yy);
 }
});
test('field diameter scales inversely, field area inversely squared',()=>{
 const p={objective:10,ocular:10,fieldNumber:18},a=solve('microscope-field',p),b=solve('microscope-field',{...p,objective:20});near(a.total,100);near(a.diameter,1.8);near(b.area,a.area/4);
});
test('one mmol per square metre per second across 100 square centimetres for 60 minutes',()=>{
 const r=solve('transpiration-balance',{area:100,flux:1,time:60});near(r.lost,.036*18.01528);near(r.remaining+r.lost,500);
});
test('pressure offsets solute potential and reverses the initial direction',()=>{
 const p={left:.05,right:.1,temperature:25,pressure:0},a=solve('membrane-osmosis',p);assert.ok(a.driving>0);near(solve('membrane-osmosis',{...p,pressure:a.driving}).driving,0);assert.ok(solve('membrane-osmosis',{...p,pressure:.5}).driving<0);
});
test('biology scenes draw finite geometry at parameter boundaries',()=>{
 for(const ex of biologyExperiments)for(const key of ['initial','min','max']){
 const p=Object.fromEntries(ex.parameters.map(f=>[f.key,f[key]])),r=ex.solve(p);
 ex.outputs.forEach(o=>assert.ok(Number.isFinite(r[o.key])));let calls=0;const g=new Proxy({},{get:()=>(...args)=>{calls++;args.flat(4).forEach(v=>{if(typeof v==='number')assert.ok(Number.isFinite(v));});}});
 assert.equal(drawBiology(g,ex.id,p,r),true);assert.ok(calls>5);
 }assert.equal(drawBiology({},'unknown',{},{}),false);
});
