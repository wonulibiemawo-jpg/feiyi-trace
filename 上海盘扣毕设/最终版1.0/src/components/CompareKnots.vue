<script setup>
import {ref} from 'vue'
import {works} from '../data/pankou'
import {designs} from '../data/paths'
const props=defineProps({first:{type:String,default:'pipa'}})
const byId=Object.fromEntries(works.map(w=>[w.id,w]))
const a=ref(props.first),b=ref(works.find(w=>w.id!==props.first).id)
const split=ref(50)
</script>
<template>
<section class="compare">
  <h2>两枚扣，叠起来看</h2>
  <p>拖动分界线，看同一个位置的布条往哪里转弯。</p>
  <div class="pair">
    <label>左侧<select v-model="a"><option v-for="w in works" :key="w.id" :value="w.id" :disabled="w.id===b">{{ w.name }}</option></select></label>
    <label>右侧<select v-model="b"><option v-for="w in works" :key="w.id" :value="w.id" :disabled="w.id===a">{{ w.name }}</option></select></label>
  </div>
  <div class="overlay">
    <svg viewBox="0 0 440 260" aria-hidden="true">
      <path :d="designs[byId[b].art]" stroke="#94372e"/>
      <g :style="{clipPath:'inset(0 '+(100-split)+'% 0 0)'}">
        <rect width="440" height="260" fill="#e2e9e0"/>
        <path :d="designs[byId[a].art]" stroke="#234537"/>
      </g>
      <line :x1="4.4*split" y1="0" :x2="4.4*split" y2="260" stroke="#403d30"/>
    </svg>
    <input type="range" aria-label="左右扣形分界线" v-model.number="split" min="0" max="100">
  </div>
  <div class="pair">
    <RouterLink v-for="i in [a,b]" :key="i" :to="'/detail/'+byId[i].id"><strong>{{ byId[i].name }} ↗</strong><br>{{ byId[i].feature }}</RouterLink>
  </div>
</section>
</template>
<style scoped>
.compare{max-width:750px;margin:36px auto;border-top:1px solid var(--line);padding-top:28px}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:18px;font-size:.92rem}
label{min-width:0}select{width:100%}.overlay{margin:12px 0}
svg{width:100%;background:#f3e3d4}
path{fill:none;stroke-width:10;stroke-linecap:round;stroke-linejoin:round}
input{width:100%;cursor:ew-resize;accent-color:var(--jade);padding:0}
strong{color:var(--red)}
</style>
