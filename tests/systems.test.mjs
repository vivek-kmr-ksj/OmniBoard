import test from 'node:test';
import assert from 'node:assert/strict';
import {systemsExperiments,drawSystems} from '../public/systems.js';
const [trans,pca,stage]=systemsExperiments;
function near(v,target){assert.ok(Math.abs(v-target)<1e-10*Math.max(1,Math.abs(target)),v+' ≠ '+target);}
test('ideal transformer preserves real power and reflects resistance at both winding extremes',()=>{
  for(const turns of [20,50,100,200]){const p={turns,volts:6,load:30},r=trans.solve(p);
    near(r.ip*6,r.vs*r.is);near(6/r.ip,r.impedance);near(r.vs,6*turns/100);}
});
test('PCA agrees with analytical scatter eigenvalues of an arbitrarily rotated ellipse',()=>{
  for(const angle of [-70,0,30,65]){const r=pca.solve({angle,minor:1,offset:0});
    near(r.major,24/11);near(r.minorVariance,6/11);near(r.direction,angle);near(r.fraction,80);}
});
test('balanced step response starts at rest and reaches predicted overshoot at the first peak',()=>{
  for(const zeta of [.1,.4,.9]){
    const p={time:0,omega:3,zeta},start=stage.solve(p);near(start.position,0);
    near(stage.solve({...p,time:start.peakTime}).position,1+start.overshoot/100);near(stage.solve({...p,time:100}).position,1);
  }
});
test('systems apparatus incorporate measured state across the full control range',()=>{
  for(const e of systemsExperiments){
    function snapshot(edge){const state=Object.fromEntries(e.parameters.map(x=>[x.key,x[edge]])),ops=[];
      const g=new Proxy({},{get:(_,key)=>(...args)=>{assert.ok(args.flat(3).every(v=>typeof v!=='number'||Number.isFinite(v)));ops.push([key,...args]);}});
      assert.ok(drawSystems(g,e.id,state,e.solve(state)));return ops;}
    assert.notDeepEqual(snapshot('min'),snapshot('max'));
  }
});
