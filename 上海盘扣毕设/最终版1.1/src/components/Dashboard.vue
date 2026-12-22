<script setup>
import {computed,ref} from 'vue'
import {demo} from '../data/demoStore'
import {courses} from '../data/pankou'
import {dashboard} from '../data/insights'
const wide=ref(false)
const stats=computed(()=>demo.value.dashboard||dashboard(demo.value,courses))
const peak=computed(()=>Math.max(1,...stats.value.lessons.map(l=>l.started)))
</script>
<template>
<section class="panel board" :class="{wide}">
  <header><h2>站点概览</h2><button class="text-link" @click="wide=!wide" :aria-pressed="wide">{{wide?'退出大屏':'大屏查看'}}</button></header>
  <div class="metrics">
    <div v-for="[label,n] in [['账号',demo.profiles.length],['设计作品',stats.designs],['交卷次数',stats.attempts],['答题正确率',stats.accuracy],['公开帖子',demo.posts.filter(p=>p.status==='approved').length],['有效报名',demo.registrations.filter(r=>r.status==='active').length]]" :key="label">{{label}}<strong>{{n}}</strong></div>
  </div>
  <h3>课程学习情况</h3>
  <p>只统计已标记的步骤。浅色为开始学习，深色为看完全部步骤。</p>
  <div v-for="row in stats.lessons" :key="row.name" class="bars">
    <span>{{row.name}}</span>
    <div><i :style="{width:row.started/peak*100+'%'}"></i><b :style="{width:row.finished/peak*100+'%'}"></b></div>
    <small>开始 {{row.started}} 人 · 看完 {{row.finished}} 人</small>
  </div>
</section>
</template>
<style scoped>
.board.wide{position:fixed;inset:0;z-index:1000;overflow:auto;padding:5vw}
header,.metrics{display:flex;justify-content:space-between;gap:20px;align-items:center;flex-wrap:wrap}
.metrics{background:var(--jade);color:#f3e0cc;border-radius:8px;padding:22px;margin:16px 0 26px}
strong{display:block;font:2rem Georgia;color:white}
.bars{display:grid;grid-template-columns:10em 1fr 12em;gap:12px;align-items:center;margin-top:14px}
.bars div{position:relative;background:#eee8e2;height:14px;border-radius:4px;overflow:hidden}
i,b{position:absolute;inset:0;background:#ddc1c9}b{background:var(--red)}
@media(max-width:780px){.bars{grid-template-columns:1fr auto}.bars div{grid-row:2;grid-column:1/-1}.metrics div{width:43%}}
</style>
