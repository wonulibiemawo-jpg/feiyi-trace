<script setup>
import {ref,onMounted,onBeforeUnmount,watch} from 'vue'
import {createDress} from './garment'
const props=defineProps({model:Object})
const angle=ref(-6),close=ref(true),canvas=ref()
let start,renderer,frame,settle,dirty=true
function render(){
  clearTimeout(settle)
  if(frame)return
  frame=requestAnimationFrame(()=>{
    frame=0
    if(dirty){renderer.update(props.model);dirty=false}
    const el=canvas.value
    const paint=scale=>{
      if(el.width!==480*scale){
        el.width=480*scale
        el.height=440*scale
      }
      renderer.draw(angle.value,close.value)
    }
    paint(1)
    settle=setTimeout(()=>paint(3),140)
  })
}
onMounted(()=>{
  renderer=createDress(canvas.value)
  render()
})
onBeforeUnmount(()=>{cancelAnimationFrame(frame);clearTimeout(settle)})
watch(()=>props.model,()=>{dirty=true;render()},{deep:true})
watch([close,angle],render)
function grab(e){
  start=angle.value-e.clientX*360/canvas.value.clientWidth
  canvas.value.setPointerCapture(e.pointerId)
}
function drag(e){
  if(canvas.value.hasPointerCapture(e.pointerId))
    angle.value=((start+e.clientX*360/canvas.value.clientWidth)%360+540)%360-180
}
</script>
<template>
<div>
  <div class="stage">
    <canvas ref="canvas" width="960" height="880" :aria-label="(model.garment?'对襟短衫':'立领旗袍')+'三维配色示意'" @pointerdown="grab" @pointermove="drag"/>
    <button class="zoom" :aria-pressed="close" @click="close=!close">{{close?'看全貌':'看领口'}}</button>
  </div>
  <div class="controls">
    <span>拖动旋转 · {{Math.round(angle)}}°</span>
    <input v-model.number="angle" type="range" min="-180" max="180" aria-label="展示角度">
    <button class="text-link" @click="angle=0">回到正面</button>
  </div>
</div>
</template>
<style scoped>
.stage{position:relative;border-radius:9px;overflow:hidden;background:radial-gradient(ellipse at 50% 40%,#fffdf6,#e3d9cd)}
canvas{display:block;width:100%;touch-action:pan-y;cursor:grab}
canvas:active{cursor:grabbing}
.zoom{position:absolute;bottom:14px;right:14px;font-size:.86rem;color:white;background:#15172cd9;border:1px solid #ffffff75;border-radius:5px;padding:7px 15px}
.controls{display:flex;gap:12px;align-items:center;margin-top:10px;font-size:.88rem}
.controls input[type=range]{accent-color:var(--red);min-width:0;flex:1;padding:0;margin:0}
</style>
