import { works,courses } from './pankou.js'
export const mediaTargets=(items=works,lessons=courses)=>[{id:'video-interview',name:'历史长卷 · 传承人口述访谈'},...items.map(w=>({id:'photo-'+w.id,name:'图鉴 · '+w.name})),...lessons.map(c=>({id:'video-'+c.id,name:'课程 · '+c.name})),
  ...lessons.filter(c=>c.film).flatMap(c=>c.steps.map((s,i)=>({id:'step-'+c.id+'-'+i,name:'步骤 · '+c.name+' · '+(i+1)+' '+s.title})))]
export const mediaUrl=m=>m.uploaded?'/api/pankou/files/'+m.file:(location.protocol==='file:'?'./public/':import.meta.env.BASE_URL)+'media/'+m.file
export function chapterTime(time,duration){
  return duration>0?Math.min(time,Math.ceil(duration)-1):time
}
export const targets=mediaTargets()
export function validateMedia({id,file,credit},items){
  if(id?.startsWith?.('step-')||!mediaTargets(items).some(t=>t.id===id)) return '请选择图鉴或课程'
  if(file==='') return ''
  if(typeof file!=='string'||file.length>150||!/^[-\w\u4e00-\u9fa5.]+$/.test(file)
    || !(id.startsWith('photo-')?/\.(jpg|jpeg|webp|png)$/i:/\.(mp4|webm)$/i).test(file)) return '请填写正确的文件名和扩展名'
  if(typeof credit!=='string'||!credit.trim()||credit.length>100) return '请填写来源或拍摄人，限 100 字'
  return ''
}
