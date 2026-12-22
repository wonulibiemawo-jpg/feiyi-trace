import {computed} from 'vue'
import {demo,viewer,saveChange} from './demoStore'
import {changeJournal} from './journal'
export const book=computed(()=>demo.value.journals?.[viewer.value?.id] || {})
export function updateBook(input){
  const owner=viewer.value?.id
  if(!owner)return
  return saveChange('journal',{...input,owner},state=>{
    const journals=state.journals ||= {}
    changeJournal(journals[owner] ||= {},input)
  })
}
export const inbox=computed(()=>{
  const id=viewer.value?.id
  if(!id)return []
  const items=[]
  const state=demo.value
  for(const p of state.posts.filter(p=>p.owner===id)){
    if(p.status!=='pending') items.push({key:p.id+p.status+p.date,title:p.title,body:p.status==='approved'?'已通过审核':'退回修改 · '+p.reason,to:'/community/'+p.id+(p.status==='approved'?'':'/edit')})
    for(const c of state.comments.filter(c=>c.postId===p.id && c.owner!==id))
      items.push({key:c.id,title:p.title,body:c.author+' 留言了 · '+c.body,to:'/community/'+p.id})
  }
  for(const r of state.registrations.filter(r=>r.owner===id && r.status!=='cancelled')){
    const event=state.events.find(e=>e.id===r.eventId)
    if(event)items.push({key:event.id+event.time+r.status,title:event.title,body:r.status==='active'?'已报名 · '+event.time.replace('T',' '):'活动已取消',to:'/events/'+event.id})
  }
  return items.slice(-500).reverse().map(i=>({...i,unread:!book.value.read?.includes(i.key)}))
})
