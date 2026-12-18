<script setup>
import { ref, watchEffect } from 'vue'
import { fabricLayer, fastener } from './tailoring'
const props=defineProps({ art:Number })
const plate=ref()
watchEffect(()=>{
  if(!plate.value)return
  const g=plate.value.getContext('2d')
  g.setTransform(2,0,0,2,0,0)
  g.clearRect(0,0,800,530)
  const cord='#cd91ac'
  fabricLayer(g,{fabric:'#304361',cord,pattern:1},true)
  fastener(g,0,400,135,.32,cord)
  const scale=props.art===11 ? .39 : .48
  for(const [x,y] of [[405,236],[494,334],[614,433]]){
    if(props.art===11){
      g.save()
      g.translate(x,y)
      g.rotate(y===236 ? -.25 : y===334 ? -1.02 : -.57)
      fastener(g,11,0,0,scale,cord,true)
      g.restore()
    }else fastener(g,props.art,x,y,scale,cord)
  }
})
</script>
<template>
  <canvas ref="plate" width="1600" height="1060" role="img" aria-label="立领斜襟旗袍配扣示意图"/>
</template>
<style scoped>
canvas{display:block;object-fit:contain;max-width:100%}
</style>
