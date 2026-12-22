// Default references for the 31 original questions, including old answer snapshots.
// Numeric references use the original frame number, not the current display order.
const defaults = [
  'structure','history','history','structure',1,2,3,'course',
  1,1,2,3,3,2, 1,2,3,'butterfly',3,'catalog',
  1,4,1,2,4,1,2,4
]
const judgments={'judge-fit':2,'judge-flower':2,'judge-pipa':2}
export const resources={
  history:{to:'/history?year=2009',label:'历史长卷 · 2009 年名录'},
  structure:{to:'/#structure',label:'盘扣结构图解'},
  butterfly:{to:'/detail/butterfly',label:'蝴蝶扣图鉴'},
  catalog:{to:'/works',label:'盘扣分类图鉴'}
}
export function stepKey(step,index){
  return step.uid || 'frame-'+(step.frame??index)
}
export function reference(q){
  if(q.reference)return q.reference
  const value=defaults[Number(q.id)-1]??judgments[q.id]??'course'
  return typeof value==='number'?'frame-'+(value-1):value
}
export function reviewLink(q,lessons){
  const key=reference(q)
  if(Object.hasOwn(resources,key))return resources[key]
  const lesson=lessons.find(c=>c.id===q.course)
  if(!lesson)return {to:'/learn',label:'查看其他课程'}
  const index=lesson.steps.findIndex((s,i)=>stepKey(s,i)===key)
  const to='/learn/'+lesson.id
  if(index<0)return {to,label:'回看课程 · '+lesson.name}
  return {to:to+'?step='+(index+1)+'#current-step',label:'第 '+(index+1)+' 步 · '+lesson.steps[index].title}
}
