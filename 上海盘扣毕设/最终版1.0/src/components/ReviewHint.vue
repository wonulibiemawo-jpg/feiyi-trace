<script setup>
import {ref} from 'vue'
import {assist} from '../data/guide'
const props=defineProps({id:String})
const text=ref(''),busy=ref(false)
async function review(){
  busy.value=true
  try{text.value=await assist({id:props.id})}
  catch(e){text.value=e.message}
  finally{busy.value=false}
}
</script>
<template>
<div><button class="text-link" :disabled="busy" @click="review">{{busy?'分析中…':'AI 辅助初审'}}</button><p v-if="text">{{text}}</p></div>
</template>