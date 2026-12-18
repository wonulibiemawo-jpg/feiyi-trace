<script setup>
import {computed} from 'vue'
import {featured,questions,courses} from '../data/pankou'
import {demo,stepsFor,viewer} from '../data/demoStore'
import KnotArt from './KnotArt.vue'
const stamps=computed(()=>featured.map(w=>{
  const steps=courses.find(c=>c.id===w.course).steps.length
  const viewed=stepsFor(viewer.value.id,w.course).length
  const quiz=questions.filter(q=>q.course===w.course)
  const correct=quiz.filter(q=>demo.value.attempts.some(a=>a.owner===viewer.value.id&&Object.hasOwn(a.answers,q.id)&&!a.wrong.includes(q.id))).length
  return {...w,steps,viewed,correct,count:quiz.length,earned:viewed===steps&&correct===quiz.length}
}))
</script>
<template>
<section>
  <div class="heading"><h2>我的印谱</h2><span>已集齐 {{ stamps.filter(w=>w.earned).length }} / 4 枚</span></div>
  <p>标记看完一款的全部步骤，答对它的两道题，就能盖上这枚章。错题重答也算。</p>
  <div class="stamps">
    <RouterLink v-for="w in stamps" :key="w.id" :class="{earned:w.earned}" :to="w.viewed===w.steps&&!w.earned?'/quiz?course='+w.course:'/learn/'+w.course">
      <KnotArt :design="w.art" aria-hidden="true"/>
      <strong>{{ w.name }}</strong>
      <small>{{ w.earned?'已盖章 · 回看':w.viewed===w.steps?'答对 '+w.correct+'/'+w.count+' · 去答题':'已看 '+w.viewed+'/'+w.steps+' · 跟练' }} ↗</small>
    </RouterLink>
  </div>
</section>
</template>
<style scoped>
.heading{display:flex;align-items:baseline;justify-content:space-between}
.stamps{display:grid;grid-template-columns:repeat(4,1fr);background:#f2ecdf;padding:20px 0;gap:16px 0}
a{display:grid;justify-items:center;color:var(--muted);gap:5px;text-align:center}
svg{width:84px;aspect-ratio:1;border:1px dashed #968b77;border-radius:50%;opacity:.63}
.earned{color:var(--red)}
.earned svg{opacity:1;outline:1px solid var(--red);outline-offset:3px;border:2px solid var(--red);transform:rotate(-8deg)}
a:hover strong{color:var(--red)}
@media(max-width:620px){.stamps{grid-template-columns:repeat(2,1fr)}}
</style>
