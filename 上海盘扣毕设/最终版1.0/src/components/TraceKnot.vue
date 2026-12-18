<script setup>
import {computed,ref} from 'vue'
const paths=[
 ['环口','M200 100 C90 0 310 0 200 100'],
 ['宽腹','M200 100 C180 125 100 150 113 216 C131 300 284 285 288 212 C290 165 239 139 214 112'],
 ['内卷','M214 112 C166 102 104 194 148 231 C193 270 277 238 255 187 C234 141 173 145 163 188 C152 232 226 239 231 201 C237 173 187 164 189 196 C191 215 213 210 212 196']
]
const stage=ref(0),amount=ref(0),line=ref(null),svg=ref(null)
const done=computed(()=>stage.value===paths.length)
const point=computed(()=>line.value?.getPointAtLength(line.value.getTotalLength()*amount.value)||{x:200,y:100})
function next(){
  amount.value=0
  stage.value++
}
function trace(e){
  if(done.value||!svg.value.hasPointerCapture(e.pointerId))return
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.value.getScreenCTM().inverse())
  const len=line.value.getTotalLength()
  let best=21,at=amount.value
  for(let i=amount.value*len;i<=amount.value*len+38;i+=2){
    const q=line.value.getPointAtLength(i)
    const dist=Math.hypot(q.x-p.x,q.y-p.y)
    if(dist<best){best=dist;at=i/len}
  }
  if(at>=.985){svg.value.releasePointerCapture(e.pointerId);next()}
  else amount.value=at
}
</script>
<template>
<section class="trace panel">
  <svg ref="svg" viewBox="0 0 400 310" aria-label="琵琶扣模拟纸样" @pointerdown="svg.setPointerCapture($event.pointerId)" @pointermove="trace">
    <path v-for="[,path] in paths" :key="path" :d="path" fill="none" stroke="#bfa792" stroke-dasharray="3 5" stroke-width="2"/>
    <path v-for="[,path] in paths.slice(0,stage)" :key="'done'+path" :d="path" fill="none" stroke="#843d55" stroke-width="12" stroke-linecap="round"/>
    <g v-if="!done">
      <path ref="line" :key="stage" :d="paths[stage][1]" fill="none" stroke="#843d55" stroke-width="12" stroke-linecap="round" pathLength="1" :stroke-dasharray="amount+' 1'"/>
      <circle :cx="point.x" :cy="point.y" r="10" fill="#ffdc99" stroke="#502d38" stroke-width="3"/>
    </g>
  </svg>
  <div>
    <p class="eyebrow">琵琶扣 · 走线模拟</p>
    <h2 aria-live="polite">{{done?'一枚琵琶扣盘好了':(stage+1)+' / 3　'+paths[stage][0]}}</h2>
    <p v-if="!done">按住金色圆点沿虚线{{['向左上绕一圈，回到交叉处','向左下绕出宽腹，沿右边回到窄口','向左下转入内圈，逐圈收紧'][stage]}}。也可以用滑杆控制进度。</p>
    <input v-if="!done" aria-label="走线进度" type="range" min="0" max="1" step=".01" v-model.number="amount" @change="amount>=1&&next()">
    <p v-else>对照实拍，看看手艺人是怎样捏住环根、盘出宽腹的。</p>
    <div class="actions"><button class="text-link" @click="stage=0;amount=0">重新练习</button><RouterLink class="btn" to="/learn/film-pipa">看实拍 →</RouterLink></div>
  </div>
</section>
</template>
<style scoped>
.trace{display:grid;grid-template-columns:1.15fr 1fr;gap:5%;align-items:center}
svg{width:100%;touch-action:none;cursor:crosshair;background:radial-gradient(#ddcdbc 1px,transparent 1px) 0 0/15px 15px,#faf5ee}
input[type=range]{margin:15px 0;accent-color:var(--red)}
.actions{margin-top:22px;gap:22px}
@media(max-width:720px){.trace{grid-template-columns:1fr;gap:16px}}
</style>