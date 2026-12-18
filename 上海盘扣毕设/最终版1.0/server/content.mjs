import { randomUUID } from 'node:crypto'
import {resources,stepKey} from '../src/data/reviewLinks.js'
import { categories } from '../src/data/pankou.js'
import { films } from '../src/data/films.js'

function fail(message,status=400){throw Object.assign(new Error(message),{status})}
function text(value,max){
  if(typeof value!=='string'||!value.trim()||value.trim().length>max) fail('请填写必填文字，长度不超过 '+max+' 字。')
  return value.trim()
}

export async function editContent(db,state,{kind,course,id,remove,item={}}){
  if(!item||!['works','steps','questions'].includes(kind)) fail('请选择管理内容。')
  const lesson=state.courses.find(c=>c.id===course)
  if(kind==='steps'&&!lesson) fail('请选择课程。')
  const rows=kind==='steps'?lesson.steps:state[kind]
  const editing=id!==null && id!==undefined
  const index=kind==='steps'?id:rows.findIndex(v=>v.id===id)
  if(editing&&(!Number.isInteger(index)||!rows[index])) fail('该记录已经不存在。',404)
  const old=editing?rows[index]:null
  if(remove){
    if(!old) fail('请选择要删除的记录。')
    if(kind==='works'){
      if(old.film) fail('首页和实拍课程正在使用这款盘扣，请保留。',409)
      for(const [owner,ids] of Object.entries(state.favorites)) state.favorites[owner]=ids.filter(v=>v!==id)
      state.media=state.media.filter(m=>m.id!=='photo-'+id)
    }
    if(kind==='steps'){
      if(rows.length===1) fail('课程至少要保留一个步骤。',409)
      const prefix='step-'+course+'-'
      state.media=state.media.filter(m=>m.id!==prefix+index)
      for(const m of state.media){
        if(m.id.startsWith(prefix)&&Number(m.id.slice(prefix.length))>index)m.id=prefix+(Number(m.id.slice(prefix.length))-1)
      }
      for(const progress of Object.values(state.progress)){
        if(progress[course]) progress[course]=progress[course].filter(n=>n!==index).map(n=>n>index?n-1:n)
      }
      for(const {owner,data} of await db.all('SELECT owner,data FROM journals')){
        const book=JSON.parse(data)
        if(book.notes?.[course+':'+index]) fail('此步骤已有学员笔记，请修改内容并保留步骤。',409)
        if(book.last?.id===course){
          if(book.last.index===index) delete book.last
          else if(book.last.index>index) book.last.index--
        }
        if(book.notes){
          const notes={}
          for(const [key,note] of Object.entries(book.notes)){
            if(note.id===course&&note.index>index) notes[course+':'+(--note.index)]=note
            else notes[key]=note
          }
          book.notes=notes
        }
        await db.run('UPDATE journals SET data=? WHERE owner=?',JSON.stringify(book),owner)
      }
    }
    rows.splice(index,1)
    return {id}
  }
  const linked=state.courses.find(c=>c.id===item.course)
  if(kind!=='steps'&&!linked) fail('请选择关联课程。')
  let record
  if(kind==='works'){
    if(!categories.includes(item.category)||!Number.isInteger(item.art)||item.art<0||item.art>14) fail('分类或样式无效。')
    if(old?.film&&(old.art!==item.art||old.course!==item.course)) fail('请保留实拍款的原始关联。')
    const name=text(item.name,40)
    if(rows.some(w=>w!==old&&w.name===name)) fail('图鉴中已有同名盘扣。',409)
    record={id:old?.id??randomUUID(),name,category:item.category,art:item.art,course:item.course,
      feature:text(item.feature,500),use:text(item.use,500),source:text(item.source,150),film:!!old?.film}
  }else if(kind==='questions'){
    if(!Array.isArray(item.options)||![2,3].includes(item.options.length)||!Number.isInteger(item.answer)||item.answer<0||item.answer>=item.options.length) fail('请设置两个或三个选项并选出正确答案。')
    const options=item.options.map(v=>text(v,180))
    if(new Set(options).size!==options.length) fail('选项不能重复。')
    const target=item.reference??'course'
    if(typeof target!=='string'||(target!=='course'&&!Object.hasOwn(resources,target)&&!linked.steps.some((s,i)=>stepKey(s,i)===target)))fail('请选择有效的回看位置。')
    record={id:old?.id??randomUUID(),reference:target,course:item.course,prompt:text(item.prompt,300),options,answer:item.answer,explanation:text(item.explanation,500)}
  }else{
    record={...old,...(!old?{uid:randomUUID()}:{}),frame:old?.frame??null,art:old?.art??lesson.art,title:text(item.title,70),body:text(item.body,900),tip:text(item.tip,400)}
    if(lesson.film){
      record.practice=item.practice!==false
      const limit=state.media.find(m=>m.id==='video-'+course)?.duration||films.find(f=>f.id===lesson.film).duration
      if(!Number.isInteger(item.time)||item.time<0||item.time>limit) fail('请输入 0 至 '+limit+' 秒的时间点。')
      record.time=item.time
      record.frame=old?.frame??null
    }
  }
  if(editing) rows[index]=record
  else rows.push(record)
  
  return {id:record.id??rows.indexOf(record)}
}
