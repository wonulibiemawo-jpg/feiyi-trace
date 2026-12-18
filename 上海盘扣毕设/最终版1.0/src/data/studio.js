import { works } from './pankou.js'
export const blank = { art: 5, garment: 0, pattern: 1, fabric: '#24534d', cord: '#f1cc90', x: 400, y: 328, size: 100 }
export function designWork(d,items=works){
  // Legacy designs only recorded the drawing number, so never guess between duplicates.
  if(d.workId)return items.find(w=>w.id===d.workId)
  const matches=items.filter(w=>w.art===d.art)
  return matches.length===1?matches[0]:undefined
}
export function validDesign(d,items=works) {
  return d && designWork(d,items)?.art === d.art && Number.isInteger(d.art) && [0,1].includes(d.garment) && [0,1].includes(d.pattern)
    && [d.fabric,d.cord].every(v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v))
    && [[d.x,240,560],[d.y,165,435],[d.size,55,130]].every(([v,a,b]) => Number.isInteger(v) && v >= a && v <= b)
}
export const sharedDraft = {}
