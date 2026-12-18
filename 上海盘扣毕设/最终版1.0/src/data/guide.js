import {courses,works} from './pankou.js'

export function lookup(query,lessons=courses,catalog=works){
  const docs=[
    ['非遗 名录 上海 申报 哪年 时间 徐汇 什么时候','2009 年，中式服装盘扣制作技艺列入上海市第二批市级非遗名录，申报地区为徐汇区。','历史长卷','/history'],
    ['传承人 师傅 师徒 宋滔 珊丽娜','珊丽娜和宋滔是师徒。宋滔于 1998 年开始学艺，两人曾在进博会上展示四叶草盘扣。','传承人档案','/history#people'],
    ['扣门 扣头 扣环 扣结 袢条 盘扣是什么 用途','盘扣用来扣合和装饰衣襟。布条折窄缝成袢条，扣头穿过扣环便能扣住衣襟。','试扣练习','/learn/cord'],
    ...catalog.map(w=>[w.name+' 特点 形状',w.feature+w.use,w.name,'/detail/'+w.id]),
    ...lessons.flatMap(c=>[
      [c.name+' 材料 工具 需要 准备','所需材料与工具有'+c.supplies+'。',c.name,'/learn/'+c.id],
      ...c.steps.map((s,i)=>[c.name+' '+s.title+' '+(i===0?'怎么做 怎么盘 做法 制作':''),s.body+' '+s.tip,c.name+' · '+s.title,'/learn/'+c.id+'?step='+(i+1)])
    ])
  ]
  const text=query.replace(/[？?，。\s]/g,'')
  const terms=new Set(Array.from(text).slice(1).map((_,i)=>text.slice(i,i+2)))
  const ranked=docs.map(([key,body,title,to])=>{
    let score=0
    for(const term of terms)score+=key.includes(term)?4:body.includes(term)?1:0
    return {score,body,title,to}
  }).filter(d=>d.score>=4).sort((a,b)=>b.score-a.score).slice(0,3)
  return ranked.filter(d=>d.score>=ranked[0].score*.55)
}
export async function assist(input){
  const res=await fetch('/api/pankou/assist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'assist',input})})
  if(!res.ok)throw Error('本地模型暂不可用，请参考站内资料或人工复核。')
  return (await res.json()).text
}
