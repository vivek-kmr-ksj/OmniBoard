import {anatomyControls,bindAnatomyControls} from './viewer-controls.js'
import {anatomyView} from './anatomy-view.js'
import {esc} from './ui.js'

const A='#d46f57',B='#875b9e'
const forearm=['Radius','Ulna']
const leg=['Femur','Tibia','Fibula','Patella']
const wristFlexors=[
 ['Flexor carpi radialis',[-217,-116,1020],[-269,-132,789],10,A],
 ['Extensor carpi radialis',[-221,-45,1036],[-263,-102,785],9,B]
]
const skull=['Occipital bone','Frontal bone','Right parietal bone','Left parietal bone','Right temporal bone','Left temporal bone','Mandible']
const neckMuscles=[
 ['Sternocleidomastoid',[-70,-124,1340],[-54,-82,1487],13,A],
 ['Splenius capitis',[-34,-24,1380],[-53,-53,1503],12,B]
]

const demos=[
 {
  id:'elbow',title:'Elbow flexion and extension',max:125,axis:'x',direction:-1,pivot:[-214,-69,1054],
  fixed:['Humerus'],moving:['Radius','Ulna'],
  description:'Biceps brachii helps bend the elbow. Triceps brachii straightens it.',
  muscles:[
   ['Biceps brachii',[-164,-106,1315],[-226,-108,1020],19,'#d46f57'],
   ['Triceps brachii',[-164,-45,1290],[-216,-42,1054],20,'#875b9e']
  ]
 },{
  id:'shoulder',title:'Shoulder abduction',max:80,axis:'y',direction:1,pivot:[-162,-68,1326],
  fixed:['Scapula','Clavicle'],moving:['Humerus','Radius','Ulna'],
  description:'The supraspinatus assists at the start of abduction. The deltoid raises the arm out to the side.',
  muscles:[
   ['Deltoid',[-148,-63,1356],[-195,-63,1208],21,'#d46f57'],
   ['Supraspinatus',[-118,-49,1333],[-170,-61,1331],9,'#875b9e']
  ]
 },{
  id:'hip',title:'Hip flexion',max:90,axis:'x',direction:-1,pivot:[-57,-71,815],
  fixed:['Hip bone'],moving:['Femur','Tibia','Fibula','Patella'],
  description:'Iliopsoas helps lift the thigh. Gluteus maximus helps bring it back into extension.',
  muscles:[
   ['Iliopsoas',[-61,-122,925],[-80,-91,778],16,'#d46f57'],
   ['Gluteus maximus',[-71,-32,909],[-104,-42,733],28,'#875b9e']
  ]
 },{
  id:'knee',title:'Knee flexion and extension',max:120,axis:'x',direction:1,pivot:[-87,-75,411],
  fixed:['Femur'],moving:['Tibia','Fibula'],
  description:'The hamstrings bend the knee. The quadriceps extend it through the patellar tendon.',
  muscles:[
   ['Biceps femoris (short head)',[-104,-48,675],[-108,-44,376],14,'#d46f57'],
   ['Quadriceps–patellar tendon path',[-91,-122,685],[-79,-104,379],24,'#875b9e']
  ]
 },{
  id:'ankle',title:'Ankle dorsiflexion and plantarflexion',min:-35,max:20,axis:'x',direction:-1,pivot:[-76,-66,63],
  fixed:['Tibia','Fibula'],moving:['Talus','Calcaneus'],includeFoot:true,
  description:'Tibialis anterior lifts the foot. The calf muscles point the foot down through the Achilles tendon.',
  muscles:[
   ['Tibialis anterior',[-85,-106,331],[-60,-128,33],13,'#d46f57'],
   ['Calf–Achilles tendon path',[-91,-34,330],[-84,-11,15],18,'#875b9e']
  ]
 },
 {
  id:'shoulder-flexion',title:'Shoulder flexion and extension',min:-35,max:90,axis:'x',direction:-1,pivot:[-162,-68,1326],
  fixed:['Scapula','Clavicle'],moving:['Humerus',...forearm],
  description:'The anterior deltoid raises the upper arm forward. The posterior deltoid draws it back.',
  muscles:[
   ['Anterior deltoid',[-145,-92,1353],[-186,-75,1208],18,A],
   ['Posterior deltoid',[-132,-32,1339],[-199,-49,1208],17,B]
  ]
 },{
  id:'shoulder-rotation',title:'Shoulder internal and external rotation',min:-45,max:45,axis:[-.23,-.03,-.97],direction:1,pivot:[-162,-68,1326],
  fixed:['Scapula','Clavicle'],moving:['Humerus',...forearm],
  description:'Subscapularis contributes to internal rotation. Infraspinatus contributes to external rotation.',
  muscles:[
   ['Subscapularis',[-123,-66,1280],[-165,-87,1315],14,A],
   ['Infraspinatus',[-122,-30,1284],[-174,-55,1322],15,B]
  ]
 },{
  id:'forearm-rotation',title:'Forearm pronation and supination',min:-40,max:50,axis:[-.17,-.11,-.98],direction:1,pivot:[-232,-92,1035],
  fixed:['Ulna'],moving:['Radius'],includeHand:true,
  description:'The radius turns around the ulna. Pronator teres helps the radius cross the ulna. The supinator helps return the bones to a parallel position.',
  muscles:[
   ['Pronator teres',[-205,-97,1050],[-239,-109,936],10,A],
   ['Supinator',[-222,-52,1053],[-238,-68,1009],8,B]
  ]
 },{
  id:'wrist',title:'Wrist flexion and extension',min:-60,max:65,axis:'x',direction:-1,pivot:[-253,-119,815],
  fixed:forearm,moving:[],includeHand:true,
  description:'Wrist flexors bend the palm toward the forearm. Wrist extensors lift the back of the hand.',
  muscles:wristFlexors
 },{
  id:'wrist-deviation',title:'Wrist radial and ulnar deviation',min:-30,max:20,axis:'y',direction:1,pivot:[-253,-119,815],
  fixed:forearm,moving:[],includeHand:true,
  description:'Radial deviation moves the hand toward the thumb. Ulnar deviation moves it toward the little finger.',
  muscles:[
   ['Flexor carpi radialis',[-221,-112,1007],[-274,-131,790],10,A],
   ['Flexor carpi ulnaris',[-204,-57,1046],[-240,-132,804],9,B]
  ]
 },{
  id:'index-finger',title:'Index finger flexion and extension',min:-15,max:80,axis:'x',direction:-1,pivot:[-285,-139,730],
  axial:true,fixed:['Right second metacarpal bone','Right third metacarpal bone'],
  moving:['Proximal phalanx of right index finger','Middle phalanx of right index finger','Distal phalanx of right index finger'],
  description:'This demo bends the index finger at the knuckle. The flexor and extensor tendons run along opposite sides.',
  muscles:[
   ['Flexor tendon path',[-274,-143,792],[-294,-157,693],4,A],
   ['Extensor tendon path',[-268,-116,789],[-301,-147,692],3.5,B]
  ]
 },{
  id:'thumb',title:'Thumb opposition',max:38,axis:[-.38,.81,.44],direction:1,pivot:[-277,-123,803],
  axial:true,fixed:['Right trapezium','Right second metacarpal bone','Right third metacarpal bone'],
  moving:['Right first metacarpal bone','Proximal phalanx of right thumb','Distal phalanx of right thumb'],
  description:'Opposition brings the thumb across the palm toward the fingers. Opponens pollicis helps turn the thumb metacarpal.',
  muscles:[
   ['Opponens pollicis',[-272,-137,803],[-293,-147,773],7,A]
  ]
 },{
  id:'jaw',title:'Jaw opening and closing',max:25,axis:'x',direction:1,pivot:[0,-105,1503],
  axial:true,fixed:['Right temporal bone','Left temporal bone','Frontal bone'],moving:['Mandible'],
  description:'The mandible lowers as the mouth opens. The masseter elevates it when the jaw closes.',
  muscles:[
   ['Right masseter',[-50,-142,1507],[-42,-132,1450],11,A],
   ['Left masseter',[49,-142,1508],[41,-132,1450],11,B]
  ]
 },{
  id:'neck-nod',title:'Head nodding and extension',min:-22,max:22,axis:'x',direction:1,pivot:[0,-77,1485],
  axial:true,fixed:['Atlas','Axis','Third cervical vertebra'],moving:skull,
  description:'The head nods at the joints between the occiput and atlas. Other cervical joints contribute to larger movements.',
  muscles:neckMuscles
 },{
  id:'neck-turn',title:'Upper neck rotation',min:-35,max:35,axis:'z',direction:1,pivot:[0,-78,1477],
  axial:true,fixed:['Axis','Third cervical vertebra'],moving:['Atlas',...skull],
  description:'The atlas and skull rotate together around the dens of the axis.',
  muscles:neckMuscles
 },{
  id:'hip-abduction',title:'Hip abduction and adduction',min:-15,max:45,axis:'y',direction:1,pivot:[-57,-71,815],
  fixed:['Hip bone'],moving:leg,
  description:'Gluteus medius moves the thigh out to the side. The adductors draw it inward.',
  muscles:[
   ['Gluteus medius',[-109,-54,927],[-107,-56,817],20,A],
   ['Adductor longus',[-24,-107,794],[-62,-87,548],17,B]
  ]
 },{
  id:'foot-inversion',title:'Foot inversion and eversion',min:-15,max:25,axis:'y',direction:1,pivot:[-72,-61,43],
  fixed:['Tibia','Fibula','Talus'],moving:['Calcaneus'],includeFoot:true,
  description:'Tibialis posterior assists inversion. The fibularis muscles evert the foot.',
  muscles:[
   ['Tibialis posterior path',[-79,-52,304],[-61,-131,27],11,A],
   ['Fibularis longus path',[-113,-46,302],[-101,-119,14],10,B]
  ]
 },{
  id:'great-toe',title:'Great toe flexion and extension',min:-25,max:45,axis:'x',direction:-1,pivot:[-77,-178,9],
  axial:true,fixed:['Right first metatarsal bone','Right second metatarsal bone'],
  moving:['Proximal phalanx of right big toe','Distal phalanx of right big toe'],
  description:'The great toe bends through the first metatarsophalangeal joint. Extensor hallucis longus lifts it and flexor hallucis longus bends it down.',
  muscles:[
   ['Extensor hallucis tendon path',[-71,-118,28],[-77,-211,5],3.5,A],
   ['Flexor hallucis tendon path',[-71,-119,9],[-78,-213,-4],3.5,B]
  ]
 }
,
 {
  id:'index-pip',title:'Index finger middle joint flexion',max:95,axis:'x',direction:-1,pivot:[-300,-153,699],
  axial:true,fixed:['Proximal phalanx of right index finger','Right second metacarpal bone'],
  moving:['Middle phalanx of right index finger','Distal phalanx of right index finger'],
  description:'At the proximal interphalangeal joint, flexor digitorum superficialis bends the middle phalanx.',
  muscles:[
   ['Flexor digitorum superficialis tendon',[-281,-143,736],[-304,-161,686],3.5,A],
   ['Extensor expansion',[-284,-129,730],[-301,-151,686],3,B]
  ]
 },{
  id:'thumb-ip',title:'Thumb tip flexion and extension',min:-10,max:65,axis:[.75,-.53,-.39],direction:-1,pivot:[-313,-156,750],
  axial:true,fixed:['Right first metacarpal bone','Proximal phalanx of right thumb'],
  moving:['Distal phalanx of right thumb'],
  description:'Flexor pollicis longus bends the thumb tip. Extensor pollicis longus straightens it.',
  muscles:[
   ['Flexor pollicis longus tendon',[-290,-150,786],[-319,-166,735],3.6,A],
   ['Extensor pollicis longus tendon',[-293,-135,790],[-318,-151,737],3.2,B]
  ]
 },{
  id:'neck-side',title:'Neck side bending',min:-30,max:30,axis:'y',direction:1,pivot:[0,-63,1405],
  axial:true,fixed:['Seventh cervical vertebra','Sixth cervical vertebra'],
  moving:['Fifth cervical vertebra','Fourth cervical vertebra','Third cervical vertebra','Axis','Atlas',...skull],
  description:'The neck tilts toward one shoulder. Sternocleidomastoid and the scalenes can assist lateral flexion.',
  muscles:[
   ['Right scalene path',[-51,-27,1360],[-28,-54,1451],11,A],
   ['Left scalene path',[51,-27,1360],[26,-54,1451],11,B]
  ]
 },{
  id:'lumbar',title:'Lumbar flexion and extension',min:-18,max:35,axis:'x',direction:1,pivot:[0,-67,928],
  axial:true,fixed:['Sacrum','Fifth lumbar vertebra'],
  moving:['First lumbar vertebra','Second lumbar vertebra','Third lumbar vertebra','Fourth lumbar vertebra','Twelfth thoracic vertebra'],
  description:'The lumbar spine bends forward and straightens. The back extensors help return the trunk upright.',
  muscles:[
   ['Right erector spinae path',[-39,-22,906],[-40,-19,1080],15,A],
   ['Left erector spinae path',[39,-22,906],[40,-19,1080],15,B]
  ]
 },{
  id:'hip-rotation',title:'Hip internal and external rotation',min:-35,max:35,axis:[-.09,.02,-.995],direction:1,pivot:[-57,-71,815],
  fixed:['Hip bone'],moving:leg,
  description:'The femur rotates at the hip. Piriformis and other deep muscles contribute to outward rotation.',
  muscles:[
   ['Piriformis',[-28,-31,870],[-101,-47,815],11,A],
   ['Gluteus minimus path',[-88,-71,899],[-98,-76,818],13,B]
  ]
 }

]

export const blenderMotions=[
 {id:'blender-elbow',title:'Elbow flexion · 3D muscle rig',description:'Compare the biceps heads and brachialis at the front of the arm with the triceps heads at the back.',initialYaw:1.02},
 {id:'blender-shoulder',title:'Shoulder abduction · 3D muscle rig',label:'Abduction progress',description:'Follow the three parts of the deltoid and see how they sit around the rotator cuff as the arm lifts.',initialYaw:.25},
 {id:'blender-knee-flexion',title:'Knee flexion · 3D muscle rig',description:'Follow the quadriceps and hamstrings as the tibia and fibula move around the knee.',initialYaw:1.06}
].map(item=>({...item,control:item.label||'Flexion progress',min:0,max:100,layers:['Bones','Muscle meshes']}))

const regions=[
 ['Blender muscle rigs',blenderMotions.map(item=>item.id)],
 ['Coordinated movements',['breathing','chewing','grasp','walking','heel-raise']],
 ['Shoulder and arm',['shoulder','shoulder-flexion','shoulder-rotation','elbow','forearm-rotation']],
 ['Wrist and hand',['wrist','wrist-deviation','index-finger','index-pip','thumb','thumb-ip']],
 ['Head and spine',['jaw','neck-nod','neck-turn','neck-side','lumbar']],
 ['Hip, leg and foot',['hip','hip-abduction','hip-rotation','knee','ankle','foot-inversion','great-toe']]
]

const subtract=(a,b)=>a.map((value,index)=>value-b[index])
const add=(a,b)=>a.map((value,index)=>value+b[index])
const scale=(v,n)=>v.map(value=>value*n)
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const normalize=v=>scale(v,1/Math.hypot(...v))
const columns=(x,y,z,offset)=>[...x,0,...y,0,...z,0,...offset,1]

const axes={x:[1,0,0],y:[0,1,0],z:[0,0,1]}
function turn(axis,angle,point){
 const unit=axes[axis]||normalize(axis)
 const cosine=Math.cos(angle),sine=Math.sin(angle)
 const along=unit.reduce((sum,value,index)=>sum+value*point[index],0)
 return add(add(scale(point,cosine),scale(cross(unit,point),sine)),scale(unit,along*(1-cosine)))
}

function hinge(demo,angle){
 const orient=point=>turn(demo.axis,angle,point)
 return columns(orient([1,0,0]),orient([0,1,0]),orient([0,0,1]),subtract(demo.pivot,orient(demo.pivot)))
}

function muscleShape([name,,,radius,color]){
 const v=[],f=[],rings=12,sides=12
 for(let i=0;i<=rings;i++){
  const z=i/rings,r=radius*(.08+.92*Math.sin(Math.PI*z)**.84)
  for(let j=0;j<sides;j++){
   const angle=j/sides*2*Math.PI
   v.push([r*Math.cos(angle),r*Math.sin(angle),z])
   if(i){
    const here=i*sides+j,next=i*sides+(j+1)%sides
    f.push([here-sides,next-sides,next],[here-sides,next,here])
   }
  }
 }
 return {name,color,v,f,schematic:true}
}

function musclePose(demo,angle,[,origin,insertion]){
 const end=add(demo.pivot,turn(demo.axis,angle,subtract(insertion,demo.pivot)))
 return muscleSpan(origin,insertion,end)
}

function muscleSpan(origin,insertion,end){
 const lengthAxis=subtract(end,origin),unit=normalize(lengthAxis)
 const width=normalize(cross(unit,Math.abs(unit[0])<.9?[1,0,0]:[0,1,0]))
 const depth=cross(unit,width)
 const bulge=Math.min(1.45,Math.sqrt(Math.hypot(...subtract(insertion,origin))/Math.hypot(...lengthAxis)))
 return columns(scale(width,bulge),scale(depth,bulge),lengthAxis,origin)
}

function model(demo,skeleton){
 const boneName=name=>(demo.axial?name:'Right '+name).toLowerCase()
 const fixed=new Set(demo.fixed.map(boneName))
 const moving=new Set(demo.moving.map(boneName))
 if(demo.includeHand){
  const handBone=/metacarpal|scaphoid|lunate|triquetral|pisiform|trapeziu|trapezoid|capitate|hamate|phalanx/i
  for(const {name,v} of skeleton){
   if(/right/i.test(name)&&handBone.test(name)&&v.every(point=>point[2]>610&&point[2]<830))moving.add(name.toLowerCase())
  }
 }
 if(demo.includeFoot){
  for(const {name,v} of skeleton){
   if(/right/i.test(name)&&/cuneiform|cuboid|navicular|metatarsal|phalanx/i.test(name)&&v.every(point=>point[2]<65))moving.add(name.toLowerCase())
  }
 }
 const bones=skeleton.filter(part=>fixed.has(part.name.toLowerCase())||moving.has(part.name.toLowerCase()))
 const missing=[...fixed,...moving].filter(name=>!bones.some(bone=>bone.name.toLowerCase()===name))
 if(missing.length)throw Error('Joint geometry unavailable: '+missing.join(', '))
 const muscles=demo.muscles.map(muscleShape)
 const parts=[...bones,...muscles]
 const bounds=[[Infinity,Infinity,Infinity],[-Infinity,-Infinity,-Infinity]]
 const first=demo.min||0
 for(let sample=0;sample<=16;sample++){
  const angle=(first+(demo.max-first)*sample/16)*demo.direction*Math.PI/180
  for(const bone of bones){
   for(const point of bone.v){
    const coords=moving.has(bone.name.toLowerCase())?add(demo.pivot,turn(demo.axis,angle,subtract(point,demo.pivot))):point
    coords.forEach((value,axis)=>{
     bounds[0][axis]=Math.min(bounds[0][axis],value-25)
     bounds[1][axis]=Math.max(bounds[1][axis],value+25)
    })
   }
  }
 }
 return {parts,bounds,pose(degrees){
  const angle=degrees*demo.direction*Math.PI/180
  const transform=hinge(demo,angle)
  return [...bones.map(bone=>moving.has(bone.name.toLowerCase())?transform:null),...demo.muscles.map(muscle=>musclePose(demo,angle,muscle))]
 }}
}

const coordinatedDemos=[
 {id:'breathing',title:'Quiet breathing',description:'During inhalation the diaphragm contracts and descends, and the rib cage expands. The lungs expand as the chest enlarges.',control:'Inhalation',layers:['Rib cage','Diaphragm and intercostals','Lungs and trachea'],sources:['system-skeletal','system-muscular','respiratory'],build:breathing},
 {id:'chewing',title:'Chewing cycle',description:'The jaw opens, shifts slightly to the side and closes. The masseter and temporalis elevate the mandible during closure.',control:'Cycle position',layers:['Jaw and teeth','Muscle paths'],sources:['system-skeletal','system-respiratory'],build:chewing},
 {id:'grasp',title:'Finger flexion during a grasp',description:'The knuckles and both finger joints bend together. The thumb moves toward the fingers. Flexor tendons transmit the pull along the palm.',control:'Grasp closure',layers:['Hand bones','Flexor tendon paths'],sources:['system-skeletal'],build:grasp},
 {id:'walking',title:'Walking gait cycle',description:'Compare both legs over a simplified stride. The hip moves the thigh, the knee bends during swing, and the ankle changes angle as the foot clears the ground.',control:'Stride position',layers:['Pelvis and leg bones','Muscle paths'],sources:['system-skeletal'],build:walking},
 {id:'heel-raise',title:'Heel raise and calf action',description:'The gastrocnemius and soleus pull through the Achilles tendon. The heel rises as the ankle plantarflexes and the toes stay near the floor.',control:'Heel raise',layers:['Lower-leg and foot bones','Muscle paths'],sources:['system-skeletal'],build:heelRaise}
].map(demo=>({...demo,min:0,max:100,cycle:demo.id==='walking'||demo.id==='chewing'}))

const partLayer=(parts,layer)=>parts.map(part=>({...part,layer}))
const radians=degrees=>degrees*Math.PI/180
const rotateAbout=(axis,degrees,pivot)=>hinge({axis,pivot},radians(degrees))
function mapPoint(matrix,point){
 if(!matrix)return point
 return [0,1,2].map(index=>matrix[index]*point[0]+matrix[index+4]*point[1]+matrix[index+8]*point[2]+matrix[index+12])
}
function combine(outer,inner){
 const translation=mapPoint(outer,inner.slice(12,15))
 const base=outer.slice(12,15)
 return columns(...[0,4,8].map(i=>subtract(mapPoint(outer,inner.slice(i,i+3)),base)),translation)
}
function scaleAbout(x,y,z,pivot,shift=[0,0,0]){
 return columns([x,0,0],[0,y,0],[0,0,z],add(shift,[pivot[0]*(1-x),pivot[1]*(1-y),pivot[2]*(1-z)]))
}
function partPivot(part,atTop){
 const limit=(atTop?Math.max:Math.min)(...part.v.map(point=>point[2]))
 const nearby=part.v.filter(point=>Math.abs(point[2]-limit)<4)
 return nearby.reduce((sum,point)=>add(sum,scale(point,1/nearby.length)),[0,0,0])
}
function configuredModel(parts,pose){
 if(!parts.length)throw Error('This movement has no matching geometry.')
 const bounds=[[Infinity,Infinity,Infinity],[-Infinity,-Infinity,-Infinity]]
 for(let sample=0;sample<=12;sample++){
  const transforms=pose(sample*100/12)
  for(const [index,part] of parts.entries()){
   if(part.schematic)continue
   for(const point of part.v){
    const positioned=mapPoint(transforms[index],point)
    positioned.forEach((value,axis)=>{
     bounds[0][axis]=Math.min(bounds[0][axis],value-15)
     bounds[1][axis]=Math.max(bounds[1][axis],value+15)
    })
   }
  }
 }
 return {parts,bounds,pose}
}

function breathing([skeleton,muscles,respiratory]){
 const ribs=partLayer(skeleton.filter(part=>/\b(?:rib|sternum|xiphoid)\b/i.test(part.name)),0)
 const respiratoryMuscles=partLayer(muscles.filter(part=>/^diaphragm$|intercostal muscle/i.test(part.name)),1)
 const organs=partLayer(respiratory,2)
 const parts=[...ribs,...respiratoryMuscles,...organs]
 return configuredModel(parts,value=>{
  const inhale=value/100
  const chest=scaleAbout(1+.075*inhale,1+.055*inhale,1,[0,-55,1190],[0,-3*inhale,5*inhale])
  const lungs=scaleAbout(1+.055*inhale,1+.04*inhale,1+.09*inhale,[0,-75,1300])
  const diaphragm=scaleAbout(1+.05*inhale,1+.04*inhale,1-.18*inhale,[0,-72,1110],[0,0,-9*inhale])
  return parts.map(part=>part.name==='Diaphragm'?diaphragm:part.name==='Trachea'?null:part.layer===2?lungs:chest)
 })
}

function chewing([skeleton,respiratory]){
 const bones=partLayer(skeleton.filter(part=>/^(?:mandible|(?:left|right) temporal bone|maxilla|(?:left|right) maxilla)$/i.test(part.name)),0)
 const teeth=partLayer(respiratory.filter(part=>/\btooth$/i.test(part.name)),0)
 const paths=[
  ['Right masseter',[-50,-143,1507],[-43,-134,1452],11,A],
  ['Left masseter',[50,-143,1507],[43,-134,1452],11,A],
  ['Right temporalis path',[-60,-83,1553],[-41,-132,1482],8,B],
  ['Left temporalis path',[60,-83,1553],[41,-132,1482],8,B]
 ]
 const structures=[...bones,...teeth]
 const parts=[...structures,...partLayer(paths.map(muscleShape),1)]
 return configuredModel(parts,value=>{
  const phase=value*Math.PI*2/100
  const opening=(1-Math.cos(phase))*.5
  const hingePose=rotateAbout('x',15*opening,[0,-105,1503])
  const jaw=combine(scaleAbout(1,1,1,[0,0,0],[3.5*Math.sin(phase)*opening,-4*opening,-2*opening]),hingePose)
  return [...structures.map(part=>/mandible| lower .*tooth/i.test(part.name)?jaw:null),
   ...paths.map(([,start,end])=>muscleSpan(start,end,mapPoint(jaw,end)))]
 })
}

function grasp([skeleton]){
 const bones=partLayer(skeleton.filter(({name,v})=>/right/i.test(name)&&/metacarpal|phalanx|scaphoid|lunate|trapezium|capitate|hamate/i.test(name)&&v.every(point=>point[2]>610&&point[2]<830)),0)
 const digitNames=['thumb','index finger','middle finger','ring finger','little finger']
 const digits=digitNames.map(name=>['proximal','middle','distal'].map(type=>bones.find(part=>part.name.toLowerCase()===type+' phalanx of right '+name)).filter(Boolean))
 const tendons=digits.map((digit,index)=>{
  const origin=add(partPivot(digit[0],true),[0,-7,31])
  const end=add(partPivot(digit.at(-1),false),[0,-4,4])
  return ['Flexor tendon · '+digitNames[index],origin,end,2.8,index%2?B:A]
 })
 const parts=[...bones,...partLayer(tendons.map(muscleShape),1)]
 return configuredModel(parts,value=>{
  const bent=new Map()
  const closure=value/100
  for(const [index,digit] of digits.entries()){
   let accumulated
   for(const [joint,bone] of digit.entries()){
    const angle=(index===0?[28,37]:[55,76,37])[joint]*closure
    const rotation=rotateAbout(index===0?[.8,-.55,.1]:'x',-angle,partPivot(bone,true))
    accumulated=accumulated?combine(accumulated,rotation):rotation
    bent.set(bone,accumulated)
   }
  }
  return [...bones.map(bone=>bent.get(bone)),...tendons.map(([,origin,end],index)=>muscleSpan(origin,end,mapPoint(bent.get(digits[index].at(-1)),end)))]
 })
}

function legBones(skeleton,sides){
 return partLayer(skeleton.filter(({name,v})=>sides.some(side=>name.toLowerCase().includes(side))&&(
  /hip bone|femur|tibia|fibula|patella|talus|calcaneus/i.test(name)||
  (/metatarsal|cuneiform|navicular|cuboid|phalanx/i.test(name)&&v.every(point=>point[2]<65)))),0)
}

function walking([skeleton]){
 const sides=['left','right']
 const bones=legBones(skeleton,sides)
 const paths=sides.flatMap((side,index)=>{
  const sign=index===0?1:-1
  const label=side==='left'?'Left ':'Right '
  return [
   [label+'quadriceps path',[sign*102,-112,715],[sign*80,-110,369],19,A],
   [label+'hamstring path',[sign*104,-48,673],[sign*108,-45,374],15,B]
  ]
 })
 const parts=[...bones,...partLayer(paths.map(muscleShape),1)]
 return configuredModel(parts,value=>{
  const phase=value*2*Math.PI/100
  const matrices=sides.map((side,index)=>{
   const wave=phase+index*Math.PI,direction=index===0?1:-1
   const swing=Math.max(0,Math.sin(wave))
   const hip=rotateAbout('x',-21*Math.cos(wave),[57*direction,-71,815])
   const knee=combine(hip,rotateAbout('x',7+55*swing,[87*direction,-75,411]))
   const ankle=combine(knee,rotateAbout('x',-11*Math.cos(wave),[76*direction,-66,63]))
   return {hip,knee,ankle}
  })
  return [...bones.map(bone=>{
   const side=/left/i.test(bone.name)?0:1
   const {hip,knee,ankle}=matrices[side]
   if(/hip bone/i.test(bone.name))return null
   if(/femur|patella/i.test(bone.name))return hip
   if(/tibia|fibula/i.test(bone.name))return knee
   return ankle
  }),...paths.map(([,origin,end],index)=>{
   const {hip,knee}=matrices[Math.floor(index/2)]
   return muscleSpan(mapPoint(hip,origin),mapPoint(hip,end),mapPoint(knee,end))
  })]
 })
}

function heelRaise([skeleton]){
 const bones=legBones(skeleton,['right']).filter(part=>!/hip bone|patella|femur/i.test(part.name))
 const paths=[
  ['Gastrocnemius–Achilles path',[-91,-37,333],[-84,-13,20],16,A],
  ['Soleus–Achilles path',[-96,-46,268],[-82,-11,20],13,B]
 ]
 const parts=[...bones,...partLayer(paths.map(muscleShape),1)]
 return configuredModel(parts,value=>{
  const rise=value/100
  const foot=rotateAbout('x',27*rise,[-90,-170,8])
  const ankle=[-76,-66,63]
  const shin=combine(scaleAbout(1,1,1,[0,0,0],subtract(mapPoint(foot,ankle),ankle)),rotateAbout('x',4*rise,ankle))
  return [...bones.map(part=>/tibia|fibula/i.test(part.name)?shin:/phalanx/i.test(part.name)?null:foot),
   ...paths.map(([,origin,end])=>muscleSpan(mapPoint(shin,origin),mapPoint(shin,end),mapPoint(foot,end)))]
 })
}

const originalMotions=[...demos,...coordinatedDemos]
export const anatomyMotions=[...blenderMotions,...originalMotions]

export function motionRecipes(load){
 return originalMotions.map(demo=>{
  const geometry=(demo.sources||['system-skeletal']).map(load)
  const {parts,bounds,pose}=demo.build?demo.build(geometry):model(demo,geometry[0])
  const min=demo.min||0
  const poses=Array.from({length:25},(_,i)=>pose(min+(demo.max-min)*i/24))
  return {id:demo.id,title:demo.title,parts,bounds,poses,cycle:!!demo.cycle}
 })
}

function sampledPose({poses},fraction){
 const frame=Math.max(0,Math.min(1,fraction))*(poses.length-1)
 const lower=Math.floor(frame),upper=Math.min(lower+1,poses.length-1),blend=frame-lower
 return poses[lower].map((matrix,index)=>matrix?.map((value,i)=>value+(poses[upper][index][i]-value)*blend)||null)
}

export async function mountAnatomyMotion(host,id){
 host.className='atlas anatomy-motion'
 const allDemos=[...demos,...coordinatedDemos,...blenderMotions]
 const demo=allDemos.find(item=>item.id===id)||demos[0]
 const isBaked=blenderMotions.includes(demo)
 const response=await fetch('/anatomy/'+(isBaked?demo.id:'blender-atlas/motion-'+demo.id)+'.json')
 if(!response.ok)throw Error('Could not load offline movement geometry.')
 const geometry=await response.json()
 if(!host.isConnected)return
 const {parts,bounds}=geometry
 const layers=demo.layers||['Bones','Muscle paths']
 const unit=isBaked||demo.build?'%':'°'
 host.innerHTML=`<a class="textlink" href="#anatomy">‹ Anatomy explorer</a>
 <h1>Muscle and joint motion</h1>
 <div class="atlas-controls"><label for="anatomy-movement">Movement</label><select id="anatomy-movement" data-movement>${regions.map(([label,ids])=>'<optgroup label="'+label+'">'+ids.map(key=>{const item=allDemos.find(demo=>demo.id===key);return '<option value="'+item.id+'">'+esc(item.title)+'</option>'}).join('')+'</optgroup>').join('')}</select></div>
 <div class="atlas-layout">
  <section class="atlas-stage">
   <canvas tabindex="0" aria-label="Animated anatomy. Drag to rotate, or use the arrow keys."></canvas>
   <div class="atlas-camera">
    <button type="button" data-play-motion>Play</button>
    <label>${esc(demo.control||'Joint angle')} <input data-motion-angle type="range" min="${demo.min||0}" max="${demo.max}" value="0"></label>
    <output data-angle-output aria-live="off">0${unit}</output>
    <button type="button" data-reset-motion>Reset motion</button>
    <label>Speed <select data-motion-speed><option value=".5">½×</option><option value="1" selected>1×</option><option value="1.5">1½×</option></select></label>
   </div>
   <output class="structure-label" data-model-label hidden></output>${anatomyControls}
  </section>
  <aside><h2>${esc(demo.title)}</h2><p>${esc(demo.description)}</p>
   <fieldset><legend>Layers</legend>${layers.map((name,index)=>'<label><input type="checkbox" checked data-motion-layer="'+index+'"> '+esc(name)+'</label>').join('')}</fieldset>
   <div class="atlas-parts"></div><p role="status">Select a structure to highlight it.</p>
   <small>${isBaked?'Blender armature with simplified muscle attachments.':'Animated in Blender with simplified joint motion and muscle paths.'}</small>
  </aside>
 </div><small class="atlas-credit">Geometry adapted from BodyParts3D, © The Database Center for Life Science, CC BY 4.0.</small>`
 const find=selector=>host.querySelector(selector)
 find('[data-movement]').value=demo.id
 find('[data-movement]').onchange=event=>{location.hash='anatomy/motion-'+event.target.value}
 const canvas=find('canvas'),slider=find('[data-motion-angle]'),output=find('[data-angle-output]')
 const speed=find('[data-motion-speed]')
 const play=find('[data-play-motion]'),layerToggles=[...host.querySelectorAll('[data-motion-layer]')]
 let viewer,animateId,lastTime,phase=0,playing=false
 function select(index){
  viewer.select(index,false)
  find('[role=status]').textContent=parts[index].name
  const label=find('[data-model-label]');label.textContent=parts[index].name;label.hidden=false
  for(const button of host.querySelectorAll('[data-motion-part]'))button.setAttribute('aria-pressed',String(Number(button.dataset.motionPart)===index))
 }
 try{viewer=anatomyView(canvas,parts,select,{motion:!isBaked,baked:isBaked?geometry:undefined,bounds,initialYaw:demo.initialYaw??(demo.axis==='x'?1.03:.34)})}
 catch{
  const error=document.createElement('p')
  error.textContent='This device could not open the 3D motion viewer.'
  find('.atlas-stage').replaceChildren(error)
  find('fieldset').hidden=true
  return
 }
 parts.forEach((part,index)=>{
  const button=document.createElement('button')
  button.type='button'
  button.textContent=part.name
  button.dataset.motionPart=index
  button.setAttribute('aria-pressed','false')
  button.onclick=()=>select(index)
  find('.atlas-parts').append(button)
 })
 const updateVisibility=()=>{
  const hidden=parts.flatMap((part,index)=>layerToggles[part.layer??Number(Boolean(part.schematic))].checked?[]:[index])
  viewer.visibility(hidden)
  for(const index of parts.keys())find('[data-motion-part="'+index+'"]').hidden=hidden.includes(index)
 }
 for(const toggle of layerToggles)toggle.onchange=updateVisibility
 function update(value){
  const degrees=Math.round(value)
  slider.value=degrees
  output.value=degrees+unit
  if(isBaked)viewer.setFrame(degrees/100)
  else viewer.setPose(sampledPose(geometry,(degrees-(demo.min||0))/(demo.max-(demo.min||0))))
 }
 function stop(){
  playing=false
  lastTime=undefined
  cancelAnimationFrame(animateId)
  play.textContent='Play'
 }
 function animate(time){
  if(lastTime!==undefined)phase+=Math.min(time-lastTime,80)*2*Math.PI*Number(speed.value)/3700
  lastTime=time
  const min=demo.min||0
  update(demo.cycle?phase*100/(2*Math.PI)%100:min+(demo.max-min)*(1-Math.cos(phase))/2)
  animateId=requestAnimationFrame(animate)
 }
 play.onclick=()=>{
  if(playing){stop();return}
  const min=demo.min||0
  const fraction=(Number(slider.value)-min)/(demo.max-min)
  phase=demo.cycle?fraction*2*Math.PI:Math.acos(1-2*fraction)
  playing=true
  play.textContent='Pause'
  animateId=requestAnimationFrame(animate)
 }
 slider.oninput=()=>{stop();update(Number(slider.value))}
 find('[data-reset-motion]').onclick=()=>{stop();update(0)}
 const releaseControls=bindAnatomyControls(find('.atlas-stage'),viewer)
 update(0)
 return ()=>{stop();releaseControls();viewer.dispose()}
}
