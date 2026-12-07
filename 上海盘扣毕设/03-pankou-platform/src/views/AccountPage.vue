<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import KnotArt from '../components/KnotArt.vue'
import { courses, postStatuses, works } from '../data/pankou'
import { demo, eventTime, favoritesFor, notify, signIn, signOut, stepsFor, saveChange, serverMode, viewer } from '../data/demoStore'

const route = useRoute()
const router = useRouter()
const nickname = ref('')
const password = ref('')
const entering = ref(false)
const active = ref('概览')
const tabs = ['概览', '学习记录', '收藏', '答题记录', '报名记录', '我的帖子']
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
  { tab: '学习记录', label: '已看步骤', count: courseProgress.value.reduce((total, course) => total + course.viewed, 0) },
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
  <section class="shell page account">
    <header class="page-heading"><h1>个人中心</h1></header>
    <p v-if="!serverMode" class="demo-note">前端演示 · 体验昵称、记录和图片保存在当前浏览器。请勿填写个人敏感信息。</p>
    <div v-if="!viewer" class="account-entry">
      <div class="entry-copy">
        <h2>保存你的盘扣学习记录</h2>
        <p>收藏想做的盘扣，记下看过的步骤，下次回来接着学。</p>
        <KnotArt :design="2" aria-hidden="true" />
      </div>
      <form class="panel account-form" @submit.prevent="login(nickname)">
        <h2>{{ serverMode ? '账户登录' : '进入体验账户' }}</h2>
        <p>{{ serverMode ? '首次使用请先注册。' : '下次可用相同昵称继续体验。' }}</p>
        <label>体验昵称<input v-model.trim="nickname" required minlength="2" maxlength="16" placeholder="输入 2–16 个字符"></label>
        <label v-if="serverMode">密码<input v-model="password" required type="password" minlength="8" maxlength="128" autocomplete="current-password"></label>
        <div class="actions">
          <button class="btn" :disabled="entering">{{ serverMode ? '登录' : '进入个人中心' }}</button>
          <button v-if="serverMode" type="button" class="btn secondary" :disabled="entering" @click="login(nickname, true)">注册</button>
          <button type="button" class="btn secondary" v-if="!serverMode" @click="login('体验学员')">使用体验学员</button>
        </div>
      </form>
    </div>

    <div v-else class="account-layout">
      <aside class="account-sidebar">
        <div class="account-profile">
          <div class="account-avatar" aria-hidden="true">{{ Array.from(viewer.name)[0] }}</div>
          <strong>{{ viewer.name }}</strong>
          <button class="text-link signout" type="button" @click="signOut">退出登录</button>
        </div>
        <div class="account-tabs" role="group" aria-label="个人记录类型">
          <button v-for="tab in tabs" :key="tab" type="button" :aria-pressed="active === tab" @click="active = tab">{{ tab }}</button>
        </div>
      </aside>

      <div class="account-content">
        <h2 v-if="active !== '概览'" class="record-heading">{{ active }}</h2>
        <div v-if="active === '概览'" class="account-overview">
          <section class="continue-study">
            <div class="study-copy">
              <h2>{{ nextCourse?.viewed ? '继续学习' : nextCourse ? '推荐课程' : '制作学习' }}</h2>
              <template v-if="nextCourse">
                <h3>{{ nextCourse.name }}</h3>
                <p>{{ nextCourse.viewed ? '从首个未查看的步骤接着学。' : nextCourse.intro }}</p>
                <div class="study-progress">
                  <progress :value="nextCourse.viewed" :max="nextCourse.steps.length" aria-label="当前课程浏览进度"></progress>
                  <span>已查看 {{ nextCourse.viewed }} / {{ nextCourse.steps.length }} 步</span>
                </div>
                <RouterLink class="btn" :to="{ name: 'courses', params: { id: nextCourse.id } }">{{ nextCourse.viewed ? '接着学' : '开始学习' }} <span aria-hidden="true">→</span></RouterLink>
              </template>
              <template v-else>
                <p>你已浏览全部课程步骤，可以回看图文或做练习题。</p>
                <RouterLink class="btn" :to="{ name: 'courses' }">回看课程 <span aria-hidden="true">→</span></RouterLink>
              </template>
            </div>
            <KnotArt :design="nextCourse?.art ?? 4" aria-hidden="true" />
          </section>

          <section class="activity-summary">
            <h2>学习档案</h2>
            <div class="account-stats">
              <button v-for="stat in stats" :key="stat.tab" type="button" @click="active = stat.tab">
                <strong>{{ stat.count }}</strong><span>{{ stat.label }}</span>
              </button>
            </div>
          </section>

          <section class="recent-attempt">
            <div>
              <h2>最近答题</h2>
              <p v-if="lastAttempt">{{ lastAttempt.title }} · 答对 {{ lastAttempt.total - lastAttempt.wrong.length }} / {{ lastAttempt.total }} 题</p>
              <p v-else>还没有答题记录。</p>
            </div>
            <RouterLink v-if="lastAttempt" class="text-link" :to="{ name: 'result', params: { id: lastAttempt.id } }">查看结果 →</RouterLink>
            <RouterLink v-else class="text-link" :to="{ name: 'quiz' }">做练习题 →</RouterLink>
          </section>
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
              <button class="btn danger small" @click="deletePost(post)">删除</button>
            </div>
          </article>
        </section>
      </div>
    </div>
  </section>
</template>

<style scoped>
.account .page-heading { margin-bottom: clamp(18px, 4vw, 35px); }
.account-entry, .account-layout { display: grid; gap: clamp(20px, 4vw, 50px); align-items: start; }
.account-entry { grid-template-columns: minmax(0, 1.12fr) minmax(0, .88fr); align-items: stretch; }
.entry-copy { background: #26352e; color: #fff4e2; padding: clamp(22px, 4vw, 38px); }
.entry-copy p { color: #e5d9c5; }
.entry-copy :deep(svg) { width: min(100%, 400px); max-height: 180px; color: #dcc298; }
.account-form { align-content: center; gap: 16px; }
.account-form h2 { margin-bottom: 0; }
.account-form p { color: var(--muted); }
.account-layout { grid-template-columns: minmax(178px, .27fr) minmax(0, 1fr); }
.account-sidebar { background: #f0eadf; border-top: 3px solid var(--red); }
.account-profile { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 11px; padding: 16px; border-bottom: 1px solid var(--line); }
.account-profile strong { overflow-wrap: anywhere; }
.account-avatar { flex: 0 0 36px; height: 36px; display: grid; place-items: center; background: #e9d9c9; color: var(--red-dark); font-weight: 700; }
.signout { margin-left: auto; font-size: .83rem; white-space: nowrap; }
.account-tabs { display: grid; gap: 2px; margin: 0; padding: 10px; }
.account-tabs button { min-height: 43px; padding: 7px 12px; color: var(--ink); text-align: left; background: transparent; border: 0; border-left: 3px solid transparent; }
.account-tabs button:hover { color: var(--red); }
.account-tabs button[aria-pressed=true] { border-color: var(--red); background: var(--surface); color: var(--red-dark); font-weight: 700; }
.account-content { min-width: 0; }
.account-overview { display: grid; gap: 25px; }
.continue-study { display: grid; grid-template-columns: minmax(0, 1fr) minmax(130px, .65fr); gap: 22px; align-items: center; padding: clamp(17px, 4vw, 37px); background: #26352e; color: #fff4e2; }
.continue-study h2 { margin-bottom: 12px; font-family: inherit; font-size: .86rem; color: #e9d6b6; }
.continue-study h3 { font-size: clamp(1.55rem, 3.4vw, 2.4rem); }
.continue-study p { color: #f0e3d3; margin-bottom: 12px; }
.continue-study :deep(svg) { width: 100%; color: #dcc298; }
.continue-study .btn { background: #f4dec0; border-color: #f4dec0; color: #34291d; }
.continue-study .btn:hover { background: #fff1d8; }
.continue-study .btn:focus-visible { outline-color: #f4dec0; }
.study-progress { display: grid; gap: 5px; max-width: 260px; margin-bottom: 15px; }
.study-progress progress { height: .65rem; accent-color: #e6bb87; }
.study-progress span { font-size: .84rem; color: #f0e3d3; }
.activity-summary h2, .recent-attempt h2 { font-size: 1.3rem; }
.account-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); border-block: 1px solid var(--line); }
.account-stats button { display: grid; gap: 2px; padding: 10px; border: 0; background: transparent; color: var(--ink); text-align: left; }
.account-stats button + button { border-left: 1px solid var(--line); }
.account-stats button:hover { background: #f0eadf; }
.account-stats strong { color: var(--red-dark); font: bold 1.8rem var(--serif); }
.account-stats span { font-size: .83rem; }
.recent-attempt { display: flex; justify-content: space-between; align-items: center; gap: 10px 20px; flex-wrap: wrap; padding-block: 0 14px; border-bottom: 1px solid var(--line); }
.recent-attempt p { margin: 0; color: var(--muted); }
.record-heading { margin-bottom: 12px; }
.record-list > p:last-child { margin: 0; }
@media (max-width: 660px) {
  .account-entry, .account-layout { grid-template-columns: 1fr; }
  .entry-copy :deep(svg) { display: none; }
  .account-tabs { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .account-tabs button { text-align: center; padding-inline: 3px; border-left: 0; border-bottom: 2px solid transparent; font-size: .88rem; }
}
@media (max-width: 450px) {
  .continue-study { grid-template-columns: 1fr; }
  .continue-study :deep(svg) { display: none; }
  .account-stats button { padding-inline: 5px; text-align: center; }
}
@media (max-width: 330px) {
  .account-stats span { font-size: .75rem; }
}
</style>
