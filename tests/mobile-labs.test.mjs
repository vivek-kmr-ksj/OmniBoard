import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync,statSync} from 'node:fs';
import vm from 'node:vm';
import {browserMeasurements,relatedActivities} from '../public/legacy-browser.js';
import {recognize} from '../public/smart-ink.js';
import {stations} from '../public/chem-stations.js';
import catalogue from '../public/simulations/library.json' with {type:'json'};

test('each desktop lesson has a local interactive activity',()=>{
 for(const lesson of catalogue.filter(row=>row.format==='Java')){
  const model=browserMeasurements[lesson.id];
  if(model){
   for(const index of [2,3,5])assert.ok(Number.isFinite(model.measure(...model.inputs.map(field=>field[index]))),lesson.id);
  }else{
   const target=catalogue.find(row=>row.id===relatedActivities[lesson.id]);
   assert.equal(target?.format,'HTML5',lesson.id);
   assert.ok(statSync(new URL('../public/simulations/'+target.id+'.html',import.meta.url)).isFile());
  }
 }
});

test('titration crosses equivalence and right-triangle ink snaps',()=>{
 const ph=base=>stations.titration.solve({acid:25,base})[0][1];
 assert.ok(ph(24)<7);assert.equal(ph(25),7);assert.ok(ph(26)>7);
 assert.equal(recognize([[0,0],[0,80],[100,80],[0,0]]).tool,'Right triangle');
});

test('offline install stays under 1 MiB and visited lessons replay after disconnection',async()=>{
 const root=new URL('../public/',import.meta.url),source=readFileSync(new URL('sw.js',root),'utf8');
 const self={skipWaiting(){}},saved=new Map();let bytes=0,online=true;
 const cache={async addAll(paths){for(const path of paths){const data=readFileSync(new URL(path==='/'?'index.html':path.slice(1),root));bytes+=data.length;saved.set(path,new Response(data));}},async match(key){return saved.get(key)?.clone()},async put(key,response){saved.set(key,response)}};
 const origin='https://omni.example';
 vm.runInNewContext(source,{self,URL,location:{origin},caches:{open:async()=>cache,match:async()=>undefined},fetch:async()=>{if(!online)throw Error('Offline');return new Response('lesson')}});
 let pending;self.oninstall({waitUntil:p=>pending=p});await pending;
 assert.ok(bytes<1048576);assert.ok(saved.has('/board.js'));assert.ok(![...saved.keys()].some(p=>p.endsWith('.pdf')));
 const read=async path=>{let response;self.onfetch({request:new Request(origin+path),waitUntil:p=>pending=p,respondWith:p=>response=p});return response};
 assert.equal(await (await read('/simulations/photoelectric-effect.html?audio=enabled')).text(),'lesson');
 assert.equal(await (await read('/simulations/studio-math3d-offline.html#first')).text(),'lesson');
 online=false;
 assert.equal(await (await read('/simulations/studio-math3d-offline.html#saved-graph')).text(),'lesson');
 assert.equal(await (await read('/simulations/photoelectric-effect.html?audio=muted')).text(),'lesson');
 assert.ok((await (await read('/?phone=1')).text()).includes('OmniBoard'));assert.equal(await read('/api/me'),undefined);
});
