import {subjectPanel,subjects} from './subject-tools.js'
import {captureTools} from './capture-tools.js'
import {compileExpression} from './math.js'

export function teachingTools({stage,surface,button,el,insert,notify,snapshot}){
  let closeCurrent=()=>{}
  function open(name){
    closeCurrent()
    const overlay=el('div',{class:'ob-tool-overlay'})
    const card=el('section',{class:'ob-tool-card','aria-label':name})
    const contents=el('div',{class:'ob-tool-body'})
    const closer=button('Close tool',()=>closeCurrent())
    card.append(el('header',{},el('strong',{},name),closer),contents)
    overlay.append(card);stage.append(overlay);closer.focus()
    let cleanup=()=>{}
    const onKey=e=>{if(e.key==='Escape'){e.stopPropagation();closeCurrent()}}
    overlay.addEventListener('keydown',onKey)
    const close=()=>{cleanup();overlay.remove();surface.focus();closeCurrent=()=>{}}
    closeCurrent=close
    const out=el('output',{'aria-label':name+' display'})
    const field=(label,control)=>el('label',{},label,control)
    if(Object.values(subjects).flat().includes(name)&&!['Calculator','Geometry'].includes(name)){
      card.classList.add('ob-wide-tool');subjectPanel({name,el,button,contents,insert,notify,close})
    }else if(['Screenshot','Writing board'].includes(name)){
      card.classList.add('ob-wide-tool');cleanup=captureTools({name,contents,el,button,insert,close,notify,snapshot})
    }else if(name==='Workspace library'){
      for(const [label,route] of [['Virtual labs','labs'],['3D models','models'],['Curriculum','curriculum']])contents.append(button(label,()=>{close();location.hash=route}))
    }else if(['Clock','Timer','Stopwatch'].includes(name)){
      const duration=el('input',{type:'number',value:5,min:0.05,max:1440,step:'any','aria-label':'Minutes'})
      let remaining=300000,elapsed=0,start=null
      function value(){return name==='Timer'?Math.max(0,remaining-(start===null?0:Date.now()-start)):elapsed+(start===null?0:Date.now()-start)}
      function display(){
        if(name==='Clock'){out.value=new Date().toLocaleTimeString();return}
        const ms=value(),seconds=name==='Timer'?Math.ceil(ms/1000):Math.floor(ms/1000)
        out.value=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
        if(name==='Timer'&&ms===0&&start!==null){start=null;remaining=0;toggle.textContent='Start';notify('Time is up')}
      }
      const reset=()=>{start=null;elapsed=0;remaining=Math.max(.05,Math.min(1440,Number(duration.value)||5))*60000;toggle.textContent='Start';display()}
      const toggle=button('Start',()=>{
        if(start===null){if(name==='Timer'&&remaining===0) reset();start=Date.now();toggle.textContent='Pause'}
        else{const current=value();remaining=elapsed=current;start=null;toggle.textContent='Start'}
        display()
      })
      if(name==='Timer'){duration.onchange=reset;contents.append(field('Minutes',duration))}
      contents.append(out)
      if(name!=='Clock'){toggle.removeAttribute('aria-label');contents.append(toggle,button('Reset',reset))}
      display();const interval=setInterval(display,150);cleanup=()=>clearInterval(interval)
    }else if(name==='Calendar'){
      const today=new Date(),date=new Date(today.getFullYear(),today.getMonth(),1)
      const grid=el('div',{class:'ob-month'})
      const draw=()=>{
        out.value=date.toLocaleDateString(undefined,{month:'long',year:'numeric'})
        grid.replaceChildren(...['Su','Mo','Tu','We','Th','Fr','Sa'].map(day=>el('b',{},day)))
        for(let i=0;i<date.getDay();i++) grid.append(el('span'))
        const days=new Date(date.getFullYear(),date.getMonth()+1,0).getDate()
        for(let i=1;i<=days;i++){const cell=el('span',{},String(i));if(i===today.getDate()&&date.getMonth()===today.getMonth()&&date.getFullYear()===today.getFullYear())cell.setAttribute('aria-current','date');grid.append(cell)}
      }
      contents.append(button('Previous month',()=>{date.setMonth(date.getMonth()-1);draw()}),button('Next month',()=>{date.setMonth(date.getMonth()+1);draw()}),out,grid);draw()
    }else if(name==='Calculator'){
      const input=el('input',{type:'text',placeholder:'(12 + 8) / 4','aria-label':'Expression'})
      const solve=()=>{try{const value=compileExpression(input.value)(0);out.value=Number.isFinite(value)?String(value):'Undefined'}catch(e){out.value=e.message}}
      input.onkeydown=e=>{if(e.key==='Enter')solve()};contents.append(field('Expression',input),button('Calculate',solve),out);input.focus()
    }else if(['Spotlight','Screen curtain','Magnifier'].includes(name)){
      const mask=el('div',{class:'ob-tool-mask'})
      overlay.prepend(mask)
      const size=el('input',{type:'range',min:40,max:250,value:115,'aria-label':'Lens radius'})
      const style=el('select',{'aria-label':'Spotlight shape'},el('option',{},'Circle'),el('option',{},'Rectangle'))
      const axis=el('select',{'aria-label':'Curtain direction'},el('option',{},'Top to bottom'),el('option',{},'Left to right'))
      const lens=el('div',{class:'ob-glass'});mask.append(lens)
      let x=stage.clientWidth/2,y=stage.clientHeight/2
      function draw(){
        const radius=Number(size.value)
        if(name==='Screen curtain'){mask.style.background=axis.value==='Top to bottom'?'linear-gradient(to bottom,#263a34 '+y+'px,transparent '+y+'px)':'linear-gradient(to right,#263a34 '+x+'px,transparent '+x+'px)';return}
        lens.style.cssText='left:'+x+'px;top:'+y+'px;width:'+2*radius+'px;height:'+2*radius+'px;border-radius:'+(style.value==='Circle'?'50%':'8px')
        if(name==='Spotlight')lens.style.boxShadow='0 0 0 300vmax rgb(18 28 24 / 82%)'
        if(name==='Magnifier'){
          const clone=lens.firstChild
          clone.style.cssText='position:absolute;max-width:none;width:'+stage.clientWidth*2+'px;height:'+stage.clientHeight*2+'px;left:'+(radius-2*x)+'px;top:'+(radius-2*y)+'px'
        }
      }
      if(name==='Magnifier'){
        const clone=surface.cloneNode(true);clone.removeAttribute('tabindex');clone.setAttribute('aria-hidden','true')
        const ids=new Map()
        for(const node of clone.querySelectorAll('[id]')){const before=node.id;node.id='lens-'+before;ids.set(before,node.id)}
        for(const node of clone.querySelectorAll('[fill]')){const attr=node.getAttribute('fill');if(attr.startsWith('url(#'))node.setAttribute('fill','url(#'+ids.get(attr.slice(5,-1))+')')}
        lens.append(clone)
      }
      function place(e){const r=stage.getBoundingClientRect();x=Math.max(0,Math.min(r.width,e.clientX-r.left));y=Math.max(0,Math.min(r.height,e.clientY-r.top));draw()}
      mask.onpointerdown=e=>{mask.setPointerCapture(e.pointerId);place(e)};mask.onpointermove=e=>{if(e.buttons)place(e)}
      if(name==='Screen curtain'){lens.hidden=true;contents.append(field('Reveal direction',axis))}
      else contents.append(field('Radius',size))
      if(name==='Spotlight')contents.append(field('Shape',style))
      size.oninput=style.onchange=axis.onchange=draw;draw()
    }else if(name==='Screen recorder'){
      let stream,recorder,ended=false
      const start=button('Choose screen and record',async()=>{
        start.disabled=true
        try{
          if(!navigator.mediaDevices?.getDisplayMedia||!window.MediaRecorder)throw Error('Screen recording is unavailable in this browser.')
          stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false})
          if(ended){stream.getTracks().forEach(t=>t.stop());return}
          recorder=new MediaRecorder(stream);const pieces=[]
          recorder.ondataavailable=e=>{if(e.data.size)pieces.push(e.data)}
          recorder.onstop=()=>{stream.getTracks().forEach(t=>t.stop());stop.disabled=true;start.disabled=false
            const blob=new Blob(pieces,{type:recorder.mimeType}),url=URL.createObjectURL(blob)
            const a=el('a',{href:url,download:'OmniBoard-recording.'+(blob.type.includes('mp4')?'mp4':'webm')});a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);out.value='Recording saved'}
          stream.getVideoTracks()[0].onended=()=>{if(recorder.state!=='inactive')recorder.stop()}
          recorder.start(1000);stop.disabled=false;out.value='Recording screen'
        }catch(e){stream?.getTracks().forEach(t=>t.stop());start.disabled=false;out.value=e.message}
      })
      const stop=button('Stop and save',()=>{if(recorder?.state==='recording')recorder.stop()})
      stop.disabled=true;contents.append(start,stop,out)
      cleanup=()=>{ended=true;if(recorder?.state==='recording')recorder.stop();stream?.getTracks().forEach(t=>t.stop())}
    }else if(['Document camera','Desktop snapshot'].includes(name)){
      const video=el('video',{autoplay:'',playsinline:'',muted:''});video.muted=true
      let mirror=false,rotation=0
      const flip=button('Mirror',()=>{mirror=!mirror;transform()})
      const rotate=button('Rotate',()=>{rotation=(rotation+90)%360;transform()})
      const freeze=button('Freeze / resume',()=>{if(video.paused)video.play().catch(e=>out.value=e.message);else video.pause()})
      function transform(){video.style.transform='rotate('+rotation+'deg) scaleX('+(mirror?-1:1)+')'}
      const capture=button('Insert frame',async()=>{
        if(!video.videoWidth)return
        const c=document.createElement('canvas'),scale=Math.min(1,1600/video.videoWidth)
        const w=Math.round(video.videoWidth*scale),h=Math.max(1,Math.round(video.videoHeight*scale)),sideways=rotation%180!==0
        c.width=sideways?h:w;c.height=sideways?w:h
        const ctx=c.getContext('2d');ctx.translate(c.width/2,c.height/2);ctx.rotate(rotation*Math.PI/180);ctx.scale(mirror?-1:1,1);ctx.drawImage(video,-w/2,-h/2,w,h)
        const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.85))
        if(!blob||!overlay.isConnected)return
        await insert(blob);close()
      })
      capture.disabled=true;contents.append(video,flip,rotate,freeze,capture,out)
      let stream;cleanup=()=>stream?.getTracks().forEach(t=>t.stop())
      async function start(){
        try{
          const media=navigator.mediaDevices
          if(!media)throw Error('Media capture is unavailable here.')
          stream=name==='Document camera'?await media.getUserMedia({video:true,audio:false}):await media.getDisplayMedia({video:true,audio:false})
          if(!overlay.isConnected){cleanup();return}
          video.srcObject=stream;await video.play();capture.disabled=false
          stream.getVideoTracks()[0].onended=()=>{capture.disabled=true;out.value='Capture ended'}
        }catch(e){out.value=e.message}
      }
      start()
    }
  }
  return {open,close:()=>closeCurrent()}
}
