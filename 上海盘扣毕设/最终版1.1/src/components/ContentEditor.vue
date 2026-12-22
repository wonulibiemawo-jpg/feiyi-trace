<script setup>
import {computed,ref} from 'vue'
import {demo,notice,notify,saveChange} from '../data/demoStore'
import {reference,resources,stepKey} from '../data/reviewLinks'
import {materialSource} from '../data/provenance'
import {categories} from '../data/pankou'
import KnotArt from './KnotArt.vue'

const props=defineProps({kind:String})
const title={works:'盘扣资料',steps:'制作步骤',questions:'题目'}[props.kind]
const content=computed(()=>demo.value.content)
const course=ref(content.value.courses[0].id)
const lesson=computed(()=>content.value.courses.find(c=>c.id===course.value))
const search=ref('')
const draft=ref(null)
const busy=ref(false)
const dialog=ref()
const message=ref('')
const rows=computed(()=>{
  const items=props.kind==='steps'?lesson.value.steps:content.value[props.kind]
  return items.map((row,i)=>({row,id:row.id??i,label:row.name||row.prompt||row.title,
    note:row.category||content.value.courses.find(c=>c.id===row.course)?.name||'第 '+(i+1)+' 步'}))
    .filter(r=>(r.label+r.note).includes(search.value.trim()))
})
function edit(entry){
  message.value=''
  const item=entry?JSON.parse(JSON.stringify(entry.row)):{
    course:course.value,category:categories[0],art:0,options:['','',''],answer:0,time:0
  }
  if(props.kind==='works'&&entry) item.source ||= materialSource(item)
  if(props.kind==='steps') item.practice??=true
  if(props.kind==='questions'){
    const key=reference(item)
    const linked=content.value.courses.find(c=>c.id===item.course)
    item.reference=Object.hasOwn(resources,key)||linked?.steps.some((s,i)=>stepKey(s,i)===key)?key:'course'
  }
  draft.value={kind:props.kind,course:course.value,id:entry?.id??null,item,revision:demo.value.revision}
  dialog.value.showModal()
}
async function submit(entry){
  if(busy.value)return
  if(entry&&!confirm('确认删除「'+entry.label+'」？此操作无法撤销。'))return
  busy.value=true
  try{
    const input=entry?{kind:props.kind,course:course.value,id:entry.id,remove:true}:draft.value
    const result=await saveChange('content',input)
    if(result){
      search.value=''
      dialog.value.close()
      notify(title+(entry?'已删除':'已发布'))
    }else message.value=notice.value||'未保存，请刷新页面后再试。'
  }finally{busy.value=false}
}
</script>
<template>
<section class="manager">
  <div class="toolbar">
    <h2>{{title}} · {{rows.length}}</h2>
    <button class="btn" @click="edit()">新增{{title}}</button>
  </div>
  <div class="selectors">
    <label v-if="kind==='steps'">选择课程
      <select v-model="course" @change="search=''"><option v-for="c in content.courses" :key="c.id" :value="c.id">{{c.name}}</option></select>
    </label>
    <label>搜索{{title}}<input type="search" v-model="search" placeholder="输入关键词"></label>
  </div>
  <div v-for="entry in rows" :key="entry.id" class="record-row">
    <div class="copy"><small>{{entry.note}}</small><strong>{{entry.label}}</strong></div>
    <div class="actions">
      <button class="btn small secondary" @click="edit(entry)">编辑</button>
      <button v-if="!(kind==='works'&&entry.row.film)" class="btn small danger" :disabled="busy" @click="submit(entry)">删除</button>
      <span v-else class="tag">首页关联</span>
    </div>
  </div>
  <p v-if="!rows.length" class="empty">暂无符合条件的内容。</p>
  <p class="muted">{{demo.engine==='mysql'?'MySQL':'SQLite'}} · 内容版本 {{demo.revision}} · 保存后，访客刷新页面即可看到更新。</p>
  <dialog ref="dialog" aria-labelledby="editor-title" @close="draft=null">
    <form v-if="draft" class="form-stack" @submit.prevent="submit()">
      <h2 id="editor-title">{{draft.id===null?'新增':'编辑'}}{{title}}</h2>
      <label v-if="kind!=='steps'">关联课程<select v-model="draft.item.course" @change="draft.item.reference='course'" :disabled="draft.item.film">
        <option v-for="c in content.courses" :key="c.id" :value="c.id">{{c.name}}</option>
      </select></label>
      <template v-if="kind==='works'">
        <label>盘扣名称<input required maxlength="40" v-model.trim="draft.item.name"></label>
        <label>分类<select v-model="draft.item.category"><option v-for="c in categories" :key="c">{{c}}</option></select></label>
        <div class="shape"><label>示意图样式<select v-model.number="draft.item.art" :disabled="draft.item.film"><option v-for="i in 15" :key="i" :value="i-1">样式 {{i}}</option></select></label><KnotArt :design="draft.item.art"/></div>
        <label>特点<textarea required maxlength="500" v-model.trim="draft.item.feature"/></label>
        <label>用途<textarea required maxlength="500" v-model.trim="draft.item.use"/></label>
        <label>资料来源<input required maxlength="150" v-model.trim="draft.item.source"></label>
        <small>保存后可在「素材管理」中关联实物图片和拍摄来源。</small>
      </template>
      <template v-else-if="kind==='steps'">
        <p>{{lesson.name}} · {{draft.id===null?'追加步骤':'第 '+(draft.id+1)+' 步'}}</p>
        <label>步骤名称<input required maxlength="70" v-model.trim="draft.item.title"></label>
        <label v-if="lesson.film"><input style="width:auto" type="checkbox" v-model="draft.item.practice"> 加入排序练习（至少两步有图才出题，新增步骤请在素材管理中配图）</label>
        <label v-if="lesson.film">视频时间（秒）<input required type="number" min="0" v-model.number="draft.item.time"></label>
        <label>操作说明<textarea required maxlength="900" v-model.trim="draft.item.body"/></label>
        <label>操作要点<textarea required maxlength="400" v-model.trim="draft.item.tip"/></label>
      </template>
      <template v-else>
        <label>错题回看位置<select v-model="draft.item.reference">
          <option value="course">课程概览</option>
          <option v-for="(s,i) in content.courses.find(c=>c.id===draft.item.course)?.steps" :key="stepKey(s,i)" :value="stepKey(s,i)">第 {{i+1}} 步 · {{s.title}}</option>
          <option v-for="(resource,key) in resources" :key="key" :value="key">{{resource.label}}</option>
        </select></label>
        <label>题干<textarea required maxlength="300" v-model.trim="draft.item.prompt"/></label>
        <label>题型<select :value="draft.item.options.length" @change="draft.item.options=$event.target.value==='2'?['正确','错误']:['','','']; draft.item.answer=0"><option value="3">单选</option><option value="2">判断</option></select></label>
        <label v-for="(_,i) in draft.item.options" :key="i">选项 {{'ABC'[i]}}<input required maxlength="180" v-model.trim="draft.item.options[i]"></label>
        <label>正确选项<select v-model.number="draft.item.answer"><option v-for="(k,i) in ['A','B','C'].slice(0,draft.item.options.length)" :key="k" :value="i">{{k}}</option></select></label>
        <label>答案解析<textarea required maxlength="500" v-model.trim="draft.item.explanation"/></label>
      </template>
      <p role="alert" v-if="message">{{message}}</p>
      <div class="actions">
        <button type="submit" class="btn" :disabled="busy">保存并发布</button>
        <button type="button" class="btn secondary" @click="dialog.close()">取消</button>
      </div>
    </form>
  </dialog>
</section>
</template>
<style scoped>
.selectors,.shape{display:flex;gap:18px;align-items:center;margin:15px 0;flex-wrap:wrap}
label{flex:1;min-width:160px}
.shape svg{width:110px;color:var(--red)}
.copy{flex:1;min-width:140px;overflow-wrap:anywhere}
small{display:block;color:var(--muted)}
.record-row{flex-wrap:wrap}
dialog{border:0;padding:24px;color:var(--ink);background:var(--paper);width:min(94vw,550px);max-height:88dvh;border-radius:8px}
dialog::backdrop{background:#17142baa}
dialog textarea{min-height:70px}
[role=alert]{color:var(--red)}
</style>
