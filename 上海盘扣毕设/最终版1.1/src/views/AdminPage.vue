<script setup>
import ReviewHint from '../components/ReviewHint.vue'
import Dashboard from '../components/Dashboard.vue'
import {flags} from '../data/insights'
import UserManager from '../components/UserManager.vue'
import UploadPanel from '../components/UploadPanel.vue'
import ContentEditor from '../components/ContentEditor.vue'
import MediaEditor from '../components/MediaEditor.vue'
import { computed, ref } from 'vue'
import { courses, postStatuses, questions, works } from '../data/pankou'
import { adminMode, demo, eventStatus, eventTime, newId, notify, registrationCount, saveChange, serverMode, isAdmin } from '../data/demoStore'

const tabs = ['帖子审核', '活动管理', '素材管理',...(serverMode?['盘扣资料','制作步骤','题库管理','用户管理']:[]),'数据大屏']
const active = ref(tabs[0])
const pending = computed(() => demo.value.posts.filter(item => item.status === 'pending'))
const queue = computed(() => [...pending.value, ...demo.value.posts.filter(item => item.status !== 'pending')])
const reasons = ref({})
const error = ref('')
const editing = ref(null)
const rosterId = ref('')
const roster = computed(() => demo.value.registrations.filter(item => item.eventId === rosterId.value && item.status === 'active')
  .map(item => demo.value.profiles.find(profile => profile.id === item.owner)?.name || '未知档案'))

async function review(post, status) {
  if (!adminMode.value) return
  const reason = reasons.value[post.id]?.trim() || ''
  if (status === 'rejected' && !reason) {
    notify('退回帖子前请填写审核原因。')
    return
  }
  if (await saveChange('review', { id: post.id, status, reason }, state => {
    const item = state.posts.find(entry => entry.id === post.id)
    item.status = status
    item.reason = status === 'rejected' ? reason : ''
  })) {
    delete reasons.value[post.id]
    notify(status === 'approved' ? '帖子已通过审核' : '帖子已退回')
  }
}

async function deleteComment(id) {
  if (!adminMode.value || !window.confirm('删除这条评论？')) return
  if (await saveChange('removeComment', { id }, state => { state.comments = state.comments.filter(item => item.id !== id) })) notify('评论已删除')
}

function editEvent(event) {
  error.value = ''
  editing.value = event ? { ...event } : { id: '', title: '', mode: '线下体验', location: '', description: '', time: '', deadline: '', capacity: 12, status: 'open' }
}

async function saveEvent() {
  if (!adminMode.value || !editing.value) return
  const event = { ...editing.value }
  if (!event.title || !event.location || !event.description || !event.time || !event.deadline
    || !Number.isInteger(event.capacity) || event.capacity < 1) {
    error.value = '请填写所有必填信息并设置有效名额。'
    return
  }
  if (new Date(event.deadline) > new Date(event.time)) {
    error.value = '报名截止时间需早于或等于活动时间。'
    return
  }
  if (event.capacity < registrationCount(event.id)) {
    error.value = '名额不能少于当前有效报名人数。'
    return
  }
  if (await saveChange('saveEvent', event, state => {
    if (event.id) state.events = state.events.map(item => item.id === event.id ? event : item)
    else state.events.unshift({ ...event, id: newId() })
  })) {
    editing.value = null
    notify('测试活动已保存')
  }
}

async function cancelEvent(event) {
  if (!adminMode.value || event.status !== 'open' || !window.confirm('取消该活动并更新有效报名状态？')) return
  if (await saveChange('cancelEvent', { id: event.id }, state => {
    state.events.find(item => item.id === event.id).status = 'cancelled'
    for (const item of state.registrations) {
      if (item.eventId === event.id && item.status === 'active') item.status = 'event-cancelled'
    }
  })) {
    if (editing.value?.id === event.id) editing.value = null
    notify('测试活动已取消')
  }
}
</script>

<template>
  <section class="shell page admin">
    <header class="page-heading admin-heading">
      <div><h1>{{serverMode?'站点管理':'管理演示'}}</h1><small v-if="demo.engine">当前数据库 · {{demo.engine==='mysql'?'MySQL':'SQLite'}}</small><p>{{serverMode?'维护课程、素材、用户和活动。':'审核帖子、管理活动与报名。完整内容管理请运行「启动盘扣网站.cmd」。'}}</p></div>
      <button v-if="adminMode && (!serverMode || isAdmin)" class="btn secondary small" type="button" @click="adminMode = false">{{serverMode?'退出管理页':'退出管理演示'}}</button>
    </header>
    <p v-if="!serverMode" class="demo-note">前端演示 · 管理身份、审核结果和报名名单仅用于本机流程展示。</p>
    <div v-if="serverMode && !isAdmin" class="empty"><h2>请登录站点管理员账号</h2><RouterLink class="btn" :to="{ name: 'account', query: { next: '/admin' } }">前往个人中心</RouterLink></div>
    <div v-else-if="!adminMode" class="empty"><h2>{{serverMode?'管理员已登录':'进入管理预览'}}</h2><button class="btn" @click="adminMode = true">{{ serverMode ? '进入管理页' : '进入管理员演示' }}</button></div>
    <template v-else>
      <div class="admin-navigation" role="group" aria-label="管理模块">
        <button v-for="tab in tabs" :key="tab" type="button" :aria-pressed="active === tab" @click="active = tab">
          {{ tab }}<span v-if="tab === tabs[0] && pending.length" class="tag">{{ pending.length }} 待审</span>
        </button>
      </div>
      <template v-if="active === tabs[0]">
        <p v-if="!pending.length" class="review-empty">当前没有待审核帖子。</p>
        <details v-for="item in queue" :key="item.id" class="panel admin-item">
          <summary class="review-summary">
            <span>{{ item.title }}</span>
            <span class="tag" :class="{ status: item.status === 'approved' }">{{ postStatuses[item.status] }}</span>
          </summary>
          <p class="muted">{{ item.type }} · {{ item.author }}<template v-if="item.reason"> · 退回原因 {{ item.reason }}</template></p>
          <p class="post-body">{{ item.body }}</p>
          <div v-if="item.images.length" class="grid two post-images"><img v-for="(src, index) in item.images" :key="index" :src="src" :alt="'待审附件 ' + (index + 1)"></div>
          <div class="form-stack review-actions">
              <p class="callout">文本初筛 · {{flags(item).join('，')||'未命中预设规则'}}。请人工核对正文与附件。</p>
              <ReviewHint v-if="demo.assistant" :id="item.id" :key="item.body+item.title"/>
            <label>退回原因<input v-model="reasons[item.id]" maxlength="120" placeholder="说明需要调整的地方"></label>
            <div class="actions">
              <button v-if="item.status !== 'approved'" class="btn small" @click="review(item, 'approved')">审核通过</button>
              <button class="btn danger small" @click="review(item, 'rejected')">退回帖子</button>
            </div>
          </div>
          <div v-for="comment in demo.comments.filter(entry => entry.postId === item.id)" :key="comment.id" class="record-row">
            <span>{{ comment.author }} · {{ comment.body }}</span><button class="btn danger small" @click="deleteComment(comment.id)">删除评论</button>
          </div>
        </details>
      </template>
      <template v-else-if="active === tabs[1]">
        <div class="toolbar">
          <h2 class="event-list-title">活动列表</h2>
          <button class="btn" @click="editEvent(null)"><span aria-hidden="true">＋</span> 新建测试活动</button>
        </div>
        <form v-if="editing" class="panel form-stack admin-item" @submit.prevent="saveEvent">
          <h2>{{ editing.id ? '编辑测试活动' : '新建测试活动' }}</h2>
          <label>活动主题<input v-model.trim="editing.title" required maxlength="60"></label>
          <label>活动形式<select v-model="editing.mode"><option>线下体验</option><option>线上分享</option></select></label>
          <label>地点或参与方式<input v-model.trim="editing.location" required maxlength="120"></label>
          <label>活动内容<textarea v-model.trim="editing.description" required maxlength="500" rows="3"></textarea></label>
          <div class="grid two">
            <label>活动时间<input v-model="editing.time" required type="datetime-local"></label>
            <label>报名截止<input v-model="editing.deadline" required type="datetime-local"></label>
          </div>
          <label>人数上限<input v-model.number="editing.capacity" required type="number" min="1" max="10000"></label>
          <p v-if="error" class="form-error" role="alert">{{ error }}</p>
          <div class="actions"><button class="btn">保存活动</button><button type="button" class="btn secondary" @click="editing = null">关闭表单</button></div>
        </form>
        <article v-for="event in demo.events" :key="event.id" class="panel admin-item">
          <div class="event-row">
            <div>
              <h2>{{ event.title }}</h2>
              <p class="muted">{{ eventTime(event.time) }} · {{ eventStatus(event) }} · 有效报名 {{ registrationCount(event.id) }} / {{ event.capacity }} 人</p>
            </div>
            <div class="actions">
              <button v-if="event.status === 'open'" class="btn secondary small" @click="editEvent(event)">编辑活动</button>
              <button class="btn secondary small" :aria-expanded="rosterId === event.id" @click="rosterId = rosterId === event.id ? '' : event.id">{{ rosterId === event.id ? '收起名单' : '查看有效名单' }}</button>
              <button v-if="event.status === 'open'" class="btn danger small" @click="cancelEvent(event)">取消活动</button>
            </div>
          </div>
          <div v-if="rosterId === event.id" class="callout">
            <p v-if="!roster.length">当前没有有效报名。</p><ul v-else><li v-for="name in roster" :key="name">{{ name }}</li></ul>
          </div>
        </article>
      </template>
      <Dashboard v-else-if="active==='数据大屏'"/>
      <UserManager v-else-if="active==='用户管理'"/>
      <ContentEditor v-else-if="tabs.indexOf(active)>=3" :key="active" :kind="['works','steps','questions'][tabs.indexOf(active)-3]"/>
      <div v-else class="panel record-list">
        <UploadPanel v-if="serverMode"/><MediaEditor v-else/>
        <RouterLink class="record-row" :to="{ name: 'works' }"><strong>盘扣样式</strong><span>{{ works.length }} 款 ↗</span></RouterLink>
        <RouterLink class="record-row" :to="{ name: 'courses' }"><strong>制作步骤</strong><span>{{ courses.length }} 组 ↗</span></RouterLink>
        <RouterLink class="record-row" :to="{ name: 'quiz' }"><strong>知识题</strong><span>{{ questions.length }} 道 ↗</span></RouterLink>
      </div>
    </template>
  </section>
</template>

<style scoped>
.admin { max-width: 1010px; }
.admin-heading { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; }
.admin-navigation { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5px; padding: 5px; margin-bottom: 20px; background: #eeeade; border-radius: 9px; }
.admin-navigation button { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 5px; padding: 6px; min-height: 44px; border-radius: var(--control-radius); border: 1px solid transparent; background: transparent; color: var(--ink); font-weight: 700; }
.admin-navigation button:hover { color: var(--jade-dark); background: var(--surface); }
.admin-navigation button[aria-pressed=true] { background: var(--jade); color: #fff9ec; }
.review-empty { color: var(--muted); }
.review-summary > span:first-child { margin-right: .5em; }
.review-actions { padding-top: 13px; border-top: 1px solid var(--line); }
.event-list-title { margin: 0; font-size: 1.35rem; }
.event-row { display: flex; align-items: center; justify-content: space-between; gap: 12px 24px; flex-wrap: wrap; }
.event-row p:last-child { margin: 0; }
@media (max-width: 430px) {
  .admin-navigation { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .admin-navigation button { font-size: .84rem; }
}
</style>
