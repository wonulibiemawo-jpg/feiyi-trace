<script setup>
import {book} from '../data/account'
import FilmShelf from '../components/FilmShelf.vue'
import { ref,computed } from 'vue'
import SilkPlate from '../components/SilkPlate.vue'
import KnotArt from '../components/KnotArt.vue'
import { courses, sources, featured, works } from '../data/pankou'
import { demo,stepsFor,viewer } from '../data/demoStore'

import SequencePractice from '../components/SequencePractice.vue'
import indigo from '../assets/roseKnot.webp'
const byArt=Object.fromEntries(featured.map(w=>[w.art,w]))
const intro='跟着手艺人绕出一道长环，再把两侧的袢条盘成小卷，一枚蝶扣便有了轮廓。'
const art=ref(5)
const illustrated=ref(false)
const enlarged=ref(false)
const shelf=ref()
function showKnot(i){
  enlarged.value=false
  illustrated.value=i!==null
  art.value=i??5
}
const seen=c=>stepsFor(viewer.value?.id,c.id).length
const lesson=computed(()=>courses.find(c=>c.id===book.value.last?.id&&seen(c)<c.steps.length)||courses.find(c=>seen(c)>0 && seen(c)<c.steps.length) || courses.find(c=>!seen(c)))
const orderedCourses=computed(()=>lesson.value && (seen(lesson.value)||lesson.value.id===book.value.last?.id) ? [lesson.value,...courses.filter(c=>c!==lesson.value)] : courses)
const posts=computed(()=>demo.value.posts.filter(p=>p.status==='approved').slice(0,3))
const parts=[
  ['扣结','手指捏住的那颗小疙瘩，也叫扣头。试扣时，先拿它去比环口，看看能不能穿过去。'],
  ['扣门','给扣结穿过的环，也叫扣环。开口太松，衣襟一扯就散；留得太紧，扣起来就费劲。'],
  ['扣花','把手指从中间移向两边，绕成花样的部分就是扣花。试着遮住一边，看看剩下的半边像不像一把琵琶。'],
  ['袢条','顺着弯弯绕绕的线往回找，能看出它是一根细布条。把布边向里折好、缝成条，才有了盘花的材料。']
]
const part=ref(0)
</script>

<template>
<div class="journal">
  <section class="cover" :class="{illustrated}">
    <div class="shell spread">
      <div class="lead">
        <div class="kicker">上海 · 徐汇　／　传统技艺</div>
        <h1>衣襟上的<br>上海盘扣</h1>
        <p class="descriptions">
          <span :aria-hidden="illustrated">{{ intro }}</span>
          <span v-for="item in featured" :key="item.id" :aria-hidden="!illustrated || item.art!==art">{{ item.feature }}</span>
        </p>
        <RouterLink class="watch" :to="'/learn/'+byArt[art].course">跟做{{ byArt[art].name }}　→</RouterLink>
        <RouterLink class="try" :to="'/studio?knot='+byArt[art].id">试配色</RouterLink>
      </div>
      <Transition name="silk">
        <SilkPlate v-if="illustrated" :key="art" :art="art" class="plate"/>
      </Transition>
      <button class="photo" :inert="illustrated" :aria-hidden="illustrated" :aria-pressed="enlarged" @click="enlarged=!enlarged">
        <img :src="indigo" alt="靛蓝提花旗袍领口的豆沙紫长环双卷蝴蝶扣">
        <span>AI 服饰示意　{{enlarged?'− 还原':'+ 放大细节'}}</span>
      </button>
    </div>
  </section>
  <div class="shell">
    <div class="swatches">
      <RouterLink class="text-link" to="/gallery">走进上海盘扣数字展馆 →</RouterLink>
      <div role="group" aria-label="更换插画扣形">
        <button :aria-pressed="!illustrated" @click="showKnot(null)">主图</button>
        <button v-for="i in [5,2,10,11]" :key="i" :aria-pressed="illustrated&&art===i" @click="showKnot(i)">{{ byArt[i].name }}</button>
      </div>
    </div>
    <FilmShelf ref="shelf"/>
    <SequencePractice @review="(film,time)=>shelf.open(film,time)"/>
    <section id="structure" class="columns feature">
      <div>
        <p class="rubric">基础知识　／　以成对琵琶扣为例</p>
        <h2>扣住衣襟的是哪一段？</h2>
        <svg class="spec" viewBox="0 0 560 214" role="img" aria-label="分开的一对琵琶扣，左边有扣结，右边留出扣门">
          <path d="M280 10V205M10 105H550" stroke="#b7a582" stroke-dasharray="4 6"/>
          <g fill="none" stroke-width="10" stroke-linejoin="round" stroke-linecap="round" :stroke="part>=2?'#ac3925':'#254638'">
            <path d="M237 105C167 104 123 24 63 58C12 88 38 169 100 156C143 147 189 109 237 105M187 105C141 84 84 46 71 97C62 145 124 138 187 105Z"/>
            <path d="M350 105C406 85 464 22 508 70C549 120 503 174 455 153Q410 136 350 105M389 105C445 78 484 59 491 102C495 140 451 135 389 105Z"/>
            <path d="M350 105C278 34 278 176 350 105Z" :stroke="part===1||part===3?'#ac3925':'#254638'"/>
          </g>
          <circle cx="241" cy="105" r="21" :fill="part===0?'#ac3925':'#254638'"/>
          <path d="M228 98Q242 85 255 107M230 112Q244 124 252 112" stroke="#ecd2a1" fill="none"/>
          <g font-size="15" text-anchor="middle" fill="#63392b"><text x="239" y="61">扣结</text><text x="316" y="61">扣门</text><text x="91" y="190">扣花</text><text x="473" y="190">扣花</text></g>
        </svg>
        <div class="parts"><button v-for="(p,i) in parts" :key="p[0]" :aria-pressed="part===i" @click="part=i">{{ p[0] }}</button></div>
        <p aria-live="polite">{{ parts[part][1] }}</p>
        <RouterLink class="more" to="/learn/cord">跟着图解试一次开合 →</RouterLink>
      </div>
      <article id="sources">
        <p class="rubric">上海手艺　／　徐汇记事</p>
        <h2>从漕河泾到进博会</h2>
        <p>2020 年 11 月 4 日，第三届进博会的新闻中心里，珊丽娜和徒弟宋滔在“非遗客厅”展示盘扣手艺。和盘扣一同从徐汇来到现场的，还有绒绣和古法造纸。</p>
        <p>往前翻十一年，上海公布第二批市级非遗名录。在徐汇区申报的项目里，可以找到它的全名——中式服装盘扣制作技艺。保护单位就在漕河泾街道。</p>
        <div class="actions"><RouterLink class="btn" to="/history">展开历史长卷 →</RouterLink>
        <RouterLink class="more" to="/history#people">传承人档案 →</RouterLink></div><br>
        <a class="more" href="https://sghexport.shobserver.com/html/toutiao/2020/11/06/292879.html" target="_blank" rel="noopener">看进博会现场图文 ↗</a>
        <div class="refs">资料出处　<a :href="sources.city" target="_blank" rel="noopener">上海市政府名录 ↗</a>　<a :href="sources.culture" target="_blank" rel="noopener">上海文旅项目介绍 ↗</a></div>
      </article>
    </section>
    <section class="samples">
      <div class="section-heading"><h2>扣样簿</h2><RouterLink class="more" to="/works">全部 {{ works.length }} 款图鉴 →</RouterLink></div>
      <div class="strip">
        <RouterLink v-for="i in [5,2,10,11]" :key="i" :to="'/detail/'+byArt[i].id">
          <KnotArt :design="i" :label="byArt[i].name"/>{{ byArt[i].name }}
        </RouterLink>
      </div>
    </section>
    <section class="columns lower">
      <div>
        <div class="section-heading"><h2>{{ lesson && (seen(lesson)||lesson.id===book.last?.id)?'接着上次学':'动手做' }}</h2><RouterLink class="more" to="/quiz">课后练习 →</RouterLink></div>
        <RouterLink v-for="c in orderedCourses" :key="c.id" class="line" :to="'/learn/'+c.id"><span>0{{ courses.indexOf(c)+1 }}</span>{{ c.name }}<small>{{ c===lesson && (seen(c)||c.id===book.last?.id) ? '继续学习' : seen(c) ? '已看 '+seen(c)+ '/' + c.steps.length : '查看步骤' }} ↗</small></RouterLink>
      </div>
      <div>
        <div class="section-heading"><h2>大家在聊</h2><RouterLink class="more" to="/community">去交流 →</RouterLink></div>
        <RouterLink v-for="p in posts" :key="p.id" class="line" :to="'/community/'+p.id"><span>{{ p.owner==='sample'?'示例':p.type }}</span>{{ p.title }}<small>{{ demo.comments.filter(c=>c.postId===p.id).length }} 回复</small></RouterLink>
        <RouterLink v-if="!posts.length" to="/community/new">写下你的第一个问题 →</RouterLink>
      </div>
    </section>
  </div>
</div>
</template>

<style scoped>
.cover{background:linear-gradient(110deg,#152c2b,#234740);color:#fff6f3;overflow:hidden}
.spread{display:grid;grid-template-columns:37% 63%;align-items:center}
.lead{padding:38px 0;z-index:1}
.kicker{letter-spacing:.2em;font-size:.84rem;color:#e4bccc}
h1{font-size:clamp(48px,6.2vw,86px);font-weight:500;line-height:1.14;letter-spacing:.06em;margin:.3em 0}
.lead p{max-width:21em;color:#ecdcc4;line-height:1.9;margin-bottom:27px}
.lead a{border-bottom:1px solid #ca92a8;padding-bottom:7px;color:#f1d4dc}
.plate{width:100%;align-self:end}
.swatches,.swatches div,.parts,.line{display:flex;align-items:center}
.swatches{justify-content:space-between;color:var(--muted);font-size:.86rem;border-bottom:1px solid var(--ink)}
button{background:none;border:none;border-bottom:2px solid transparent;padding:15px 13px;color:var(--ink)}
button:hover,button[aria-pressed=true]{border-color:var(--red);color:var(--red);font-weight:700}
.columns{display:grid;grid-template-columns:1.22fr 1fr;gap:6%;padding:48px 0}
.rubric,.more,.line span{color:var(--red);font-size:.9rem}
.rubric{letter-spacing:.12em}
.feature p:not(.rubric){line-height:1.95;margin:14px 0}
article{border-left:1px solid var(--line);padding-left:10%}
.spec{background:#ede6d7;width:100%;margin-top:20px}
.parts{gap:6px;border-bottom:1px solid var(--line)}
.parts button{padding:10px 12px}
.refs{font-size:.8rem;margin-top:25px;color:var(--muted);border-top:1px solid var(--line);padding-top:14px}
.samples{border-block:1px solid var(--ink);padding:30px 0}
.strip{display:grid;grid-template-columns:repeat(4,1fr);text-align:center;font-family:var(--serif)}
.strip a{border-left:1px solid var(--line)}
.strip a:first-child{border:0}
.strip svg{width:100%;color:var(--jade)}
.strip a:hover svg,.line:hover,a:hover{color:var(--red)}
.lead .try{margin-left:16px;display:inline-block}.lead a:hover{color:white}
.line{border-top:1px solid var(--line);padding:16px 0;gap:16px;overflow-wrap:anywhere}
.line span,.line small{flex:none}
small{margin-left:auto;color:var(--muted)}
@media(max-width:940px){.spread{grid-template-columns:42% 58%}.plate{width:125%;max-width:none;margin-left:-9%}.lead p{max-width:17em}}
@media(max-width:720px){
.spread,.columns{display:block}.lead{padding:25px 0 0}.lead p{max-width:none;font-size:.9rem;margin-bottom:12px}
h1{font-size:clamp(29px,8.5vw,50px)}h1 br{display:none}.plate{width:94%;margin:8px auto 0}
.swatches{flex-direction:column;padding-top:10px}.swatches button{padding:10px 6px}
article,.lower>div+div{border:0;border-top:1px solid var(--line);margin-top:26px;padding:25px 0 0}
.columns{padding:28px 0}.strip{grid-template-columns:repeat(2,1fr);font-size:.86rem;row-gap:14px}.strip a:nth-child(4){border:none}
.line{gap:8px}.parts button{padding:10px 7px}
}

.cover{background:#111327}
.spread{position:relative;min-height:clamp(430px,36vw,530px)}
.lead{pointer-events:none}
.lead a{pointer-events:auto}
.lead .watch{display:inline-block;padding:10px 21px;background:#efcdd6;border:1px solid #d6a6b5;color:#202236;box-shadow:inset 0 0 0 3px #efcdd6,inset 0 0 0 4px #b37990;border-radius:3px}
.lead .watch:hover{background:white;color:var(--red)}
.kicker{display:flex;align-items:center;gap:13px}
.kicker:before{content:"";height:1px;width:37px;background:currentColor}
.lead h1{font-size:clamp(55px,5.2vw,78px);letter-spacing:.1em;line-height:1.2}
.lead p{text-wrap:balance;max-width:20em;color:#eee5d9;letter-spacing:.05em}
.photo{position:absolute;inset:0 auto 0 28%;width:calc(72% + (100vw - 100%)/2);padding:0;overflow:hidden;border:none;mask-image:linear-gradient(90deg,transparent,#000 35%);font-weight:400}
.photo img{width:100%;height:100%;object-fit:cover;object-position:60% 24%;transform-origin:65% 38%;transition:transform .7s cubic-bezier(.2,.75,.25,1)}
.photo[aria-pressed=true] img{transform:scale(1.77)}
.photo span{position:absolute;bottom:18px;right:max(24px,calc((100vw - 1160px)/2));color:#fff9ef;font-size:.78rem;padding:6px 12px;background:#0a1123b8;border:1px solid #efcdd66b;border-radius:2px}
.cover{position:relative}
.cover::before{content:"";position:absolute;inset:0;background:linear-gradient(100deg,#111327,#373957);opacity:0}
.cover::before,.photo,.silk-enter-active,.silk-leave-active{transition:opacity .65s ease-in-out}
.cover.illustrated::before{opacity:1}
.illustrated .photo,.silk-enter-from,.silk-leave-to{opacity:0;pointer-events:none}
.plate{grid-area:1/2;pointer-events:none}
.descriptions{display:grid}
.descriptions span{grid-area:1/1;transition:opacity .32s ease .18s}
.descriptions [aria-hidden=true]{opacity:0;transition-delay:0s;user-select:none}
.plate{height:clamp(430px,36vw,530px);width:100%}
.swatches{border-bottom:3px double #d4b6bf}
.swatches>span{letter-spacing:.11em;color:var(--jade)}
@media(max-width:940px){.lead p{max-width:16em}}
@media(max-width:720px){
.spread{display:grid;grid-template-columns:100%;align-items:stretch;min-height:0}
.lead{padding-top:24px}
.lead h1{font-size:clamp(27px,8.4vw,48px);letter-spacing:.04em}
.lead p{max-width:29em}
.photo,.plate{grid-area:2/1;position:relative;inset:auto;height:auto;width:100vw;margin:0 calc((100% - 100vw)/2);aspect-ratio:1.65;margin-top:6px;max-width:none}
.photo{mask-image:linear-gradient(transparent,black 14%);margin-top:6px}
.photo span{bottom:8px;right:12px}
.swatches button{padding:10px 5px;font-size:.85rem}
}
@media(prefers-reduced-motion:reduce){.photo img,.photo,.cover::before,.silk-enter-active,.silk-leave-active,.descriptions span{transition:none}}
</style>
