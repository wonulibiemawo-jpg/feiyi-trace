<script setup>
import {computed,ref} from 'vue'
import {demo,viewer,saveChange,notify} from '../data/demoStore'
const query=ref(''),filter=ref(''),busy=ref(false)
const users=computed(()=>demo.value.profiles.filter(u=>u.name.includes(query.value.trim())&&(!filter.value||(filter.value==='disabled'?u.disabled:u.role===filter.value))))
const author=id=>demo.value.profiles.find(u=>u.id===id)?.name||id
const posts=id=>demo.value.posts.filter(p=>p.owner===id&&p.status==='approved')
async function change(u,role){
  const label=role?(u.role==='admin'?'改为学员':'设为管理员'):(u.disabled?'启用':'禁用')
  if(!confirm('确定将「'+u.name+'」'+label+'？该账号需要重新登录。'))return
  busy.value=true
  try{
    const ok=role?await saveChange('userRole',{id:u.id,role:u.role==='admin'?'member':'admin'}):await saveChange('userStatus',{id:u.id,disabled:!u.disabled})
    if(ok)notify('账号已更新')
  }finally{busy.value=false}
}
</script>
<template>
<section class="panel">
  <h2>用户管理 · {{users.length}}</h2>
  <div class="tools"><input v-model="query" type="search" placeholder="搜索昵称"><select v-model="filter" aria-label="筛选用户"><option value="">全部账号</option><option value="member">学员</option><option value="admin">管理员</option><option value="disabled">已禁用</option></select></div>
  <p v-if="!users.length">没有匹配的账号</p>
  <article v-for="u in users" :key="u.id">
    <div><strong>{{u.name}}</strong> · {{u.role==='admin'?'管理员':'学员'}} · {{u.disabled?'已禁用':'正常'}}
      <p>{{u.joined?'注册于 '+new Date(u.joined).toLocaleDateString():'未记录注册日期'}}</p>
      <details v-if="posts(u.id).length"><summary>公开帖子 {{posts(u.id).length}} 篇</summary>
        <details v-for="p in posts(u.id)" :key="p.id"><summary>{{p.title}}</summary><p>{{p.body}}</p></details>
      </details><small v-else>暂无公开帖子</small>
    </div>
    <div class="tools" v-if="viewer?.name==='站点管理员'&&u.id!==viewer.id">
      <button class="btn secondary small" :disabled="busy" @click="change(u,true)">{{u.role==='admin'?'改为学员':'设为管理员'}}</button>
      <button class="btn small" :disabled="busy" @click="change(u,false)">{{u.disabled?'启用':'禁用'}}</button>
    </div>
  </article>
  <details><summary>最近操作记录（{{demo.logs.length}}）</summary>
    <article v-for="l in demo.logs" :key="l.id"><span>{{author(l.actor)}} · {{l.action_name}}　{{author(l.target_id)}}</span><small>{{new Date(l.created).toLocaleString()}}</small></article>
  </details>
</section>
</template>
<style scoped>
article,.tools{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
article{border-bottom:1px solid var(--line);justify-content:space-between;padding:16px 0;overflow-wrap:anywhere}
.tools{margin:12px 0}.tools>*{width:auto;max-width:100%}summary{cursor:pointer;color:var(--jade);margin:10px 0}details details{padding-left:16px}small,p{color:var(--muted)}
</style>
