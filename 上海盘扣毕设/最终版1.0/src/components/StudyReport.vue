<script setup>
import {computed} from 'vue'
import {book} from '../data/account'
import {dayKey} from '../data/journal'
const props=defineProps({pending:Array,progress:Array})
const week=computed(()=>Array.from({length:7},(_,i)=>{
  const date=dayKey(i-6)
  return {date,seconds:book.value.days?.[date]?.seconds||0}
}))
const max=computed(()=>Math.max(1,...week.value.map(d=>d.seconds)))
const focus=computed(()=>props.progress.map(c=>({...c,count:props.pending.filter(q=>q.course===c.id).length})).sort((a,b)=>b.count-a.count||b.viewed/b.steps.length-a.viewed/a.steps.length).find(c=>c.count||c.viewed<c.steps.length))
</script>
<template>
<details>
  <summary>个人学习报告 · 近七天</summary>
  <div class="week">
    <div v-for="d in week" :key="d.date">
      <small>{{d.seconds>=60?Math.floor(d.seconds/60)+'分':d.seconds+'秒'}}</small>
      <i :style="{height:70*d.seconds/max+'px'}"></i>
      <small>{{d.date.slice(5)}}</small>
    </div>
  </div>
  <p v-if="focus">{{focus.count?'这门课还有 '+focus.count+' 道错题，建议复习':'下一门建议学习'}}　<RouterLink class="text-link" :to="'/learn/'+focus.id">{{focus.name}} ↗</RouterLink></p>
  <p v-else>所有课程都已看完，错题已清空。</p>
  <RouterLink class="text-link" to="/quiz?daily=1">参加今日挑战 →</RouterLink>
</details>
</template>
<style scoped>
details{margin-top:15px;border-top:1px solid var(--line);padding-top:12px}summary{cursor:pointer}
.week{display:flex;align-items:end;justify-content:space-between;margin:14px 0}
.week div{text-align:center;font-size:clamp(10px,2vw,15px)}
i{display:block;width:50%;margin:4px auto;background:var(--red);border-radius:4px 4px 0 0;min-height:1px}
</style>