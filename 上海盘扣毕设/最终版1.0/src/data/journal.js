import { courses, featured } from './pankou.js'

export const dayKey = (offset=0) => new Date(Date.now()+8*3600000+offset*86400000).toISOString().slice(0,10)
export function changeJournal(book,input,lessons=courses){
  const {kind,id,index,text,avatar,nickname,seconds}=input
  const fail=()=>{throw Object.assign(new Error('请检查资料或学习记录。'),{status:400})}
  const valid=(str,len)=>typeof str==='string' && str.length<=len
  if(kind==='profile'){
    if(!valid(nickname,16)||!nickname.trim()||!valid(text,120)||!featured.some(w=>w.art===avatar)) fail()
    Object.assign(book,{nickname:nickname.trim(),bio:text.trim(),avatar})
  }else if(kind==='read'){
    if(!Array.isArray(input.keys)||input.keys.length>500||input.keys.some(k=>!valid(k,180))) fail()
    book.read=input.keys
  }else{
    const course=lessons.find(c=>c.id===id)
    if(!course||!Number.isInteger(index)||!course.steps[index]) fail()
    const key=id+':'+index
    if(kind==='note'){
      if(!valid(text,800)) fail()
      book.notes ||= {}
      if(text.trim()) book.notes[key]={id,index,text:text.trim(),date:dayKey()}
      else delete book.notes[key]
    }else if(kind==='study'){
      if(!Number.isInteger(seconds)||seconds<0||seconds>60) fail()
      book.last={id,index}
      const days=book.days ||= {}
      const day=days[dayKey()] ||= {seconds:0,ids:[]}
      day.seconds+=seconds
      if(!day.ids.includes(id)) day.ids.push(id)
    }else fail()
    if(kind==='note' && text.trim()) changeJournal(book,{kind:'study',id,index,seconds:0},lessons)
  }
  return book
}
