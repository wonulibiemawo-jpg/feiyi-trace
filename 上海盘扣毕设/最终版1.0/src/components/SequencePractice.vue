<script setup>
import {teaching} from '../data/teaching'
import {demo} from '../data/demoStore'
import { computed, ref, watch } from 'vue'
import { stamp } from '../data/films'

defineEmits(['review'])
const options=computed(()=>teaching.value.map(f=>({...f,steps:f.steps.filter(s=>s[4]&&s[5])})).filter(f=>f.steps.length>=2))
const current=ref()
const order=ref([])
const deck=ref([])
const checked=ref(false)
const completed=ref([])
const wrong=computed(()=>order.value.findIndex((step,i)=>i!==step))
const hints={
  butterfly:'如果翅环高低不一，回到分翅这一步。捏住根部再拨环，比较左右两侧最外一圈的高度。',
  pipa:'如果盘腹时上端的环越变越短，先停下来捏住环根。用另一只手贴着上一圈排条。',
  gourd:'如果两个盘圈挤成一团，先找出各自的圆心。对照上小下大的轮廓，看看腰部有没有留出凹口。',
  grape:'如果收紧后钮头偏向一边，先松开一点，沿两段条尾往回找，理顺交叠处再分次收紧。'
}
function reset(film){
  current.value=film
  checked.value=false
  order.value=[]
  if(!film)return
  const cards=film.steps.map((_,i)=>i)
  for(let i=cards.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[cards[i],cards[j]]=[cards[j],cards[i]]
  }
  if(cards.every((v,i)=>v===i))cards.reverse()
  if(cards.length>2&&cards.join()===deck.value.join()){
    cards.unshift(cards.pop())
    if(cards.every((v,i)=>v===i))cards.unshift(cards.pop())
  }
  deck.value=cards
}
function toggle(i){
  checked.value=false
  order.value=order.value.includes(i)?order.value.filter(n=>n!==i):[...order.value,i]
}
function check(){
  checked.value=true
  if(wrong.value===-1&&!completed.value.includes(current.value.id))completed.value.push(current.value.id)
}
watch(()=>demo.value.revision,()=>{
  completed.value=[]
  reset(options.value.find(f=>f.id===current.value?.id)||options.value[0])
},{immediate:true})
</script>
<template>
<section v-if="current" class="practice">
  <div class="section-heading">
    <h2>看图排工序</h2>
    <span>本次已完成 {{completed.length}} / {{options.length}} 款</span>
  </div>
  <div class="choices">
    <button v-for="f of options" :key="f.id" :aria-pressed="f.id===current.id" @click="reset(f)">{{f.name}}{{completed.includes(f.id)?' ✓':''}}</button>
  </div>
  <p>按视频里的制作顺序，依次点选这 {{ deck.length }} 张图。再点一次可以撤回。</p>
  <div class="cards">
    <button v-for="i of deck" :key="i" :aria-pressed="order.includes(i)" @click="toggle(i)">
      <img loading="lazy" decoding="async" :key="current.id" :src="current.steps[i][4]" alt="">
      <span>{{order.includes(i)?order.indexOf(i)+1:'○'}}</span>{{current.steps[i][1]}}
    </button>
  </div>
  <div class="actions">
    <button class="btn" :disabled="order.length!==deck.length" @click="check">核对顺序</button>
    <button class="text-link" @click="reset(current)">重新洗牌</button>
    <RouterLink class="text-link" :to="'/learn/film-'+current.id">回看{{current.name}}教程 →</RouterLink>
  </div>
  <div role="status">
    <p v-if="checked&&wrong!==-1">从第 {{wrong+1}} 步再想想。回看 {{stamp(current.steps[wrong][0])}} 附近，{{current.steps[wrong][3]}}
      <button class="text-link" @click="$emit('review',teaching.find(f=>f.id===current.id),Math.max(0,current.steps[wrong][0]-6))">回看这一步 ▶</button></p>
    <p v-else-if="checked">顺序正确！{{current.steps.map(s=>s[1]).join(' → ')}}</p>
  </div>
  <details :key="current.id"><summary>动手时遇到困难？查看{{current.name}}调整建议</summary>
    <p>{{hints[current.id]}}</p><p>准备材料　{{current.supplies}}</p>
  </details>
</section>
</template>
<style scoped>
.practice{padding:20px 0 30px;border-bottom:3px double #bea376}
.choices,.actions{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin:14px 0}
.choices button,.cards button{background:none;border:1px solid var(--line);color:var(--jade);padding:5px 12px}
.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.cards button{padding:0 0 10px;overflow:hidden}
.cards img{width:100%;aspect-ratio:16/9;object-fit:cover;margin-bottom:10px}
.cards span{margin-right:8px}
button:hover{border-color:var(--red)}
button[aria-pressed=true]{background:var(--jade);color:white}
.practice .text-link{background:transparent;border:0}
summary{cursor:pointer;color:var(--red)}
details p,[role=status] p{margin:12px 0;padding:12px;background:#eee7da}
@media(max-width:720px){.cards{grid-template-columns:1fr 1fr;gap:10px}.choices{gap:5px}.choices button{padding:6px}.practice{font-size:.88rem}}
</style>