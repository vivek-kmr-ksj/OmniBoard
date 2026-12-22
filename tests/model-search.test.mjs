import {test} from 'node:test';
import assert from 'node:assert/strict';
import {searchModels} from '../server/model-search.js';

test('model search forwards an unrestricted query and returns safe, paginated metadata',async()=>{
 const id='1dce1a6120d24b1e8f4a28146b39e188';
 const search=async (url,options)=>{
  assert.equal(url.origin,'https://api.sketchfab.com');
  assert.equal(url.pathname,'/v3/search');
  assert.equal(url.searchParams.get('q'),'CNC machine');
  assert.equal(url.searchParams.get('cursor'),'18');
  assert.equal(url.searchParams.get('type'),'models');
  assert.equal(options.redirect,'error');
  return Response.json({cursors:{next:'36'},results:[
   {uid:id,name:'Laser CNC machine',user:{displayName:'Creator'},embedUrl:'https://example.invalid',thumbnails:{images:[
    {url:'https://example.invalid/model.png',width:300},
    {url:'https://media.sketchfab.com/model.jpeg',width:256}
   ]}},
   {uid:'not-a-model',name:'Invalid'}
  ]});
 };
 assert.deepEqual(await searchModels(new URLSearchParams({q:' CNC   machine ',cursor:'18'}),search),{
  models:[{id,name:'Laser CNC machine',creator:'Creator',thumbnail:'https://media.sketchfab.com/model.jpeg'}],next:'36'
 });
});

test('invalid inputs and unavailable catalogs return actionable errors',async()=>{
 await assert.rejects(searchModels(new URLSearchParams({q:'robot',cursor:'https://example.invalid'})),{status:400});
 await assert.rejects(searchModels(new URLSearchParams({q:'robot'}),async()=>new Response(null,{status:429})),{status:503});
});
