<script setup>
import {ref,computed} from 'vue'
import {book} from '../data/account'
import {dayKey} from '../data/journal'
import {courses} from '../data/pankou'
const today=dayKey()
const month=ref(0)
const focus=ref(today)
const days=computed(()=>book.value.days||{})
const total=computed(()=>Object.values(days.value).reduce((n,d)=>n+d.seconds,0))
const streak=computed(()=>{
  let n=days.value[today]?0:1
  const start=n
  while(days.value[dayKey(-n)])n++
  return n-start
})
const date=computed(()=>new Date(Date.UTC(+today.slice(0,4),+today.slice(5,7)-1+month.value,1)))
const prefix=computed(()=>date.value.toISOString().slice(0,7))
const length=computed(()=>new Date(Date.UTC(date.value.getUTCFullYear(),date.value.getUTCMonth()+1,0)).getUTCDate())
const key=n=>prefix.value+'-'+String(n).padStart(2,'0')
const duration=s=>s<60?s+' 秒':Math.floor(s/60)+' 分 '+s%60+' 秒'
function turn(delta){
  month.value+=delta
  focus.value=Object.keys(days.value).filter(d=>d.startsWith(prefix.value)).sort().at(-1)||key(1)
}
</script>
<template>
<section>
  <h2>学习日历</h2>
  <p>连续 {{ streak }} 天　累计 {{ duration(total) }}</p>
  <div class="spread">
    <div>
      <header><button aria-label="上月" @click="turn(-1)">←</button>{{ prefix }}<button aria-label="下月" :disabled="month===0" @click="turn(1)">→</button></header>
      <div class="month">
        <span v-for="w in '一二三四五六日'" :key="w">{{ w }}</span>
        <i v-for="i in (date.getUTCDay()+6)%7" :key="'pad'+i"/>
        <button v-for="n in length" :key="n" :class="{studied:days[key(n)]}" :aria-label="key(n)+(days[key(n)]?' 有记录':'')" :aria-pressed="key(n)===focus" :disabled="key(n)>today" @click="focus=key(n)">{{ n }}</button>
      </div>
    </div>
    <div><strong>{{ focus }} · {{ duration(days[focus]?.seconds||0) }}</strong>
      <RouterLink v-for="c in courses.filter(c=>days[focus]?.ids.includes(c.id))" :key="c.id" class="record-row" :to="'/learn/'+c.id">{{ c.name }} ↗</RouterLink>
      <p v-if="!days[focus]">当天还没有跟练记录。</p>
      <small>按北京时间统计登录后的课程页学习时长。页面隐藏或闲置 90 秒会暂停计时，视频播放期间保持计时。</small>
    </div>
  </div>
</section>
</template>
<style scoped>
.spread{display:grid;grid-template-columns:1.1fr 1fr;gap:22px;border-block:1px solid var(--line);padding:16px 0}
.month{display:grid;grid-template-columns:repeat(7,1fr);gap:3px;text-align:center;font-size:.88rem}
header{display:flex;justify-content:space-between;margin-bottom:8px}
button{border:0;background:none;min-height:32px;color:var(--ink)}
button:disabled{opacity:.35}.studied{background:var(--jade);color:white}
button[aria-pressed=true]{outline:2px solid var(--red);outline-offset:-2px}
small{display:block;margin-top:16px;color:var(--muted)}
@media(max-width:800px){.spread{grid-template-columns:1fr}}
</style>
