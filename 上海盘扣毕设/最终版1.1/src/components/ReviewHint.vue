<script setup>
import {ref} from 'vue'
import {assist} from '../data/guide'
import {demo} from '../data/demoStore'
const props=defineProps({id:String})
const text=ref(''),busy=ref(false)
async function review(){
  if(demo.value.assistantProvider==='DeepSeek'&&!confirm('将帖子标题和正文提交至 DeepSeek 分析，不含图片。请确认内容适合发送。'))return
  busy.value=true
  try{text.value=await assist({id:props.id})}
  catch(e){text.value=e.message}
  finally{busy.value=false}
}
</script>
<template>
<div><button type="button" class="text-link" :disabled="busy" @click="review">{{busy?'分析中…':demo.assistantProvider+' 辅助初审'}}</button><p aria-live="polite">{{text}}</p></div>
</template>
