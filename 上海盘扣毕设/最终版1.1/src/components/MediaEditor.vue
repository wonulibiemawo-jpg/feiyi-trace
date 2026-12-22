<script setup>
import {ref,watch} from 'vue'
import {targets,validateMedia} from '../data/media'
import {demo,saveChange,notify} from '../data/demoStore'
const id=ref(targets[0].id),file=ref(''),credit=ref('')
watch(id,key=>{
  const item=demo.value.media?.find(m=>m.id===key)
  file.value=item?.file || ''
  credit.value=item?.credit || ''
},{immediate:true})
async function save(){
  const item={id:id.value,file:file.value,credit:credit.value}
  const error=validateMedia(item)
  if(error) return notify(error)
  if(item.file){
    try{
      const res=await fetch((location.protocol === 'file:' ? './public/' : import.meta.env.BASE_URL) + 'media/'+item.file,{method:'HEAD'})
      if(!res.ok || !res.headers.get('content-type')?.startsWith(item.id.startsWith('photo-')?'image/':'video/')) throw Error()
    } catch {return notify('未找到对应素材，请先检查文件名和目录。')}
  }
  if(await saveChange('media',item,state=>{
    state.media=(state.media||[]).filter(m=>m.id!==item.id)
    if(item.file) state.media.push(item)
  })) notify(item.file?'素材已关联':'已解除关联')
}
</script>
<template>
<form class="grid" @submit.prevent="save">
  <h2>实物照片与课程视频</h2>
  <p>先将获准使用的文件放进 public/media/，再填写文件名。留空保存可解除关联。</p>
  <label>展示位置<select v-model="id"><option v-for="t in targets" :key="t.id" :value="t.id">{{ t.name }}</option></select></label>
  <label>文件名<input v-model.trim="file" :placeholder="id.startsWith('photo-')?'例如 pipa.jpg':'例如 cord.mp4'"></label>
  <label>拍摄人或来源<input v-model.trim="credit" maxlength="100"></label>
  <button class="btn">保存关联</button>
</form>
</template>
