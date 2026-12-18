<script setup>
import { computed,ref } from 'vue'
import { useRoute,useRouter } from 'vue-router'
import KnotArt from '../components/KnotArt.vue'
import DressView from '../components/DressView.vue'
import ClothPreview from '../components/ClothPreview.vue'
import { catalog,works } from '../data/pankou'
import { blank,sharedDraft,designWork } from '../data/studio'
import { demo,viewer,saveChange,newId,notify } from '../data/demoStore'
const route=useRoute(), router=useRouter(), preview=ref()
const first=works.find(w=>w.id===route.query.knot) || works.find(w=>w.id==='butterfly') || catalog[0]
const initial={...blank,art:first.art,workId:first.id}
const saved=demo.value.designs?.find(v=>v.owner===viewer.value?.id && v.id===route.query.id)
const source=(route.query.resume && sharedDraft.resume)||saved?.model||initial
const d=ref({...blank,...source,workId:designWork(source)?.id})
const work=computed(()=>works.find(w=>w.id===d.value.workId&&w.art===d.value.art) || {name:'历史设计',feature:'原款已变更或无法唯一识别。可以直接导出，重新选款后可保存。'})
function selectWork(w){
  Object.assign(d.value,{workId:w.id,art:w.art})
}
const groupOf=w=>w.film?'实拍款':w.category==='花扣'?'花式款':'基础款'
const groups=[...new Set(catalog.map(groupOf))]
const group=ref(groupOf(work.value))
const samples=computed(()=>catalog.filter(w=>groupOf(w)===group.value))
const page=ref(0)
const pageCount=computed(()=>Math.ceil(samples.value.length/4))
const visible=computed(()=>samples.value.slice(page.value*4,page.value*4+4))
function chooseGroup(g){
  group.value=groups.includes(g)?g:groups[0]
  page.value=Math.max(0,Math.floor(samples.value.findIndex(w=>w.id===d.value.workId)/4))
}
chooseGroup(group.value)
function reset(){
  d.value={...initial}
  chooseGroup(groupOf(work.value))
}
function move(x,y){
  d.value.x=Math.min(560,Math.max(240,x))
  d.value.y=Math.min(435,Math.max(165,y))
}
function download(){
  const a=document.createElement('a')
  a.href=preview.value.image()
  a.download=work.value.name+'衣襟.png'
  a.click()
}
function login(){
  sharedDraft.resume={...d.value}
  router.push({name:'account',query:{next:'/studio?resume=1'}})
}
const rotating=ref(false)
const tones=[['月白','#ede9d8'],['浅金','#efd39e'],['藕荷','#d6acbd'],['黛蓝','#223c5a'],['墨绿','#193e37'],['绛红','#792e39']]
function brightness(hex){
  const [r,g,b]=hex.slice(1).match(/../g).map(x=>parseInt(x,16))
  return r*.299+g*.587+b*.114
}
const recommended=computed(()=>{
  const light=brightness(d.value.fabric)
  return tones.filter(([,tone])=>Math.abs(brightness(tone)-light)>85)
    .sort((a,b)=>Math.abs(brightness(b[1])-light)-Math.abs(brightness(a[1])-light)).slice(0,3)
})
const palettes=[['黛蓝配月白','#223c5a','#eee8d5'],['绛红配浅金','#792e39','#e8c887'],['竹青配墨绿','#aac1a0','#193e37']]
const saving=ref(false)
async function save(update=false){
  if(!work.value.id)return notify('请先重新选择一枚盘扣。')
  if(saving.value)return
  saving.value=true
  const id=update?saved.id:undefined
  const item={date:new Date().toISOString(),model:{...d.value},owner:viewer.value.id,id:newId()}
  try {
    if(await saveChange('design',{id,model:item.model},s=>{
      if(id) Object.assign(s.designs.find(v=>v.id===id&&v.owner===item.owner),{model:item.model,date:item.date})
      else (s.designs ||= []).unshift(item)
    })) notify(id?'已更新原作品':'已存入个人中心 · 作品集')
  } finally { saving.value=false }
}
function share(){
  sharedDraft.post={owner:viewer.value.id,title:work.value.name+'配色练习',image:preview.value.image('jpeg')}
  router.push('/community/new?studio=1')
}
</script>
<template>
<section class="shell page">
  <h1>盘扣设计工坊</h1>
  <div class="desk">
    <figure>
      <div class="types views"><button :aria-pressed="!rotating" @click="rotating=false">衣襟设计</button><button :aria-pressed="rotating" @click="rotating=true">3D 试色</button></div>
      <DressView v-if="rotating" :model="d"/>
      <ClothPreview v-show="!rotating" ref="preview" :model="d" interactive @move="move"/>
      <figcaption v-if="rotating">{{d.garment?'对襟短衫':'斜襟旗袍'}}立体示意 · 导出和保存使用原衣襟平面图。</figcaption>
      <figcaption v-else>衣襟示意 · 拖动盘扣试位置，或用下方滑杆微调。</figcaption>
      <div class="axes">
        <label>左右<input type="range" v-model.number="d.x" min="240" max="560"></label>
        <label>上下<input type="range" v-model.number="d.y" min="165" max="435"></label>
        <label>大小<input type="range" v-model.number="d.size" min="55" max="130"></label>
      </div>
    </figure>
    <div>
      <div class="axes">
        <label>衣襟<select v-model="d.garment"><option :value="0">斜襟旗袍</option><option :value="1">对襟短衫</option></select></label>
        <label>布纹<select v-model="d.pattern"><option :value="0">素面</option><option :value="1">团花</option></select></label>
      </div>
      <section class="picker" aria-label="选择盘扣">
        <div class="types">
          <button v-for="g in groups" :key="g" :aria-pressed="group===g" @click="chooseGroup(g)">{{g}}</button>
          <div v-if="pageCount>1" class="paging">
            <button aria-label="上一组扣形" :disabled="page===0" @click="page--">‹</button>
            <small aria-live="polite">{{page+1}} / {{pageCount}}</small>
            <button aria-label="下一组扣形" :disabled="page+1===pageCount" @click="page++">›</button>
          </div>
        </div>
        <div class="samples">
          <button v-for="w in visible" :key="w.id" :aria-pressed="work.id===w.id" :title="w.name" @click="selectWork(w)">
            <KnotArt :design="w.art" aria-hidden="true"/>
            <span>{{ w.name.replace(/结构示意$|造型练习$|练习$/,'') }}</span>
          </button>
        </div>
        <div class="caption" aria-live="polite">
          <strong>{{work.name}}</strong>
          <RouterLink v-if="work.course" class="text-link" :to="'/learn/'+work.course">{{work.film?'看实拍':'看步骤'}} ↗</RouterLink>
          <RouterLink v-if="work.id" class="text-link" :to="'/detail/'+work.id">看图鉴 ↗</RouterLink>
        </div>
        <p>{{ work.feature }}</p>
      </section>
      <div class="axes"><label>布色<input type="color" v-model="d.fabric"></label><label>扣色<input type="color" v-model="d.cord"></label></div>
      <div class="finish">
        <div class="palettes" role="group" aria-label="配色方案">
          <button v-for="[name,fabric,cord] in palettes" :key="name" class="chip"
            :aria-pressed="d.fabric===fabric && d.cord===cord" @click="Object.assign(d,{fabric,cord})">
            <span class="swatch" :style="{background:fabric,color:cord}" aria-hidden="true"></span>
            {{name}}
          </button>
        </div>
        <p v-if="d.fabric===d.cord">同色的扣更隐约，可以试试把扣色调亮。</p>
        <details class="tones">
          <summary>按当前布色推荐传统扣色</summary>
          <p>按明暗反差排序，选择后只更换扣色。</p>
          <div class="actions"><button v-for="[name,tone] in recommended" :key="tone" class="chip" :aria-pressed="d.cord===tone" @click="d.cord=tone"><i :style="{background:tone}"></i>{{name}}</button></div>
        </details>
        <div class="exports">
          <button class="btn" @click="download">下载 PNG</button>
          <button v-if="viewer" class="btn secondary" :disabled="saving" @click="save(!!saved)">{{saved?'更新原作品':'存入我的设计'}}</button>
          <button v-else class="btn secondary" @click="login">登录后保存或发帖</button>
        </div>
        <div class="extras">
          <button v-if="viewer && saved" class="text-link" :disabled="saving" @click="save()">另存副本</button>
          <button v-if="viewer" class="text-link" @click="share">去社区写帖 ↗</button>
          <button class="text-link reset" @click="reset">重置</button>
        </div>
      </div>
    </div>
  </div>
</section>
</template>
<style scoped>
.desk{display:grid;grid-template-columns:1.35fr 1fr;gap:4vw;margin-top:22px}
.axes{display:flex;gap:16px;margin:15px 0 24px}
label{flex:1;min-width:0}
input,select{display:block;width:100%;accent-color:var(--jade);padding:3px;height:38px;cursor:pointer}
p,figcaption{margin:12px 0;color:var(--muted);font-size:.92rem}
@media(max-width:760px){.desk{grid-template-columns:1fr;gap:0}}
.desk>*{min-width:0}
.types,.caption{display:flex;align-items:center;gap:1.3rem;flex-wrap:wrap}
.types{border-bottom:1px solid var(--line)}
.types button{padding:8px 2px;background:none;border:0;border-bottom:2px solid transparent;color:var(--muted)}
.types button[aria-pressed=true]{color:var(--red);border-color:currentColor;font-weight:700}
.samples{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:15px 0}
.samples button{border:1px solid var(--line);background:var(--surface);color:var(--jade);padding:8px 2px;border-radius:7px;font-size:.83rem;line-height:1.5}
.samples button:hover,.samples button[aria-pressed=true]{border-color:var(--red);color:var(--red);background:#f6eaeb}
.samples svg{display:block;width:100%;height:46px;margin-bottom:4px}
.samples :deep(.knot-guides){display:none}
.caption{gap:12px;font-size:.86rem}
.caption strong{margin-right:auto;font:600 1.17rem var(--serif)}
.picker p{margin:4px 0 0}
@media(max-width:980px) and (min-width:761px){.desk{grid-template-columns:1fr 1fr}}
@media(max-width:420px){.samples{gap:5px}.samples button{font-size:.77rem}}
.picker .types{gap:clamp(8px,1.2vw,18px);flex-wrap:nowrap;height:46px}
.picker .types>button{flex:none;height:46px;font-weight:600}
.paging{margin-left:auto;display:flex;align-items:center;white-space:nowrap;color:var(--muted)}
.paging button{width:32px;font:24px/1 Georgia;color:var(--jade)}
.paging button:disabled{opacity:.3}
.samples button{min-width:0}
.samples span{display:block;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
@media(max-width:360px){.picker .types{font-size:.84rem}.paging button{width:27px}}
.views{margin-bottom:14px}
.tones{margin-top:14px;font-size:.88rem;color:var(--muted)}
.tones summary{cursor:pointer}
.tones i{display:inline-block;width:16px;height:16px;border-radius:50%;margin-right:6px;border:1px solid #0002}
.finish{container-type:inline-size}
.palettes,.exports{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.palettes .chip{display:flex;align-items:center;justify-content:center;gap:8px;padding:9px 2px;font-size:.88rem;font-weight:500}
.swatch,.swatch:after{display:block;width:17px;height:17px;border-radius:50%;box-shadow:inset 0 0 0 1px #25223420}
.swatch{margin-right:10px}
.swatch:after{content:'';background:currentColor;transform:translateX(10px)}
.exports{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:24px;border-top:1px solid var(--line);padding-top:22px}
.exports .btn{padding:10px 4px;min-height:46px}
.extras{display:flex;align-items:center;gap:18px;margin-top:8px}
.extras button{font-size:.9rem;min-height:44px;font-weight:500}
.reset{margin-left:auto;color:var(--muted);min-width:44px;text-align:right}
@container(max-width:390px){
  .palettes{gap:6px}
  .palettes .chip{flex-direction:column;font-size:.81rem;gap:6px}
  .exports{gap:8px;margin-top:20px;padding-top:18px}
  .exports .btn{font-size:.86rem}
}
</style>
