<script setup>
import {teaching} from '../data/teaching'
import {useRouter} from 'vue-router'
const trial=import.meta.env.MODE==='trial'
const router=useRouter()
import { computed, ref, nextTick } from 'vue'
const props=defineProps({ only:String })
const base=(location.protocol === 'file:' ? './public/' : import.meta.env.BASE_URL) + 'media/'
import { stamp } from '../data/films'
const available=computed(()=>teaching.value.filter(f=> (!props.only||props.only===f.id)))
const selected=ref(null),dialog=ref(),player=ref(),speed=ref(1),failed=ref(false)
function open(film,time=0){
  if(trial)return router.push('/learn/film-'+film.id)
  failed.value=false
  speed.value=1
  selected.value=film
  dialog.value.showModal()
  nextTick(()=>playAt(time))
}
function playAt(t){
  const v=player.value
  if(!v)return
  v.currentTime=Math.max(0,t)
  v.play().catch(()=>{})
}

defineExpose({open})
</script>
<template>
<section v-if="available.length" class="films" :class="{single:only}">
  <h2>{{ only?'看实物怎么盘':'四款盘扣实拍' }}</h2>
  <div class="reel">
    <div v-for="film in available" :key="film.id">
    <button class="still" @click="open(film)">
      <span class="frame"><img loading="lazy" decoding="async" :src="film.cover" alt=""><small>{{ trial?'图文步骤':'▶　'+stamp(film.duration) }}</small></span>
      <span class="title">{{ film.name }}<em v-if="!only">{{ ({butterfly:"分翅",pipa:"盘腹",gourd:"收腰",grape:"穿结"})[film.id] }}</em></span>
      <span v-if="only">{{ film.caption }}</span>
    </button>
    <RouterLink class="text-link" :to="'/learn/film-'+film.id">分步跟练 →</RouterLink>
    </div>
  </div>
  <dialog ref="dialog" aria-label="盘扣实拍教学" @close="selected=null" @click.self="dialog.close()">
    <div v-if="selected" class="inside">
      <header><h2>{{ selected.name }}的盘法</h2><button @click="dialog.close()">关闭 ×</button></header>
      <video ref="player" playsinline controls preload="metadata" :poster="selected.cover" :src="selected.videoUrl" @error="failed=true" @ratechange="speed=player.playbackRate"/>
      <p v-if="failed">视频未能加载。请确认网站服务正在运行，离线打开时请保留 public/media 视频目录。</p>
      <template v-else>
        <p>{{ selected.caption }} <small v-if="selected.credit" style="position:static">视频来源 · {{selected.credit}}</small></p>
        <div class="timestamps">
          <button v-for="([time,title],i) in selected.steps" :key="i" @click="playAt(time)">{{ stamp(time) }}　{{ title }}</button>
        </div>
        <RouterLink class="text-link" :to="'/learn/film-'+selected.id" @click="dialog.close()">对照步骤图学习 →</RouterLink>
        <footer><button @click="playAt(player.currentTime-5)">退回 5 秒</button>
          <button v-for="n in [.5,.75,1]" :key="n" :aria-pressed="speed===n" @click="player.playbackRate=n">{{ n }}×</button>
        </footer>
      </template>
    </div>
  </dialog>
</section>
</template>
<style scoped>
.films{padding:30px 0;border-bottom:1px solid var(--line);margin-bottom:20px}
.reel{display:grid;grid-template-columns:repeat(4,1fr);gap:20px;margin-top:18px}
button{background:none;border:0;padding:0;color:var(--ink);text-align:left}
.still{width:100%;margin-bottom:6px}.frame{display:block;position:relative;overflow:hidden}
.frame img{width:100%;aspect-ratio:960/544;transition:transform .3s}
.still:hover img{transform:scale(1.035)}
small{position:absolute;bottom:7px;right:7px;background:#19160fdb;color:white;padding:2px 8px}
.title{display:block;font:600 1.18rem var(--serif);margin-top:10px}
.single .reel{display:block}
.single .still{display:grid;grid-template-columns:min(42%,330px) 1fr;gap:6px 24px;align-items:center}
.single .frame{grid-row:span 2}.single .title{align-self:end}.single .still>span:last-child{align-self:start}
dialog{width:min(90vw,870px);max-height:92dvh;padding:0;border:none;background:var(--paper);color:var(--ink)}
dialog::backdrop{background:#101612cc}
.inside{padding:clamp(12px,2vw,22px)}
header,footer,.timestamps{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
header{justify-content:space-between;margin-bottom:12px}
header h2{margin:0;font-size:1.4rem}
video{display:block;background:#111;width:100%;max-height:54dvh}
p{margin:12px 0}
dialog button{padding:6px 10px;border:1px solid var(--line);font-size:.9rem}
footer{margin-top:12px}
dialog button:hover,dialog button[aria-pressed=true]{background:var(--jade);color:white}
@media(max-width:720px){.reel{grid-template-columns:repeat(2,1fr);gap:15px}.single .still{display:block}.title{font-size:1rem}.timestamps{display:grid;grid-template-columns:1fr 1fr}dialog button{font-size:.82rem;padding:6px}}
.title em{font:normal .8rem var(--serif);margin-left:12px;color:var(--red);border-left:1px solid #bf9b65;padding-left:10px;letter-spacing:.14em}
.frame:after{position:absolute;content:"";inset:5px;border:1px solid #ffefd694;pointer-events:none}
.frame small{bottom:10px;right:10px;font-variant-numeric:tabular-nums}
.films>h2{letter-spacing:.07em}
</style>
