import {experiments} from './science.js';

const guides=[
 ['chemstudio','Chemistry bench','chemistry chem lab liquid pour beaker burner heat vapour vapor dilution titration neutralisation reaction reagent chemistry rasayan','Open Chemistry bench, start a blank experiment or reopen your saved setup, then select a vessel. Use Add liquid and Tilt and pour to change the mixture. Record reading adds the current measurement to your observations.'],
 ['board','Whiteboard','board whiteboard pen draw erase notebook page toolbar likhna','Open Whiteboard to draw. Choose a pen and colour from its toolbar. Use My notebooks to find the saved pages.'],
 ['geometry','Geometry tools','geometry compass protractor ruler angle arc circle polygon construction','Open Geometry tools. Choose Compass to draw an arc, Ruler for a straight edge, or Protractor to measure an angle.'],
 ['graph3d','3D graphing','3d math3d surface vector sphere parametric xyz','Open 3D graphing. Enter a surface equation and drag to rotate. Use Advanced tools for parametric objects and vector fields.'],
 ['graphing','2D graphing',' plot graph equation function parabola sine graphing calculator','Open 2D graphing and enter y = x^2. Add another expression to compare curves. Drag the graph to pan or use the zoom controls.'],
 ['anatomy','Anatomy explorer','anatomy organ heart bone lungs body skeleton rotate biology','Open Anatomy explorer, choose a body system, then select a structure in the viewer to locate it. Drag to rotate the model.'],
 ['calculators','Calculators','calculator calculate grade calculator scientific keypad differential','Open Calculators and select a keypad, graphing tool, differential-equation solver or grade calculator.'],
 ['curriculum','Curriculum','curriculum syllabus cbse aktu university semester subject board syllabus pathyakram','Open Curriculum, select your board or university, then filter by class or academic session. Open PDF uses a copy stored on this device.'],
 ['simulations','Omni Physics Lab','simulation experiment physics laboratory labs practical experiment project omniboard','Open Omni Physics Lab, choose a subject and select an experiment. Browser experiments open in the player. Legacy topics also have browser activities.']
];
const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function projectAnswer(input,library=[]){
 const text=' '+norm(input)+' ';
 const matches=str=>text.includes(' '+norm(str)+' ');
 const lesson=experiments.filter(e=>matches(e.title)).sort((a,b)=>b.title.length-a.title.length)[0];
 if(lesson)return {answer:[lesson.description,lesson.formula,lesson.assumption,lesson.steps?.[0]].filter(Boolean).join('\n'),route:'simulations',title:'Omni Physics Lab'};
 const sim=library.filter(e=>matches(e.title)).sort((a,b)=>b.title.length-a.title.length)[0];
 if(sim)return {answer:'Find '+sim.title+' under '+sim.topic+' in Omni Physics Lab. '+(sim.format==='Java'?'Open its browser activity and demonstrate the controls to your class.':'Open the experiment, change one control at a time and compare the displayed measurements.'),route:'simulations/'+sim.id,title:sim.title};
 const ranked=guides.map(([route,title,keywords,answer])=>({route,title,answer,score:[...new Set(keywords.split(' '))].filter(matches).length})).sort((a,b)=>b.score-a.score);
 if(ranked[0].score)return ranked[0];
 return {answer:'I can help with OmniBoard tools and lab activities. Enter an experiment name, or ask how to use a tool such as the compass or chemistry bench.'};
}

export const tutorTopics=guides.map(([route,title,keywords,answer])=>({route,title,keywords,answer}));
