<script setup>
import stills from 'virtual:film-stills'
import {ref,computed} from 'vue'
import qipao from '../assets/hist05.webp'
import SilkPlate from '../components/SilkPlate.vue'
import {sources} from '../data/pankou'
import {teaching as clips} from '../data/teaching'

import {demo} from '../data/demoStore'
import {mediaUrl} from '../data/media'
const interview=computed(()=>demo.value.media?.find(m=>m.id==='video-interview'))
const press='https://www.whb.cn/zhuzhan/ztjbdrdshdwd/20191105/300308.html'
const report='https://www.shanghai.gov.cn/nw15343/20250303/7516aaf760ff4a52bb93b45756bd7c14.html'
const photos='https://picture.youth.cn/qtdb/202011/t20201106_12562609.htm'
const chapters=[
  ['清初','从绳结到盘钮','系带要在穿衣时打结。把布料折窄、缝成袢条，先做出扣结和扣门，穿衣时就能直接扣合。清初，袍、褂、衫上已经普遍使用盘扣。','上海文旅 · 盘扣制作技艺',sources.culture,11],
  ['1920—30年代','上海裁缝与旗袍','二十世纪二三十年代，旗袍在上海流行起来。裁缝把西式裁剪手法用在旗袍上，让衣身更贴合身形。读一件旗袍，也可以顺着领口往下看，看盘扣如何沿着斜襟排列。','上海市政府 · 海派旗袍文化（韩文）','https://korean.shanghai.gov.cn/ko-Souvenir/20240325/8ed1125289eb4dc2b5609daa2060e341.html',2],
  ['1998','师徒之间','宋滔从这一年开始学艺，师从珊丽娜。后来他把设计专业的训练带进盘扣制作，尝试用盘绕的手法表现文创作品。','徐汇区 · 传承人介绍',report,10],
  ['2009','名录里的徐汇','在上海第二批市级非物质文化遗产名录中，这门手艺的全名是“中式服装盘扣制作技艺”。申报地区为徐汇区。','上海市政府 · 非遗名录',sources.city,5],
  ['2019','一枚扣里的“四叶草”','第二届进博会上，珊丽娜和宋滔把“四叶草”做成了二十组盘扣。打开当时的现场报道，可以看看他们怎样把上海的会展场馆变成手里的图案。','文汇报 · 现场短片',press,5],
  ['2020','把手艺教给来访者','第三届进博会的新闻中心里，师徒俩向中外记者演示盘扣的做法。从一年前的作品展示到这一年的现场教学，来访者也有了动手的机会。','中国青年网 · 现场图集',photos,2],
  ['2025','走进上博看旗袍','上海博物馆举办“摩登华影”展，把从二十世纪十年代起的旗袍与时尚物件放在一起。回看展览报道，试着找找不同时期衣襟和扣子的位置。','上海市政府 · 上博展览报道','https://www.shanghai.gov.cn/nw4411/20251223/95834a73913844e8a8fcaf74da4a5fc7.html',10]
]
import {useRoute} from 'vue-router'
const year=useRoute().query.year
const at=ref(Math.max(0,chapters.findIndex(c=>c[0]===year)))
const split=ref(100)
const zoom=ref(false)
const handle=computed(()=> 'clamp(23px,'+split.value+'%,100% - 23px)')
const chapter=computed(()=>chapters[at.value])

</script>
<template>
<article class="shell page history">
  <header><h1>上海盘扣长卷</h1><RouterLink to="/history#people" class="text-link">传承人档案 ↓</RouterLink></header>
  <nav aria-label="历史年代">
    <button v-for="(item,i) in chapters" :key="item[0]" @click="at=i" :aria-pressed="i===at">{{ item[0] }}</button>
  </nav>
  <section class="scroll">
    <div aria-live="polite" :key="at" class="story">
      <span>{{ chapter[0] }}</span>
      <h2>{{ chapter[1] }}</h2><p>{{ chapter[2] }}</p>
      <a :href="chapter[4]" target="_blank" rel="noopener">{{ chapter[3] }} ↗</a>
    </div>
    <figure class="garment">
      <div class="image-window" :style="{'--edge':handle}">
        <img :src="qipao" :class="{detail:zoom}" alt="墨青色旗袍上的三枚浅色蝶扣沿斜襟排列，另一侧绣有玉兰">
        <div class="tracing" :style="{clipPath:'inset(0 0 0 '+split+'%)'}" :aria-hidden="split===100">
          <SilkPlate :art="chapter[5]" :key="at"/>
        </div>
        <input class="reveal" type="range" min="0" max="100" v-model.number="split" aria-label="左右拖动对照旗袍与配扣图" :aria-valuetext="'旗袍 '+split+'%，配扣图 '+(100-split)+'%'">
        <div class="seam" aria-hidden="true">
          <span><svg viewBox="0 0 32 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 5L4 12L11 19M21 5L28 12L21 19"/></svg></span>
        </div>
        <button v-if="split>72" class="lens" :aria-pressed="zoom" @click="zoom=!zoom">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="10" cy="10" r="7.5"/><path d="M15.5 15.5L22 22M6 10H14"/><path v-if="!zoom" d="M10 6V14"/></svg>
          {{zoom?'还原衣襟':'放大蝶扣'}}
        </button>
      </div>
      <figcaption>
        <span>AI 服饰示意 · 非历史实物</span>
        <button class="flip" @click="split=split>50?0:100">{{split>50?'← 左拉看配扣图':'右拉看衣襟 →'}}</button>
      </figcaption>
    </figure>
  </section>
  <div class="turn"><button :disabled="!at" @click="at--">← 上一段</button>{{ at+1 }} / {{ chapters.length }}<button :disabled="at===chapters.length-1" @click="at++">下一段 →</button></div>
  <section id="people">
    <p class="eyebrow">传承人档案　／　徐汇</p>
    <h2>同一张桌上的两代人</h2>
    <div class="people">
      <div><h3>珊丽娜</h3><p>中式服装盘扣制作技艺第三代传承人。2019 年，她和徒弟宋滔在进博会上一起做“四叶草”。要看一根袢条怎样弯成四片叶子，可以从这段现场短片看起。</p>
      <a :href="press" target="_blank" rel="noopener">看师徒俩的“四叶草” ↗</a></div>
      <div><h3>宋滔</h3><p>第四代传承人，1998 年开始学艺，曾在东华大学学习艺术设计。除了制作传统盘扣，他也把盘扣技法用在文创作品上。2025 年，徐汇区发布了他的传承人介绍。</p>
      <a :href="report" target="_blank" rel="noopener">读学艺经历 ↗</a>　<a :href="photos" target="_blank" rel="noopener">看教学现场 ↗</a></div>
    </div>
  </section>
  <section v-if="interview" id="interview">
    <h2>传承人口述访谈</h2>
    <video controls playsinline preload="metadata" style="width:100%;max-height:65vh;background:#15172b" :src="mediaUrl(interview)"></video>
    <p>{{interview.credit}}</p>
  </section>
  <section v-if="clips.length" class="family">
    <p class="eyebrow">本站家人实拍　／　独立记录</p>
    <h2>家里的四枚扣</h2>
    <p>镜头对着一双手、一把尺和几段袢条。点开成品，回到它刚开始成形的那一步。</p>
    <div class="prints">
      <RouterLink v-for="film in clips" :key="film.id" :to="'/learn/film-'+film.id+'?step='+Math.min(2,film.steps.length)">
        <img loading="lazy" decoding="async" :src="film.steps.at(-1)[4] || film.cover" :alt="film.name+'成品'">{{ film.name }} · {{ (film.steps[1]||film.steps[0])[1] }} →
      </RouterLink>
    </div>
  </section>
</article>
</template>
<style scoped>
header,nav,.turn{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap}
header{margin-bottom:20px}nav{border-block:1px solid var(--line);margin-bottom:20px}
button{padding:12px 10px;border:none;background:none;color:var(--ink)}
button[aria-pressed=true]{background:var(--jade);color:#fff}
button:disabled{opacity:.35}
.scroll,.people{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:5%}
.scroll{background:var(--jade);color:var(--paper)}
.story{padding:30px 0 30px 10%}
.story span{font:2.2rem var(--serif);color:#f2cc97}
h2{margin:12px 0 18px}p{line-height:1.95}
a{color:var(--red);border-bottom:1px solid currentColor}
.story a{color:#f2cc97;font-size:.9rem}
figure{position:relative;align-self:end}
figcaption{position:absolute;bottom:0;font-size:.77rem;background:#182c24dd;padding:5px 12px}
#people,.family{margin-top:30px;border-top:1px solid var(--line);padding:30px 0}
.people{align-items:start}
.prints{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.prints img{margin-bottom:12px}.prints a{font-size:.9rem;padding-bottom:8px}
@media(max-width:760px){.scroll,.people{display:block}.story{padding:20px}figure{width:75%;margin:auto}.people>div+div{margin-top:22px}.prints{grid-template-columns:1fr 1fr}nav{justify-content:start}}


.scroll{background:var(--jade-dark);gap:0;grid-template-columns:44% 56%}
.story{padding:clamp(20px,3vw,46px)}
.story span,.story a{color:#efcbd2}
.garment{width:100%;align-self:center}
.image-window{position:relative;aspect-ratio:3/2;overflow:hidden;isolation:isolate}
.image-window img,.tracing,.tracing canvas{width:100%;height:100%;object-fit:cover}
.image-window img{transform-origin:46% 28%;transition:transform .65s cubic-bezier(.22,.65,.25,1)}
.image-window .detail{transform:scale(3.1)}
.tracing canvas{transform:scaleX(-1)}
.tracing{position:absolute;inset:0;background:linear-gradient(120deg,#e4d7d5,#f8efe3)}
.image-window .reveal{position:absolute;inset:0;width:100%;height:100%;padding:0;border:0;margin:0;opacity:0;cursor:ew-resize;touch-action:pan-y}
.seam{position:absolute;left:var(--edge);inset-block:0;width:1px;background:#fff7edb3;pointer-events:none}
.seam span{position:absolute;top:50%;transform:translate(-50%,-50%);width:38px;height:38px;padding:8px;display:grid;align-items:center;border-radius:50%;background:var(--paper);color:var(--jade-dark);box-shadow:0 2px 12px #1115}
.reveal:focus-visible+.seam span,.reveal:active+.seam span{outline:3px solid #bd7990;outline-offset:3px}
.garment .lens{position:absolute;left:48%;top:29%;transform:translate(23px,-50%);border-radius:30px;padding:7px 11px;background:#19192ad9;color:white;display:flex;align-items:center;gap:6px;font-size:.8rem;border:1px solid #ffffff7a}
.lens svg{width:17px}
.garment .lens:hover{background:var(--red)}
.garment figcaption{position:static;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;background:#141728;color:#e1d9da;gap:5px;padding:5px 14px}
.garment .flip{padding:8px 0;color:#f3cfd5;font-size:.84rem}
.flip:hover{text-decoration:underline}
nav button[aria-pressed=true]{background:transparent;color:var(--red);box-shadow:inset 0 -2px currentColor;font-weight:bold}
@media(max-width:520px){.garment figcaption{padding-inline:8px;font-size:.68rem}.garment .flip{font-size:.74rem}.garment .lens{left:42%;font-size:.74rem}}
@media(prefers-reduced-motion:reduce){.image-window img{transition:none}}
</style>
