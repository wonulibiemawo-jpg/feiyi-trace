<script setup>
import {ref} from 'vue'
import {viewer,notify,serverMode,saveChange,isAdmin} from '../data/demoStore'
import {book,updateBook} from '../data/account'
import {featured} from '../data/pankou'
import KnotArt from './KnotArt.vue'
const avatar=ref(book.value.avatar??5)
const nickname=ref(book.value.nickname||viewer.value.name)
const bio=ref(book.value.bio||'')
const current=ref(''),next=ref(''),again=ref('')
async function profile(){
  if(!nickname.value.trim())return notify('请填写昵称')
  if(await updateBook({kind:'profile',nickname:nickname.value,avatar:avatar.value,text:bio.value}))notify('个人资料已保存')
}
async function password(){
  if(next.value!==again.value)return notify('两次输入的新密码不同')
  if(await saveChange('password',{current:current.value,next:next.value})){
    current.value=next.value=again.value=''
    notify('密码已修改，其他设备已退出登录')
  }
}
</script>
<template>
<form class="panel" @submit.prevent="profile">
  <p>登录名为「{{ viewer.name }}」。下面的头像、昵称和简介只在个人中心显示。</p>
  <div class="avatars">
    <button v-for="w in featured" type="button" :key="w.id" :aria-pressed="avatar===w.art" @click="avatar=w.art"><KnotArt :design="w.art"/>{{ w.name }}</button>
  </div>
  <label>昵称<input v-model.trim="nickname" maxlength="16" required></label>
  <label>简介<textarea v-model="bio" rows="3" maxlength="120" placeholder="最近在练哪一枚扣？"></textarea></label>
  <button class="btn">保存资料</button>
</form>
<form v-if="serverMode&&!isAdmin" class="panel" @submit.prevent="password">
  <h3>修改密码</h3>
  <label>原密码<input type="password" required v-model="current" maxlength="128" autocomplete="current-password"></label>
  <label>新密码<input type="password" required v-model="next" minlength="8" maxlength="128" autocomplete="new-password"></label>
  <label>再次输入新密码<input type="password" required v-model="again" maxlength="128" autocomplete="new-password"></label>
  <button class="btn">更新密码</button>
</form>
<p v-else>{{ serverMode?'管理员密码由服务配置管理。':'离线体验只使用昵称，不设置密码。' }}</p>
</template>
<style scoped>
form{display:grid;gap:14px;margin-bottom:20px}
.avatars{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
.avatars button{padding:4px 0;background:none;color:var(--jade);border:1px solid var(--line);font-size:.82rem}
.avatars button[aria-pressed=true]{border-color:var(--red);color:var(--red);background:#f5e9d8}
input,textarea{display:block;width:100%}
</style>
