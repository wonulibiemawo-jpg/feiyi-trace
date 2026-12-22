<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter, onBeforeRouteUpdate, onBeforeRouteLeave } from 'vue-router'
import { courses, questions } from '../data/pankou'
import { demo, newId, saveChange, serverMode, viewer } from '../data/demoStore'

import KnotArt from '../components/KnotArt.vue'
import {challenge} from '../data/insights'
import {dayKey} from '../data/journal'
import {reviewLink} from '../data/reviewLinks'
import { outstanding } from '../data/review'
const reviewAll = computed(() => route.query.review === '1')
const pending = computed(() => outstanding(questions, ownAttempts.value))
const route = useRoute()
const router = useRouter()
const answers = ref({})
const index = ref(0)
const error = ref('')
const submitting = ref(false)
const isResult = computed(() => route.name === 'result')
const ownAttempts = computed(() => demo.value.attempts.filter(item => item.owner === viewer.value?.id))
const attempt = computed(() => ownAttempts.value.find(item => item.id === route.params.id))
const previous = computed(() => ownAttempts.value.find(item => item.id === route.query.retry))
const course = computed(() => courses.find(item => item.id === route.query.course))
const daily=computed(()=>route.query.daily==='1'?dayKey():'')
const selectedQuestions = computed(() => {
  if (daily.value) return challenge(questions,daily.value)
  if (reviewAll.value) return pending.value
  if (route.query.retry) return questions.filter(question => previous.value?.wrong.includes(question.id))
  return course.value ? questions.filter(question => question.course === course.value.id) : questions
})
const answered=computed(()=>Object.keys(answers.value).length)
const form=ref(null)
async function jumpTo(i){
  index.value=i
  error.value=''
  await nextTick()
  if(window.matchMedia('(max-width:820px)').matches){
    form.value?.scrollIntoView({block:'start'})
  }
}
function confirmChange(to,from){
  if(to.fullPath.split('#')[0]===from.fullPath.split('#')[0] || isResult.value || !answered.value)return true
  if(submitting.value)return to.name==='result'
  return window.confirm('还有未提交的答案。离开后将清空已选答案，确定继续吗？')
}
onBeforeRouteUpdate(confirmChange)
onBeforeRouteLeave(confirmChange)
function changeScope(event){
  const id=event.target.value
  event.target.value=course.value?.id||''
  router.push({name:'quiz',query:id?{course:id}:{}})
}
const current = computed(() => selectedQuestions.value[index.value])
const wrongQuestions = computed(() => attempt.value?.review ?? questions.filter(question => attempt.value?.wrong.includes(question.id)))

const reviews=computed(()=>wrongQuestions.value.map(q=>({...q,link:reviewLink(q,courses)})))
watch(() => route.fullPath, (path,previous) => {
  if(previous && path.split('#')[0]===previous.split('#')[0])return
  answers.value = {}
  index.value = 0
  error.value = ''
}, { immediate: true })

async function submit() {
  if (!viewer.value || submitting.value) return
  const missing = selectedQuestions.value.findIndex(question => answers.value[question.id] === undefined)
  if (missing >= 0) {
    index.value = missing
    error.value = '请完成所有题目后再提交。'
    return
  }
  submitting.value = true
  const id = newId()
  const wrong = serverMode ? [] : selectedQuestions.value.filter(question => answers.value[question.id] !== question.answer).map(question => question.id)
  try {
    const saved = await saveChange('quiz', { daily:daily.value, reviewAll: reviewAll.value, course: course.value?.id, retry: previous.value?.id, answers: answers.value }, state => {
      state.attempts.unshift({
        id, owner: viewer.value.id, title: daily.value ? daily.value+" 文化挑战" : reviewAll.value ? '错题本复习' : previous.value ? '错题重答' : course.value?.name || '盘扣综合练习',
        date: new Date().toISOString(), total: selectedQuestions.value.length, wrong, answers: { ...answers.value },
      })
    })
    if (saved) await router.push({ name: 'result', params: { id: saved.result?.id || id } })
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <section class="shell page" :class="viewer && !isResult ? 'practice' : 'narrow'">
    <RouterLink v-if="isResult" class="back" :to="{ name: 'quiz' }">← 知识答题</RouterLink>
    <header class="page-heading">
      <h1>{{ isResult ? '答题结果与错题回顾' : daily ? '今日文化挑战' : reviewAll ? '我的错题本' : course?.name || (route.query.retry ? '错题重答' : '知识答题') }}</h1>
      <p v-if="isResult">查看得分、错题解析和对应学习资料。</p>
      <p v-else-if="reviewAll">汇总历次练习中最近一次答错的题，答对后自动移出。</p>
      <div v-if="viewer" class="scope">
        <select v-if="!daily && !isResult && !route.query.retry && !reviewAll" aria-label="答题范围" :value="course?.id||''" @change="changeScope">
          <option value="">综合练习 · {{questions.length}} 题</option>
          <option v-for="c in courses" :key="c.id" :value="c.id">{{c.name}} · {{questions.filter(q=>q.course===c.id).length}} 题</option>
        </select>
        <RouterLink v-else-if="!isResult" class="text-link" to="/quiz">返回综合练习</RouterLink>
        <RouterLink v-if="!isResult && !daily && !reviewAll && !route.query.retry" class="text-link" to="/quiz?daily=1">今日挑战 · {{Math.min(5,questions.length)}} 题</RouterLink>
        <RouterLink v-if="!reviewAll" class="text-link" to="/quiz?review=1">错题本 · {{pending.length}} 题 ↗</RouterLink>
      </div>
    </header>
    <div v-if="!viewer" class="empty">
      <h2>登录体验账户后继续</h2><p>{{ serverMode ? '答题记录会保存到你的账号。' : '答题与错题记录会保存在当前浏览器。' }}</p>
      <RouterLink class="btn" :to="{ name: 'account', query: { next: route.fullPath } }">前往个人中心</RouterLink>
    </div>
    <template v-else-if="isResult">
      <template v-if="attempt">
        <div class="panel score">
          <div><p class="eyebrow">{{ attempt.title }}</p><strong>{{ Math.round((attempt.total - attempt.wrong.length) / attempt.total * 100) }}</strong> 分</div>
          <div><p>答对 {{ attempt.total - attempt.wrong.length }} / {{ attempt.total }} 题</p>
            <RouterLink v-if="questions.some(q=>attempt.wrong.includes(q.id))" class="btn" :to="{ name: 'quiz', query: { retry: attempt.id } }">重答本次错题</RouterLink>
            <p v-else-if="attempt.wrong.length">本次错题已下架，仍可查看原成绩。</p><p v-else>本次练习全部答对。</p>
          </div>
        </div>
        <article v-for="question in reviews" :key="question.id" class="panel result-item">
          <h2>{{ question.prompt }}</h2>
          <p>你的选择：{{ question.options[attempt.answers[question.id]] }}</p>
          <p><strong>正确答案：{{ question.options[question.answer] }}</strong></p>
          <p>{{ question.explanation }}</p>
          <RouterLink class="text-link" :to="question.link.to">回看{{question.link.label}} ↗</RouterLink>
        </article>
      </template>
      <div v-else class="empty"><h2>没有找到这次答题记录</h2><RouterLink class="text-link" :to="{ name: 'account' }">查看自己的答题记录</RouterLink></div>
    </template>
    <template v-else-if="current">
      <div class="paper">
      <form ref="form" class="panel quiz-form" @submit.prevent="submit">
        <div class="question-meta" aria-live="polite">
          <strong>{{String(index+1).padStart(2,'0')}}</strong> / {{selectedQuestions.length}}
          <span>{{current.options.length===2?'判断题':'单选题'}}</span>
          <small>已答 {{answered}} 题</small>
        </div>
        <progress :value="answered" :max="selectedQuestions.length" aria-label="已答题数"></progress>
        <Transition name="content-change">
          <fieldset :key="current.id">
            <legend>{{ current.prompt }}</legend>
            <label v-for="(option, choice) in current.options" :key="option" class="option">
              <input v-model="answers[current.id]" type="radio" :name="'question-' + current.id" :value="choice" @change="error = ''">
              <span class="letter" aria-hidden="true">{{'ABC'[choice]}}</span>{{ option }}
              <span v-if="answers[current.id]===choice" class="tick" aria-hidden="true">✓</span>
            </label>
          </fieldset>
        </Transition>
        <p v-if="error" class="form-error" role="alert">{{ error }}</p>
        <div class="actions">
          <button type="button" class="btn secondary" :disabled="index === 0" @click="index--">上一题</button>
          <button v-if="index < selectedQuestions.length - 1" type="button" class="btn" @click="index++">下一题</button>
          <button v-else class="btn" :disabled="submitting">提交答卷</button>
        </div>
      </form>
      <aside class="sheet">
        <div class="sheet-head">
          <h2>答题卡</h2>
          <KnotArt :design="course?.art ?? 5" aria-hidden="true"/>
        </div>
        <div class="numbers">
          <button v-for="(q,i) in selectedQuestions" :key="q.id" :class="{done:answers[q.id]!==undefined}"
            :aria-label="'第'+(i+1)+'题，'+(answers[q.id]===undefined?'未答':'已答')" :aria-current="i===index?'step':undefined"
            @click="jumpTo(i)">{{i+1}}</button>
        </div>
        <div class="key"><span>当前</span><span>已答</span><span>未答</span></div>
      </aside>
      </div>
    </template>
    <div v-else class="empty"><h2>{{reviewAll?'没有待复习的错题':route.query.retry?'没有可重答的错题':'当前课程暂无题目'}}</h2><RouterLink class="text-link" :to="{ name: 'quiz' }">返回综合练习</RouterLink></div>
  </section>
</template>

<style scoped>
.practice{max-width:1030px}
.practice .page-heading,.scope,.question-meta,.sheet-head,.key{display:flex;align-items:center;gap:18px;flex-wrap:wrap}
.practice .page-heading{justify-content:space-between}
.practice h1{margin:0}
.scope select{width:auto;max-width:100%;margin:0;font-size:.93rem}
.scope{font-size:.92rem}
.paper{display:grid;grid-template-columns:minmax(0,1fr) 298px;gap:22px;align-items:start}
.quiz-form{scroll-margin-top:90px;padding:clamp(18px,3vw,36px)}
.question-meta{gap:9px;color:var(--muted);font-size:.94rem}
.question-meta strong{color:var(--red);font:600 2rem/1.2 Georgia,serif}
.question-meta span{margin-left:10px;padding:2px 11px;border-radius:4px;background:#f5e9e9;color:var(--red);font-size:.84rem}
.question-meta small{margin-left:auto;font-size:.88rem}
progress{height:4px;display:block;margin-top:15px;background:#eee7e1;border:0;appearance:none}
progress::-webkit-progress-bar{background:#eee7e1}
progress::-webkit-progress-value{background:var(--red)}
.quiz-form fieldset{margin:26px 0}
.quiz-form legend{font:600 clamp(1.25rem,2vw,1.55rem)/1.55 var(--serif);margin-bottom:20px}
.option{position:relative;display:flex;align-items:center;gap:14px;border-radius:7px;padding:13px 16px;margin-bottom:12px;font-weight:400;transition:background .15s}
.option:last-child{margin-bottom:0}
.option input{position:absolute;opacity:0;width:1px;height:1px}
.option:focus-within{outline:2px solid var(--jade);outline-offset:3px}
.option:hover{border-color:#ba919d}
.letter{display:grid;place-items:center;flex:none;width:31px;height:31px;background:#f1ede9;color:var(--jade);border-radius:50%;font:600 1rem Georgia}
.option:has(:checked){background:#fbf1f2;color:var(--red)}
.option:has(:checked) .letter{background:var(--red);color:white}
.tick{margin-left:auto}
.quiz-form .actions{justify-content:space-between}
.quiz-form .btn{min-width:104px}
.sheet{background:linear-gradient(135deg,#383f61,#222640);color:#fff9ef;padding:24px;border-radius:9px}
.sheet-head{justify-content:space-between;border-bottom:1px solid #ffffff36;padding-bottom:12px;margin-bottom:20px}
.sheet h2{color:inherit;font-size:1.35rem;letter-spacing:.1em;margin:0}
.sheet svg{width:100px;color:#ecc8a2}
.sheet :deep(.knot-guides){display:none}
.numbers{display:grid;grid-template-columns:repeat(6,1fr);gap:8px}
.numbers button,.key span:before{color:#fffaf4;border:1px solid #ffffff50;background:transparent;border-radius:5px}
.numbers button{height:36px;padding:0;font: .91rem Georgia}
.numbers .done,.key span:nth-child(2):before{color:#272942;background:#eee7df}
.numbers button[aria-current],.key span:first-child:before{background:#ecc49d;border-color:#ecc49d;color:#272942}
.numbers button:hover,.numbers button:focus-visible{outline:1px solid white;outline-offset:2px}
.key{font-size:.8rem;justify-content:space-between;margin-top:22px;color:#eee8df}
.key span:before{content:'';display:inline-block;width:10px;height:10px;margin-right:6px;border-radius:2px}
@media(max-width:820px){
  .paper{grid-template-columns:1fr;gap:16px}
  .sheet{padding:18px}
  .sheet-head{padding-bottom:8px;margin-bottom:12px}
  .sheet svg{width:72px}
  .scope{width:100%;justify-content:space-between;gap:10px}
  .scope select{max-width:62%;padding:6px}
  .option{gap:10px;padding:12px}
  .numbers{grid-template-columns:repeat(auto-fit,minmax(34px,1fr))}
}
</style>
