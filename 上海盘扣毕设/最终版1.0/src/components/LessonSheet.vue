<script setup>
import { computed,ref } from 'vue'
import { designs, pairedPipa } from '../data/paths'
const props=defineProps({course:String,index:Number})
const notes={
  cord:[
    ['两边都往哪里折？','折好后从侧面看，毛边应该藏在布条里。若有一侧露出几根散线，先把那一边重新折进去，再沿长边缝。'],
    ['扣头能过，扣好又滑出来了','在扣环根部捏住一点布条，缩小环口再试。每次只收一点，试到解开时需要轻轻转动扣头。'],
    ['一扣就起皱，怎么找原因？','先把两块布摊平，比较左右两个固定点的高度。若高度相同，试着松开一边的临时线，往中间移一点再扣。']
  ],
  pipa:[
    ['纸样为什么画横线？','把最宽处上下两个点连起来，再从窄口向内画中线。沿中线对折纸样，透光看上下两边哪里没有重合。'],
    ['内圈越盘越挤怎么办？','把内圈退回上一处转弯。先留出一条布的宽度，再往里走。若窄口仍然挤，可以先把外圈放大一点。'],
    ['翻面时怎么不散？','先夹住宽腹和窄口，再连同纸样一起翻面。每固定一处就翻回正面看一眼，发现凹口就松一针。']
  ],
  flower:[
    ['怎样让花瓣一样长？','剪一小条纸，长度取中心到第一枚瓣尖的距离。按住纸条的一端绕中心转一圈，逐一核对其余瓣尖。'],
    ['第二瓣扯歪了第一瓣','先用夹子固定第一瓣回到中心的位置。下一瓣从夹子旁边起弯，让新的一段布条留出余量。'],
    ['做好后花心鼓起来了','先检查中心有没有几段袢条叠在一起。摊开重叠的部分，把末端挪到背面，再逐个固定接触处。']
  ]
}
const note=computed(()=>notes[props.course][props.index])
const show=ref(true)
</script>
<template>
<div class="sheet">
  <svg viewBox="0 0 520 240" role="img" :aria-label="note[0]+' 操作示意'">
    <g v-if="course==='cord' && !index">
      <path d="M40 33H480V121H40Z" fill="#d3ac77"/>
      <path d="M40 51H480M40 103H480" stroke="#743b24" stroke-dasharray="5 4"/>
      <path d="M40 58H480V96H40Z" fill="#f4d5a7"/>
      <path d="M40 154H480V192H40Z" fill="#c59357"/>
      <g v-if="show" stroke="#9b3325" stroke-width="2" fill="none">
        <path v-for="x in [105,260,415]" :key="x" :transform="'translate('+x+' 0)'" d="M0 18v47m-7 -7l7 7 7 -7M0 136V89m-7 7 7 -7 7 7"/>
        <path d="M45 184H475" stroke-dasharray="8 5"/>
      </g>
      <text x="260" y="221">两侧毛边向内折，沿长边缝合</text>
    </g>
    <g v-else-if="course==='cord'">
      <path v-if="index===2" d="M18 18H255V185H18ZM265 18H502V185H265Z" fill="#dbc5a2"/>
      <g stroke="#20463d" stroke-width="13" fill="none">
        <path d="M56 95H200Q229 110 200 125H56"/>
        <path d="M461 95H355C247 11 247 209 355 125H461"/>
      </g>
      <circle cx="219" cy="110" r="24" fill="#903c29"/>
      <path v-if="show" :d="index===1?'M249 110H312m-10 -8 10 8 -10 8':'M25 110H495M175 81V139M383 81V139'" fill="none" stroke="#c74d29" stroke-width="3" :stroke-dasharray="index===2?'5 4':'none'"/>
      <text x="260" y="220">{{ index===1?'把扣结侧过来，试一试环口大小':'两边的固定点应在同一条线上' }}</text>
    </g>
    <g v-else transform="translate(40 -14)">
      <path v-if="show" d="M20 130H420M220 30V224" stroke="#aa7754" stroke-dasharray="5 4"/>
      <path :d="course==='flower'?designs[9]:index?designs[3]:pairedPipa" fill="none" stroke="#265447" :stroke-width="index?10:3" :stroke-dasharray="index?'none':'6 4'"/>
      <g v-if="show" fill="#b44229" stroke="#fff5dd" stroke-width="2">
        <circle v-for="pt in (course==='flower'?(index===2?[[220,132],[206,119],[234,119]]:[[220,132],[220,46],[318,110],[260,217],[180,217],[122,110]]):index?[[77,130],[178,153],[257,146],[354,113]]:[[66,132],[216,128],[142,73],[142,189]])" :key="pt[0]+'-'+pt[1]" :cx="pt[0]" :cy="pt[1]" r="6"/>
      </g>
      <text x="220" y="244">{{ index===2?'红点标出可检查的接触位置':course==='flower'?'从花心到瓣尖，再折回花心':'顺着外轮廓找窄口和宽腹' }}</text>
    </g>
  </svg>
  <button class="text-link" :aria-pressed="show" @click="show=!show">{{ show?'隐藏':'显示' }}辅助标记</button>
  <details><summary>{{ note[0] }}</summary><p>{{ note[1] }}</p></details>
</div>
</template>
<style scoped>
.sheet{margin:18px 0}.sheet svg{width:100%;max-height:320px;background:#f2eddf;text-anchor:middle;fill:#604b35;font-size:15px}
.sheet button{margin:8px 0}summary{font-weight:600;cursor:pointer}details p{margin-top:8px;line-height:1.9}
</style>
