const name='omniboard-classroom-3-tools-4-chemstudio-4-omni-physics-offline-20';
const files=["/workspace-id.js","/structure-viewer.js","/vendor/smiles-drawer/drawer.js","/board-math-tools.js","/models/t4-bacteriophage.glb","/models/bilayer-1.glb","/models/bilayer-2.glb","/models/bilayer-3.glb","/models/bilayer-4.glb","/models/bilayer-5.glb","/models/stanford-bunny.glb","/models/planar-mesh.glb","/aktu-subjects.json","/model-shelf.js","/vendor/models/viewer.js","/syllabus-reader.js","/project-tutor.js","/studio-player.js","/simulations/studio-geo.html","/simulations/studio-math.html","/molecule.js","/institutions.json","/up-board.json","/aktu.json","/calculators.js","/simulations/calc-grade.html","/simulations/calc-scientific.html","/simulations/calc-ti-30xs.html","/simulations/calc-gpa.html","/simulations/calc-differential.html","/simulations/calc-graphing.html","/simulations/calc-ti-84.html","/phet-library.js","/simulations/library.json","/simulation-studio.js","/anatomy.js", "/anatomy-view.js", "/anatomy.css", "/anatomy/arm.json", "/anatomy/arm.webp", "/anatomy/leg.json", "/anatomy/leg.webp", "/anatomy/aorta.json", "/anatomy/aorta.webp", "/anatomy/digestive.json", "/anatomy/digestive.webp", "/anatomy/respiratory.json", "/anatomy/respiratory.webp", "/anatomy/urinary.json", "/anatomy/urinary.webp","/", "/account.js", "/admin.js", "/app.js", "/apparatus.js", "/art/circuit.svg", "/art/lens.svg", "/art/pendulum.svg", "/art/spring.svg", "/biology.js", "/smart-ink.js","/diagrams.js","/elements.js","/subject-tools.js","/apparatus-tool.js","/capture-tools.js","/pdf-pages.js","/vendor/pdf/pdf.js","/vendor/pdf/worker.js","/tool-icons.js","/teaching-tools.js", "/board-layout.js", "/board-model.js", "/board-render.js", "/board.css", "/board.js", "/chemistry.js","/chem-bench.js","/chem-bench-model.js","/chem-glass.js","/glass-physics.js","/bench-photo.js","/chem-stations.js","/chem-bench.css", "/classes.js", "/curriculum.json", "/engineering.js", "/exams.js", "/icon-192.png", "/icon-512.png", "/icon.svg", "/index.html", "/lab-actions.js", "/lab.css", "/labs.js", "/manifest.webmanifest", "/math.js", "/media-session.js", "/process.js", "/school.js", "/science.js", "/store.js", "/style.css", "/systems.js", "/ui.js"];

const isLabAsset=path=>/^\/(?:simulations|anatomy)\/[a-z0-9-]+\.(?:html|json|webp|png)$/.test(path);
self.oninstall=event=>event.waitUntil((async()=>{
 const cache=await caches.open(name);
 await cache.addAll(files);
 const labs=await (await cache.match('/simulations/library.json')).json();
 await cache.add('/anatomy/systems-index.json');
 const systems=await (await cache.match('/anatomy/systems-index.json')).json();
 const curriculum=await (await cache.match('/curriculum.json')).json();
 const pdfs=[...new Set(curriculum.map(row=>row.file).filter(Boolean))];
 const assets=[...pdfs,'/simulations/classic-player.html',...labs.flatMap(s=>[...(s.format==='Java'||s.format==='Flash'?[]:['/simulations/'+s.id+'.html']),'/simulations/'+s.id+'.png']),...systems.flatMap(s=>['/anatomy/'+s.id+'.json','/anatomy/'+s.id+'.webp'])];
 for(let i=0;i<assets.length;i+=6)await cache.addAll(assets.slice(i,i+6));
 await self.skipWaiting();
})());
self.onactivate=event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('omniboard-')&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
self.onfetch=event=>{
 const url=new URL(event.request.url);
 if(url.origin!==location.origin||event.request.method!=='GET')return;
 const syllabus=/^\/(?:cbse-2027|aktu|boards)\/[a-f0-9]{16}\.pdf$/.test(url.pathname);
 if(!files.includes(url.pathname)&&!isLabAsset(url.pathname)&&!syllabus)return;
 event.respondWith((async()=>{
  const cache=await caches.open(name);
  if(isLabAsset(url.pathname)||syllabus){const asset=await cache.match(url.pathname);if(asset)return asset;}
  try{const response=await fetch(event.request);if(syllabus&&response.ok&&response.status===200)await cache.put(url.pathname,response.clone()).catch(()=>{});return response;}catch(error){const stored=await cache.match(url.pathname);if(stored)return stored;throw error;}
 })());
};
