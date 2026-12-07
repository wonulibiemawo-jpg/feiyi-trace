<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { courses, postStatuses, works } from '../data/pankou'
import { demo, eventTime, favoritesFor, notify, signIn, signOut, stepsFor, saveChange, serverMode, viewer } from '../data/demoStore'

const route = useRoute()
const router = useRouter()
const nickname = ref('')
const password = ref('')
const entering = ref(false)
const active = ref('概览')
const tabs = ['收藏', '学习记录', '答题记录', '报名记录', '我的帖子']
const ownWorks = computed(() => works.filter(work => favoritesFor(viewer.value?.id).includes(work.id)))
const ownCourses = computed(() => courses.filter(course => stepsFor(viewer.value?.id, course.id).length))
const ownAttempts = computed(() => demo.value.attempts.filter(item => item.owner === viewer.value?.id))
const ownPosts = computed(() => demo.value.posts.filter(item => item.owner === viewer.value?.id))
const ownRegistrations = computed(() => demo.value.registrations.filter(item => item.owner === viewer.value?.id)
  .map(item => ({ ...item, event: demo.value.events.find(event => event.id === item.eventId) })).filter(item => item.event))
const courseProgress = computed(() => courses.map(course => ({
  ...course,
  viewed: course.steps.filter((_, index) => stepsFor(viewer.value?.id, course.id).includes(index)).length,
})))
const nextCourse = computed(() => courseProgress.value.find(course => course.viewed > 0 && course.viewed < course.steps.length)
  || courseProgress.value.find(course => course.viewed < course.steps.length))
const lastAttempt = computed(() => ownAttempts.value[0])
const stats = computed(() => [
  { tab: '学习记录', label: '已学步骤', count: courseProgress.value.reduce((total, course) => total + course.viewed, 0) },
  { tab: '收藏', label: '已收藏', count: ownWorks.value.length },
  { tab: '答题记录', label: '答题记录', count: ownAttempts.value.length },
  { tab: '报名记录', label: '有效报名', count: ownRegistrations.value.filter(item => item.status === 'active').length },
])

async function login(name, signup = false) {
  if (entering.value) return
  entering.value = true
  const success = await signIn(name, password.value, signup)
  entering.value = false
  if (!success) return
  active.value = '概览'
  password.value = ''
  const next = route.query.next
  if (typeof next === 'string' && /^\/(?![\\/])/.test(next) && router.resolve(next).name !== 'account') router.push(next)
}

async function deletePost(post) {
  if (post.owner !== viewer.value?.id || !window.confirm('删除这篇帖子及其评论？')) return
  if (await saveChange('removePost', { id: post.id }, state => {
    state.posts = state.posts.filter(item => item.id !== post.id)
    state.comments = state.comments.filter(item => item.postId !== post.id)
  })) notify('帖子已删除')
}
</script>

<template>
  <section class="shell page narrow">
    <header class="page-heading"><h1>个人中心</h1><p>查看你的收藏、学习记录、报名和帖子。</p></header>
    <p v-if="!serverMode" class="demo-note">前端演示 · 体验昵称、记录和图片保存在当前浏览器。请勿填写个人敏感信息。</p>
    <form v-if="!viewer" class="panel account-form" @submit.prevent="login(nickname)">
      <h2>{{ serverMode ? '账户登录' : '进入体验账户' }}</h2><p>{{ serverMode ? '第一次使用请先注册，登录后可继续之前的学习。' : '使用新昵称创建本机档案，使用已有昵称继续体验。' }}</p>
      <label>体验昵称<input v-model.trim="nickname" required minlength="2" maxlength="16" placeholder="输入 2–16 个字符"></label>
      <label v-if="serverMode">密码<input v-model="password" required type="password" minlength="8" maxlength="128" autocomplete="current-password"></label>
      <div class="actions">
        <button v-if="serverMode" type="button" class="btn secondary" :disabled="entering" @click="login(nickname, true)">注册</button>
        <button class="btn" :disabled="entering">{{ serverMode ? '登录' : '进入个人中心' }}</button>
        <button type="button" class="btn secondary" v-if="!serverMode" @click="login('体验学员')">使用体验学员</button>
      </div>
    </form>
    <template v-else>
      <div class="panel account-profile">
        <div class="account-avatar" aria-hidden="true">{{ Array.from(viewer.name)[0] }}</div>
        <div class="account-identity"><h2>{{ viewer.name }}</h2><p>我的盘扣学习档案</p></div>
        <button class="btn secondary small" @click="signOut">退出登录</button>
      </div>
      <div class="filters account-tabs" aria-label="个人记录类型">
        <button v-for="tab in ['概览', ...tabs]" :key="tab" class="chip" :aria-pressed="active === tab" @click="active = tab">{{ tab }}</button>
      </div>
      <div v-if="active === '概览'" class="account-overview">
        <div class="account-stats" aria-label="学习记录统计">
          <button v-for="stat in stats" :key="stat.tab" type="button" @click="active = stat.tab">
            <strong>{{ stat.count }}</strong><span>{{ stat.label }}</span>
          </button>
        </div>
        <div class="grid two">
          <section class="panel account-summary">
            <h2>制作学习</h2>
            <template v-if="nextCourse">
              <p><strong>{{ nextCourse.name }}</strong></p>
              <progress :value="nextCourse.viewed" :max="nextCourse.steps.length" aria-label="当前课程学习进度"></progress>
              <p class="muted">已查看 {{ nextCourse.viewed }} / {{ nextCourse.steps.length }} 步</p>
              <RouterLink class="text-link" :to="{ name: 'courses', params: { id: nextCourse.id } }">{{ nextCourse.viewed ? '继续学习' : '开始学习' }} ↗</RouterLink>
            </template>
            <template v-else>
              <p>基础制作步骤已全部看完。</p>
              <RouterLink class="text-link" :to="{ name: 'courses' }">回看课程 ↗</RouterLink>
            </template>
          </section>
          <section class="panel account-summary">
            <h2>最近一次答题</h2>
            <template v-if="lastAttempt">
              <p><strong>{{ lastAttempt.title }}</strong></p>
              <p>答对 {{ lastAttempt.total - lastAttempt.wrong.length }} / {{ lastAttempt.total }} 题</p>
              <RouterLink class="text-link" :to="{ name: 'result', params: { id: lastAttempt.id } }">查看答题结果 ↗</RouterLink>
            </template>
            <template v-else>
              <p>还没有答题记录。可以选一组跟着课程做。</p>
              <RouterLink class="text-link" :to="{ name: 'quiz' }">去答题 ↗</RouterLink>
            </template>
          </section>
        </div>
      </div>
      <section v-else-if="active === '收藏'" class="panel record-list">
        <p v-if="!ownWorks.length">还没有收藏的盘扣资料。<RouterLink class="text-link" :to="{ name: 'works' }">前往图鉴 ↗</RouterLink></p>
        <RouterLink v-for="work in ownWorks" :key="work.id" class="record-row" :to="{ name: 'detail', params: { id: work.id } }"><strong>{{ work.name }}</strong><span>{{ work.category }} ↗</span></RouterLink>
      </section>
      <section v-else-if="active === '学习记录'" class="panel record-list">
        <p v-if="!ownCourses.length">还没有已查看的步骤。<RouterLink class="text-link" :to="{ name: 'courses' }">开始制作学习 ↗</RouterLink></p>
        <RouterLink v-for="course in ownCourses" :key="course.id" class="record-row" :to="{ name: 'courses', params: { id: course.id } }"><strong>{{ course.name }}</strong><span>{{ stepsFor(viewer.id, course.id).length }} / {{ course.steps.length }} 步 ↗</span></RouterLink>
      </section>
      <section v-else-if="active === '答题记录'" class="panel record-list">
        <p v-if="!ownAttempts.length">还没有答题记录。<RouterLink class="text-link" :to="{ name: 'quiz' }">去答题 ↗</RouterLink></p>
        <RouterLink v-for="attempt in ownAttempts" :key="attempt.id" class="record-row" :to="{ name: 'result', params: { id: attempt.id } }"><div><strong>{{ attempt.title }}</strong><small>{{ new Date(attempt.date).toLocaleString('zh-CN') }}</small></div><span>答对 {{ attempt.total - attempt.wrong.length }} / {{ attempt.total }} 题 ↗</span></RouterLink>
      </section>
      <section v-else-if="active === '报名记录'" class="panel record-list">
        <p v-if="!ownRegistrations.length">还没有活动报名。<RouterLink class="text-link" :to="{ name: 'events' }">查看体验活动 ↗</RouterLink></p>
        <RouterLink v-for="item in ownRegistrations" :key="item.eventId" class="record-row" :to="{ name: 'events', params: { id: item.eventId } }"><div><strong>{{ item.event.title }}</strong><small>{{ eventTime(item.event.time) }}</small></div><span>{{ item.status === 'active' ? '已报名' : item.status === 'event-cancelled' ? '活动已取消' : '已取消报名' }} ↗</span></RouterLink>
      </section>
      <section v-else class="panel record-list">
        <p v-if="!ownPosts.length">还没有发布的帖子。</p>
        <RouterLink class="btn" :to="{ name: 'new-post' }">发布帖子</RouterLink>
        <article v-for="post in ownPosts" :key="post.id" class="record-row post-record">
          <div><RouterLink class="text-link" :to="{ name: 'post', params: { id: post.id } }">{{ post.title }}</RouterLink>
            <small>{{ postStatuses[post.status] }}<template v-if="post.reason"> · {{ post.reason }}</template></small></div>
          <div class="actions">
            <RouterLink class="btn secondary small" :to="{ name: 'edit-post', params: { id: post.id } }">编辑</RouterLink>
            <button class="btn secondary small" @click="deletePost(post)">删除</button>
          </div>
        </article>
      </section>
    </template>
  </section>
</template>

<style scoped>
.account-profile { display: flex; align-items: center; gap: 14px; }
.account-avatar {
  flex: 0 0 48px;
  height: 48px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #f1e3d7;
  color: var(--red-dark);
  font-size: 1.3rem;
  font-weight: 700;
}
.account-identity { flex: 1; min-width: 0; }
.account-identity h2 { margin-bottom: 2px; font-size: 1.4rem; }
.account-identity p { margin: 0; color: var(--muted); font-size: .85rem; }
.account-overview { display: grid; gap: 18px; }
.account-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); border: 1px solid var(--line); }
.account-stats button { display: grid; gap: 2px; padding: 12px 4px; border: 0; background: #f0eadf; color: var(--ink); }
.account-stats button + button { border-left: 1px solid var(--line); }
.account-stats button:hover { background: #f1e3d7; }
.account-stats strong { color: var(--red-dark); font-size: 1.35rem; }
.account-stats span { font-size: .82rem; }
.account-summary h2 { font-size: 1.24rem; }
</style>
