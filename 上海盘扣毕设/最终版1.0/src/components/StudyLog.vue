<script setup>
import {watch,ref,onBeforeUnmount} from 'vue'
import {viewer,notify} from '../data/demoStore'
import {updateBook,book} from '../data/account'
const props=defineProps({course:Object,index:Number,playing:Boolean})
const note=ref('')
const draftKey=()=>props.course.id+':'+props.index
const drafts={}
watch(()=>[props.course.id,props.index,viewer.value?.id],()=>{
  note.value=drafts[draftKey()] ?? book.value.notes?.[draftKey()]?.text ?? ''
},{immediate:true})
async function save(){
  if(await updateBook({kind:'note',id:props.course.id,index:props.index,text:note.value}))
    notify(note.value.trim()?'已保存到个人中心 · 笔记':'笔记已清除')
}
let active=Date.now()
function touch(){active=Date.now()}
const events=['pointerdown','keydown','scroll']
events.forEach(e=>window.addEventListener(e,touch,{passive:true}))
watch([()=>props.course.id,()=>props.index,()=>viewer.value?.id],([id,index,owner],prev,cleanup)=>{
  if(!owner)return
  let elapsed=0, last=Date.now()
  touch()
  function flush(){
    const seconds=Math.floor(elapsed/1000)
    if(!seconds||owner!==viewer.value?.id)return
    elapsed-=seconds*1000
    updateBook({kind:'study',id,index,seconds})
  }
  function tick(){
    const now=Date.now()
    if(!document.hidden && (props.playing||now-active<90000)) elapsed+=Math.min(now-last,1500)
    last=now
    if(elapsed>=30000)flush()
  }
  function visibility(){last=Date.now();if(document.hidden)flush();else touch()}
  const timer=setInterval(tick,1000)
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('pagehide',flush)
  cleanup(()=>{
    clearInterval(timer)
    document.removeEventListener('visibilitychange',visibility)
    window.removeEventListener('pagehide',flush)
    tick()
    flush()
  })
},{immediate:true})
onBeforeUnmount(()=>events.forEach(e=>window.removeEventListener(e,touch)))
</script>
<template>
  <details class="notes">
    <summary>这一步的笔记{{ note?' · '+note.length+' 字':'' }}</summary>
    <label>{{ course.steps[index].title }}
      <textarea v-model="note" maxlength="800" rows="4" @input="drafts[draftKey()]=$event.target.value" placeholder="记下这一步容易出错的地方，或下次要试的做法。"></textarea>
    </label>
    <button class="btn small" @click="save">{{ note.trim()?'保存笔记':'清除笔记' }}</button>
  </details>
</template>
<style scoped>
.notes{margin-top:22px;border-top:1px solid var(--line);padding-top:14px}
summary{cursor:pointer;font-weight:bold;color:var(--jade)}
label,textarea{display:block;margin:10px 0;width:100%}
</style>
