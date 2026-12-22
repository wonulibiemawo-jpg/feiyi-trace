<script setup>
import {computed,ref} from 'vue'
import {featured} from '../data/pankou'
import {teaching} from '../data/teaching'
import KnotArt from '../components/KnotArt.vue'
import TraceKnot from '../components/TraceKnot.vue'
import GuideDesk from '../components/GuideDesk.vue'
const at=ref(0),detail=ref(false)
const work=computed(()=>featured[at.value])
const film=computed(()=>teaching.value.find(f=>f.id===work.value.id))
function select(i){at.value=(i+featured.length)%featured.length;detail.value=false}
</script>
<template>
<article class="shell page">
  <header class="page-heading"><h1>上海盘扣数字展馆</h1>
    <nav class="actions"><RouterLink to="/gallery#practice">动手盘一枚</RouterLink>　<RouterLink to="/gallery#guide">展馆问答</RouterLink>　<RouterLink to="/history#people">传承人档案 →</RouterLink></nav>
  </header>
  <section class="exhibit">
    <figure><img v-if="film" :src="film.cover" :alt="work.name" :class="{detail}"><KnotArt v-else :design="work.art"/>
      <button v-if="film" :aria-pressed="detail" @click="detail=!detail">{{detail?'还原':'放大细节 ＋'}}</button>
    </figure>
    <div class="label" aria-live="polite">
      <small>衣襟上的四枚扣　／　0{{at+1}}</small>
      <KnotArt :design="work.art" aria-hidden="true"/>
      <h2>{{work.name}}</h2>
      <p>{{work.feature}}</p><p>{{work.use}}</p>
      <RouterLink :to="'/learn/'+work.course">看制作过程 ↗</RouterLink>　<RouterLink :to="'/studio?knot='+work.id">试配色 ↗</RouterLink>
    </div>
  </section>
  <nav class="tour" aria-label="选择展品">
    <button aria-label="上一件" @click="select(at-1)">←</button>
    <button v-for="(w,i) in featured" :key="w.id" :aria-pressed="at===i" @click="select(i)">{{w.name}}</button>
    <button aria-label="下一件" @click="select(at+1)">→</button>
  </nav>
  <TraceKnot id="practice"/>
  <GuideDesk id="guide"/>
</article>
</template>
<style scoped>
.exhibit{display:grid;grid-template-columns:1.3fr 1fr;background:#1c2039;color:#f9ebdd;border-radius:10px;overflow:hidden}
figure{position:relative;overflow:hidden;margin:0;min-height:360px;background:#121423}
img{position:absolute;width:100%;height:100%;object-fit:contain;transition:transform .5s}
.detail{transform:scale(1.75)}
figure button{position:absolute;bottom:12px;right:12px;padding:8px 12px;background:#11142dcc;color:white;border:1px solid #ffffff55;border-radius:5px}
.label{padding:clamp(22px,4vw,54px);align-self:center}
.label svg{display:block;width:116px;margin:24px 0 10px;color:#eab4ae}
.label h2{color:white;font-size:2.2rem}
.label a,.label small{color:#ecc49d}
.tour{display:flex;justify-content:center;gap:clamp(4px,2vw,30px);flex-wrap:wrap;padding:16px 0 42px}
.tour button{border:0;background:none;padding:10px 4px;color:var(--ink)}
.tour [aria-pressed=true]{color:var(--red);box-shadow:0 2px var(--red)}
@media(max-width:720px){.exhibit{grid-template-columns:1fr}figure{min-height:260px}.label svg{float:right;margin:0;width:75px}.tour{font-size:.85rem}}
</style>