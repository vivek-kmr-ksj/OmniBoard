let worker,requestId=0
const pending=new Map()
const supported=new Set(['auto','en','hi','ta'])

export const supportsOfflineInk=language=>supported.has(language)
function ask(payload,transfer=[]){
  if(!worker){
    worker=new Worker(new URL('./board-ink-worker.js',import.meta.url),{type:'module'})
    worker.onmessage=({data})=>{
      const promise=pending.get(data.id)
      if(!promise)return
      pending.delete(data.id);clearTimeout(promise.timeout)
      if(data.error)promise.reject(Error(data.error))
      else promise.resolve(data)
    }
    worker.onerror=()=>{
      worker.terminate();worker=null
      for(const request of pending.values()){clearTimeout(request.timeout);request.reject(Error('Could not start offline handwriting recognition.'))}
      pending.clear()
    }
  }
  const id=++requestId
  return new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>{pending.delete(id);reject(Error('Handwriting recognition took too long.'))},135000)
    pending.set(id,{resolve,reject,timeout})
    worker.postMessage({id,...payload},transfer)
  })
}

export function prepareOfflineInk(language){return ask({type:'prepare',language})}
export function recognizeOfflineInk(canvas,language){
  const {width,height}=canvas
  const {data:pixels}=canvas.getContext('2d').getImageData(0,0,width,height)
  return ask({type:'recognize',language,pixels,width,height},[pixels.buffer])
}
