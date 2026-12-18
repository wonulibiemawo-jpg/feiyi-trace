// Classify the supplied material, independently of the drawing used to render it.
const studies=new Set(['corner','pipa-layer','cloud','twin','plum','diamond-loop','pinwheel-loop','bow-loop'])
const examples=new Set(['straight','flower','leaf'])
export function materialKind(work){
  if(work.film)return '实拍记录'
  if(studies.has(work.id))return '造型练习'
  if(examples.has(work.id))return '款式示意'
  return '补充资料'
}
export function materialSource(work){
  if(work.source)return work.source
  if(work.film)return '本站家庭实拍，说明根据制作过程整理。'
  if(studies.has(work.id))return '本站绘制的练习图，名称用于说明造型，不代表传统定名。'
  return '本站根据扣形绘制的结构示意，供观察和练习。'
}
