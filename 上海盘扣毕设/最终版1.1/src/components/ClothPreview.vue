<script setup>
import { ref, watchEffect } from 'vue'
import { fabricLayer, fastener } from './tailoring'
const props = defineProps({ model:Object, interactive:Boolean })
const emit = defineEmits(['move'])
const canvas = ref()
// Reuse the fabric while the user drags or scales a knot.
let background, previous
function paint(c,d) {
  const key=[d.fabric,d.cord,d.pattern,d.garment].join('/')
  if(key!==previous){
    background=document.createElement('canvas')
    background.width=c.width
    background.height=c.height
    const layer=background.getContext('2d')
    layer.scale(1.5,1.5)
    fabricLayer(layer,d)
    previous=key
  }
  const g=c.getContext('2d')
  g.resetTransform()
  g.drawImage(background,0,0)
  g.scale(1.5,1.5)
  fastener(g,d.art,d.x,d.y,d.size/100,d.cord)
}
watchEffect(()=>{ if(canvas.value) paint(canvas.value,props.model) })
function move(e){
  if(!props.interactive || !canvas.value.hasPointerCapture(e.pointerId)) return
  const r=canvas.value.getBoundingClientRect()
  emit('move', Math.round((e.clientX-r.left)*800/r.width), Math.round((e.clientY-r.top)*600/r.height))
}
defineExpose({ image:(type='png')=>canvas.value.toDataURL('image/'+type,.86) })
</script>
<template>
  <canvas ref="canvas" width="1200" height="900" :class="{editable:interactive}" role="img" aria-label="衣襟盘扣配色示意图"
    @pointerdown="interactive && ($event.target.setPointerCapture($event.pointerId),move($event))" @pointermove="move"/>
</template>
<style scoped>
canvas{display:block;width:100%;height:auto}
.editable{touch-action:none;cursor:grab}
.editable:active{cursor:grabbing}
</style>
