import {readFileSync} from 'node:fs'
import {anatomyCatalog} from '../public/anatomy.js'
import {motionRecipes} from '../public/anatomy-motion.js'

const cache=new Map()
function load(id){
 if(!cache.has(id))cache.set(id,JSON.parse(readFileSync(new URL('../public/anatomy/'+id+'.json',import.meta.url))))
 return cache.get(id)
}

const {entries}=anatomyCatalog(load('systems-index'))
const staticScenes=entries.filter(entry=>!entry.id.startsWith('blender-')).map(({pattern,...entry})=>({
 ...entry,
 // Keep the same anatomical names and filters used by the live catalog.
 names:pattern?load(entry.sources[0]).filter(part=>pattern.test(part.name)).map(part=>part.name):null
}))
process.stdout.write(JSON.stringify({staticScenes,motions:motionRecipes(load)}))
