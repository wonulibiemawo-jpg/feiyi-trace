export function dashboard(state,lessons){
  const attempts=state.attempts
  const total=attempts.reduce((n,a)=>n+a.total,0)
  const wrong=attempts.reduce((n,a)=>n+a.wrong.length,0)
  const learners=Object.values(state.progress)
  return {
    attempts:attempts.length, designs:state.designs?.length||0,
    accuracy:total?Math.round(100*(total-wrong)/total)+'%':'—',
    lessons:lessons.map(c=>{
      const counts=learners.map(row=>row[c.id]?.length||0)
      return {name:c.name,started:counts.filter(Boolean).length,finished:counts.filter(n=>n>0&&n===c.steps.length).length}
    })
  }
}

// The server can reconstruct a daily set without revealing correct options.
export function challenge(bank,day){
  const score=q=>{
    let h=2166136261
    for(const ch of day+'|'+q.id)h=Math.imul(h^ch.charCodeAt(0),16777619)
    h=Math.imul(h^(h>>>16),0x45d9f3b)
    return (h^(h>>>16))>>>0
  }
  const sorted=[...bank].sort((a,b)=>score(a)-score(b))
  const picks=sorted.filter((q,i)=>sorted.findIndex(v=>v.course===q.course)===i)
  return [...picks,...sorted.filter(q=>!picks.includes(q))].slice(0,5)
}
export function flags(post){
  const body=post.title+' '+post.body
  const checks=[
    [/1[3-9]\d{9}|[\w.-]+@[\w.-]+\.[a-z]+/i,'可能含私人联系方式'],
    [/https?:|www\.|加微|扫码|返现|代购|兼职|引流/i,'核对外链或推广信息'],
    [/(.)\1{6,}/u,'有大量重复字符']
  ]
  return checks.filter(([regex])=>regex.test(body)).map(([,msg])=>msg)
}
