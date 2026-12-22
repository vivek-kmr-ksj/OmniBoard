const name='omniboard-classroom-3-teacher-54';
const previous=['omniboard-classroom-3-teacher-53','omniboard-classroom-3-teacher-52','omniboard-classroom-3-teacher-51','omniboard-classroom-3-teacher-50','omniboard-classroom-3-teacher-49','omniboard-classroom-3-teacher-48','omniboard-classroom-3-teacher-47','omniboard-classroom-3-teacher-46','omniboard-classroom-3-teacher-45','omniboard-classroom-3-teacher-44','omniboard-classroom-3-teacher-43','omniboard-classroom-3-teacher-42','omniboard-classroom-3-teacher-41','omniboard-classroom-3-teacher-40','omniboard-classroom-3-teacher-39','omniboard-classroom-3-teacher-38','omniboard-classroom-3-teacher-37','omniboard-classroom-3-teacher-36','omniboard-classroom-3-teacher-35','omniboard-classroom-3-teacher-34','omniboard-classroom-3-teacher-31','omniboard-classroom-3-teacher-30','omniboard-classroom-3-teacher-29','omniboard-classroom-3-teacher-cloud-28','omniboard-classroom-3-teacher-27','omniboard-classroom-3-teacher-26','omniboard-classroom-3-tools-4-chemstudio-4-omni-physics-offline-23'];
const shell=["/", "/privacy.html", "/terms.html", "/app.js", "/ui.js", "/store.js", "/workspace-id.js", "/account.js", "/style.css", "/board.css", "/lab.css", "/chem-bench.css", "/anatomy.css", "/icon.svg", "/manifest.webmanifest", "/board.js", "/board-handwriting.js", "/board-offline-ink.js", "/board-geometry-colors.js", "/board-ink-decoder.js", "/board-ink-worker.js", "/ink-models/ort.wasm.min.mjs", "/ink-models/ort-wasm-simd-threaded.mjs", "/board-model.js", "/board-layout.js", "/board-render.js", "/smart-ink.js", "/tool-icons.js", "/phet-library.js", "/legacy-browser.js", "/molecule.js", "/simulations/library.json", "/board-math-tools.js", "/subject-tools.js", "/diagrams.js", "/teaching-tools.js", "/capture-tools.js", "/math.js", "/math-teaching.js", "/viewer-controls.js", "/feedback.js", "/elements.js", "/apparatus-tool.js", "/studio-player.js","/graph-image.js", "/calculators.js", "/admin.js", "/anatomy-view.js", "/anatomy-motion.js", "/anatomy.js", "/apparatus.js", "/bench-photo.js", "/biology.js", "/chem-bench-model.js", "/chem-bench.js", "/chem-glass.js", "/chem-stations.js", "/engineering.js", "/glass-physics.js", "/lab-actions.js", "/labs.js", "/model-shelf.js", "/model-search.js", "/model-embed.js", "/offline-model.js", "/board-offline-page.js", "/pdf-pages.js", "/process.js", "/project-tutor.js", "/school.js", "/science.js", "/simulation-studio.js", "/structure-viewer.js", "/syllabus-reader.js", "/systems.js"];
self.oninstall=event=>event.waitUntil((async()=>{
 const cache=await caches.open(name);
 await cache.addAll(shell);
 await self.skipWaiting();
})());
self.onactivate=event=>event.waitUntil(self.clients.claim());
self.onfetch=event=>{
 const request=event.request,url=new URL(request.url),path=url.pathname;
 if(url.origin!==location.origin||request.method!=='GET'||path.startsWith('/api/')||request.headers.has('Range'))return;
 if(path!=='/'&&!/\.(?:html|m?js|css|json|svg|png|webp|glb|pdf|webmanifest|wasm|woff2?)$/.test(path))return;
 event.respondWith((async()=>{
  const cache=await caches.open(name);
  const hit=await cache.match(path);
  const refresh=/\.(js|css|json)$/.test(path)||path==='/';
  if(hit&&!refresh)return hit;
  try{
   const response=await fetch(request);
   if(hit&&!response.ok)return hit;
   if(response.status===200&&!response.redirected){
    // Let the browser render large lessons while they are written to storage.
    event.waitUntil(cache.put(path,response.clone()).catch(()=>{}));
   }
   return response;
  }catch(error){
   if(hit)return hit;
   for(const cacheName of previous){
    const old=await caches.match(path,{cacheName});
    if(old)return old;
   }
   if(request.mode==='navigate' && path.startsWith('/simulations/')){
    return new Response('<!doctype html><html lang="en"><meta charset="utf-8"><h2>Open OmniBoard on this device</h2><p>This tool has not been saved in this browser yet. Start the OmniBoard desktop app and reopen the tool.</p></html>',{headers:{'Content-Type':'text/html; charset=utf-8'}})
   }
   throw error;
  }
 })());
};

self.onmessage=event=>{if(event.data==='offline-cache-name')event.ports[0]?.postMessage(name)};
