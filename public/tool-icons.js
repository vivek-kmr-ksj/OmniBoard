// Small original illustrations for the classroom tool trays.
const paths={
 File:['#627b86','M3 4h18v16H3z','M6 8h12M6 12h12M6 16h12'],
 Desktop:['#328ac2','M2 4h20v14H2z','M12 18v3m-5 0h10'],
 Toolbox:['#d69742','M3 8h18v13H3z','M8 8V5h8v3M3 12h18M10 12v3h4v-3'],
 Library:['#4e9ac0','M2 8h8l2 2h10l-3 10H2z','M5 8V4h13v5'],
 Search:['#63acd0','M3 10a7 7 0 1 0 14 0a7 7 0 1 0-14 0','M15 15l6 6'],
 Select:['#343a3c','M5 2l15 12-8 1-3 7z',''],
 Pen:['#db9f45','M3 21l2-7L17 2l5 5L10 19z','M5 14l5 5M15 5l5 5M3 21l4-2'],
 Erase:['#74b8e2','M2 14L14 2l8 8-12 12z','M7 9l8 8M3 15l7 6'],
 Shapes:['#e3b456','M3 4h11v11H3z M10 16a6 6 0 1 0 12 0a6 6 0 1 0-12 0',''],
 Pan:['#d7ccad','M6 13V8q1-3 3 0v4-8q1-3 3 0v8-9q2-2 3 0v9-6q2-2 3 0v7-3q2-2 3 1v5q-1 6-7 6-6 0-9-6L2 13q0-3 4 0z',''],
 Text:['#5b6579','M3 3h18v5h-3V6h-4v13h3v2H7v-2h3V6H6v2H3z',''],
 Undo:['#515859','M2 11l8-7v4q9-1 12 10-6-6-12-4v4z',''],
 Redo:['#515859','M22 11l-8-7v4Q5 7 2 18q6-6 12-4v4z',''],
 Add:['#53665b','M9 2h6v7h7v6h-7v7H9v-7H2V9h7z',''],
 Previous:['#75837d','M16 3L6 12l10 9z',''],Next:['#75837d','M8 3l10 9-10 9z',''],
 Pages:['#e2d2a8','M3 4h14v16H3z M7 2h14v16H7z','M10 7h8m-8 4h6'],
 Clock:['#8fb8c3','M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0','M12 5v7l5 3'],
 Timer:['#e4ac71','M4 14a8 8 0 1 0 16 0a8 8 0 1 0-16 0','M12 9v5l4-2M9 2h6m-3 0v3'],
 Calendar:['#d98770','M3 4h18v17H3z','M3 9h18M7 2v5m10-5v5M7 13h2m3 0h2m3 0h1m-11 4h2m3 0h2'],
 Spotlight:['#e0bb60','M4 13L16 2l6 7-12 10z','M4 13l6 6M3 14l-2 5m6 0-2 4'],
 Curtain:['#8099aa','M2 4h20v3H2z M4 7h16v9H4z','M12 16v4m-3 0h6'],
 Calculator:['#8db2a7','M5 2h14v20H5z','M8 5h8v4H8zM8 13h2m3 0h3m-8 4h2m3 0h3'],
 Camera:['#8698ab','M2 7h5l2-3h6l2 3h5v13H2z','M8 13a4 4 0 1 0 8 0a4 4 0 1 0-8 0'],
 Geometry:['#deb565','M2 19L18 3l5 5L7 24z','M8 13l3 3m1-7 3 3m1-7 3 3'],
 Laser:['#da9284','M3 20L15 8l3 3L6 23z','M18 4l2-3m1 7h3m-10-3-1-3']
}
export function toolArt(name){
 const art=paths[name];if(!art)return null
 const ns='http://www.w3.org/2000/svg'
 function node(tag,attrs){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n}
 const svg=node('svg',{viewBox:'0 0 24 24','aria-hidden':'true',class:'ob-art'})
 const id='g'+(++sequence),gradient=node('linearGradient',{id,x2:'0',y2:'1',gradientUnits:'objectBoundingBox'})
 for(const [offset,color] of [[0,'#fafcf9'],[.46,art[0]],[1,art[0]]])gradient.append(node('stop',{offset,'stop-color':color}))
 const defs=node('defs',{});defs.append(gradient);svg.append(defs,node('path',{d:art[1],fill:'url(#'+id+')',stroke:'#344447','stroke-width':1.1,'stroke-linejoin':'round'}))
 if(art[2])svg.append(node('path',{d:art[2],fill:'none',stroke:'#35464c','stroke-width':1.6,'stroke-linecap':'round'}))
 return svg
}
let sequence=0
