<script setup>
import {ref} from 'vue'
import {demo} from '../data/demoStore'
import {lookup,assist} from '../data/guide'
const question=ref(''),result=ref(null),busy=ref(false),answer=ref('')
async function ask(text){
  if(busy.value||!text.trim())return
  question.value=text.trim()
  result.value=lookup(question.value)
  answer.value=''
  if(!demo.value.assistant||!result.value.length)return
  busy.value=true
  try{answer.value=await assist({question:question.value})}
  catch(e){answer.value=e.message}
  finally{busy.value=false}
}
</script>
<template>
<section class="guide">
  <h2>展馆问答</h2>
  <p>{{demo.assistant ? demo.assistantProvider+' 辅助回答 · 下方可查看站内出处。' : '站内检索 · 从图鉴、课程和历史长卷中找答案。'}}</p>
  <small v-if="demo.assistantProvider==='DeepSeek'">匹配到资料后，问题和相关资料会发送给 DeepSeek。请勿填写个人信息。</small>
  <form @submit.prevent="ask(question)"><input v-model="question" aria-label="盘扣问题" placeholder="例如，蝴蝶扣需要什么材料？" maxlength="120" required :disabled="busy"><button class="btn" :disabled="busy">提问</button></form>
  <div class="actions"><button class="chip" v-for="q in ['蝴蝶扣怎么做？','葡萄钮需要什么工具？','传承人是谁？']" :key="q" @click="ask(q)">{{q}}</button></div>
  <div aria-live="polite">
    <p v-if="busy">正在整理资料…</p>
    <p v-if="answer" class="callout" style="white-space:pre-line">{{answer}}</p>
    <p v-if="result&&!result.length">站内暂时没有找到相关资料，试试具体的扣名或步骤。</p>
    <article v-for="item in result" :key="item.to"><RouterLink class="text-link" :to="item.to">{{item.title}} ↗</RouterLink><p>{{item.body}}</p></article>
  </div>
</section>
</template>
<style scoped>
.guide{margin:44px auto;max-width:760px}
form{display:grid;grid-template-columns:1fr auto;gap:12px;align-items:end;margin:16px 0}
article{margin-top:16px;border-top:1px solid var(--line);padding-top:16px}
</style>
