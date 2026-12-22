export const isModelId=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id);

export function createModelFrame(id,title){
 const frame=document.createElement('iframe');
 frame.title='Interactive 3D model: '+title;
 frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-pointer-lock');
 frame.setAttribute('allow','autoplay; fullscreen');
 frame.allowFullscreen=true;
 if(isModelId(id))frame.src='https://sketchfab.com/models/'+id+'/embed?autostart=1&ui_infos=0';
 return frame;
}
