<script setup>
import {computed,ref,watch,onUnmounted} from 'vue'
import {demo,notify,refresh,connectionError} from '../data/demoStore'
import {mediaTargets,mediaUrl} from '../data/media'
const targets=computed(()=>mediaTargets(demo.value.content.works,demo.value.content.courses))
const id=ref(targets.value[0].id),file=ref(),preview=ref(''),credit=ref(''),permission=ref('')
const active=computed(()=>demo.value.media.find(m=>m.id===id.value))
const video=computed(()=>id.value.startsWith('video-'))
const truncated=computed(()=>duration.value>0&&demo.value.content.courses.find(c=>'video-'+c.id===id.value)?.steps.some(s=>s.time>=duration.value))
const busy=ref(false),percent=ref(0),duration=ref(0),ready=ref(false),picker=ref()
function release(){
  if(preview.value)URL.revokeObjectURL(preview.value)
  preview.value=''
  file.value=null
  ready.value=false
  duration.value=0
}
onUnmounted(release)
watch(id,()=>{
  release()
  if(picker.value)picker.value.value=''
  credit.value=active.value?.credit||''
  permission.value=active.value?.permission||''
},{immediate:true})
function choose(){
  release()
  const f=picker.value.files[0]
  if(!f)return
  if(!f.size||f.size>(video.value?200:8)*1024*1024||!(video.value?/\.(mp4|webm)$/i:/\.(png|jpe?g|webp)$/i).test(f.name)){
    picker.value.value=''
    return notify('请检查文件格式和大小。')
  }
  file.value=f
  preview.value=URL.createObjectURL(f)
}
async function submit(remove=false){
  if(busy.value)return
  if(remove&&!confirm('确定移除该素材？有内置素材的位置将恢复默认内容。'))return
  if(!remove&&(!ready.value||!credit.value||!permission.value))return notify('请先确认预览、来源和授权。')
  busy.value=true
  percent.value=0
  const params=new URLSearchParams({id:id.value,revision:demo.value.revision,remove:remove?'1':'0',credit:credit.value,permission:permission.value,duration:duration.value})
  try{
    await new Promise((resolve,reject)=>{
      const xhr=new XMLHttpRequest()
      xhr.open('POST','/api/pankou/upload?'+params)
      xhr.responseType='json'
      xhr.timeout=300000
      xhr.upload.onprogress=e=>{if(e.lengthComputable)percent.value=Math.round(e.loaded/e.total*100)}
      xhr.onerror=xhr.ontimeout=xhr.onabort=()=>reject(Error('上传中断，请检查连接。'))
      xhr.onload=()=>xhr.response?.ok?resolve():reject(Error(xhr.response?.message||'保存失败'))
      xhr.send(remove?null:file.value)
    })
    release()
    if(picker.value)picker.value.value=''
    if(remove)credit.value=permission.value=''
    await refresh()
    notify(connectionError.value?'已保存，请刷新查看。':remove?'素材已移除':'素材已保存')
  }catch(e){notify(e.message)}finally{busy.value=false}
}
</script>
<template>
<form class="grid" @submit.prevent="submit()">
  <h2>照片与课程视频</h2>
  <label>展示位置<select :disabled="busy" v-model="id"><option v-for="t in targets" :key="t.id" :value="t.id">{{t.name}}</option></select></label>
  <p>{{video?'MP4 或 WebM，最大 200 MB。请核对视频时间点。':'JPG、PNG 或 WebP，最大 8 MB。'}}</p>
  <input ref="picker" type="file" :disabled="busy" :accept="video?'.mp4,.webm':'.jpg,.jpeg,.png,.webp'" @change="choose">
  <figure v-if="preview||active" :key="preview||active.file">
    <video v-if="video" :src="preview||mediaUrl(active)" controls preload="metadata" @loadedmetadata="duration=$event.target.duration;ready=Number.isFinite(duration)&&duration>0" @error="notify('无法预览视频，请检查编码。')"/>
    <img v-else :src="preview||mediaUrl(active)" alt="素材预览" @load="ready=true" @error="notify('图片无法读取，请重新选择。')">
    <figcaption>{{file?'待上传 · '+file.name:'已关联 · '+active.credit}}</figcaption>
  </figure>
  <p v-if="truncated" role="alert">部分步骤超出视频时长，会定位至最后一秒。请在制作步骤中调整时间。</p>
  <label>拍摄人或来源<input required maxlength="100" v-model.trim="credit" :disabled="busy"></label>
  <label>使用授权<input required maxlength="100" v-model.trim="permission" placeholder="如本人拍摄、已获拍摄者授权" :disabled="busy"></label>
  <div v-if="busy" role="status"><progress :value="percent" max="100"/> {{percent}}% {{percent===100?'保存中…':''}}</div>
  <button class="btn" :disabled="busy||!file||!ready">{{active?'替换素材':'上传素材'}}</button>
  <button v-if="active" type="button" class="btn secondary" :disabled="busy" @click="submit(true)">移除当前素材</button>
</form>
</template>
<style scoped>
figure{margin:0;overflow-wrap:anywhere}img,video{display:block;width:100%;max-height:320px;object-fit:contain;background:#171e21}select,input{min-width:0;width:100%}form,label{min-width:0}
</style>
