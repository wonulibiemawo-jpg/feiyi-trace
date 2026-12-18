<script setup>
import StudyReport from '../components/StudyReport.vue'
import CalendarBook from '../components/CalendarBook.vue'
import AccountSettings from '../components/AccountSettings.vue'
import StampBook from '../components/StampBook.vue'
import {book,inbox,updateBook} from '../data/account'
import {designWork} from '../data/studio'
import ClothPreview from '../components/ClothPreview.vue'
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import KnotArt from '../components/KnotArt.vue'
import { outstanding } from '../data/review'
import { questions, courses, postStatuses, works } from '../data/pankou'
import { demo, eventTime, favoritesFor, notify, signIn, signOut, stepsFor, saveChange, serverMode, viewer } from '../data/demoStore'

const route = useRoute()
const router = useRouter()
const nickname = ref('')
const password = ref('')
const entering = ref(false)
const active = ref('概览')
const tabs = ['概览','作品集','笔记','通知','个人资料','学习记录', '收藏', '答题记录', '报名记录', '我的帖子']
const designs=computed(()=>(demo.value.designs || []).filter(d=>d.owner===viewer.value?.id))
const unread=computed(()=>inbox.value.filter(i=>i.unread).length)
const notes=computed(()=>Object.values(book.value.notes||{}).map(n=>({...n,course:courses.find(c=>c.id===n.id)})).filter(n=>n.course?.steps[n.index]).reverse().sort((a,b)=>b.date.localeCompare(a.date)))
const editing=ref(''),title=ref('')
async function rename(item){
  const name=title.value.trim()
  if(!name)return notify('请填写作品名')
  if(await saveChange('designTitle',{id:item.id,title:name},s=>{s.designs.find(d=>d.id===item.id&&d.owner===viewer.value.id).title=name})){
    editing.value=''
    notify('作品名已保存')
  }
}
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
const emptyRecords = {
  作品集: [designs,5,'还没有保存的设计','挑一枚盘扣，试试它和不同布色的搭配。','设计第一件作品','/studio'],
  笔记: [notes,6,'还没有步骤笔记','跟练时展开「这一步的笔记」，记下容易绕错的地方。','选一款跟练','/learn'],
  通知: [inbox,8,'暂时没有通知','帖子审核结果、留言和活动报名消息会显示在这里。','逛逛作品交流','/community'],
  学习记录: [ownCourses,2,'还没有学习记录','跟着实拍学做盘扣，点「标记已查看」就能保存进度。','开始制作学习','/learn'],
  收藏: [ownWorks,9,'还没有收藏的盘扣','在图鉴里遇到喜欢的扣形，点「收藏资料」就能在这里找到它。','逛逛盘扣图鉴','/works'],
  答题记录: [ownAttempts,10,'还没有答题记录','提交答卷后，可以在这里回看成绩和错题解析。','开始答题','/quiz'],
  报名记录: [ownRegistrations,4,'还没有报名的活动','选一场感兴趣的体验活动，报名后可在这里查看时间和地点。','查看体验活动','/events'],
  我的帖子: [ownPosts,13,'还没有发布的帖子','分享刚做好的盘扣，或把制作中遇到的问题发出来。','发布第一篇帖子','/community/new'],
}
const placeholder = computed(()=>{
  const item=emptyRecords[active.value]
  if(!item || item[0].value.length) return null
  const [,art,title,description,label,to]=item
  return {art,title,description,label,to}
})
const nextCourse = computed(() => courseProgress.value.find(c=>c.id===book.value.last?.id && c.viewed<c.steps.length)
  || courseProgress.value.find(course => course.viewed > 0 && course.viewed < course.steps.length)
  || courseProgress.value.find(course => course.viewed < course.steps.length))
const resumeIndex=computed(()=>{
  const c=nextCourse.value
  if(!c)return 0
  const seen=stepsFor(viewer.value.id,c.id)
  const last=book.value.last
  return last?.id===c.id && !seen.includes(last.index) ? last.index : c.steps.findIndex((_,i)=>!seen.includes(i))
})
const pending=computed(()=>outstanding(questions,ownAttempts.value))
const summary=computed(()=>{
  const days=Object.values(book.value.days||{})
  const total=ownAttempts.value.reduce((n,a)=>n+a.total,0)
  const errors=ownAttempts.value.reduce((n,a)=>n+a.wrong.length,0)
  return {days:days.length,minutes:Math.floor(days.reduce((n,d)=>n+d.seconds,0)/60),
    completed:courseProgress.value.filter(c=>c.viewed===c.steps.length).length,
    accuracy:total?Math.round(100*(total-errors)/total)+'%':'暂无'}
})
async function removeDesign(item){
  if(!confirm('确定删除「'+(item.title||'这件设计')+'」？删除后无法恢复。'))return
  if(await saveChange('deleteDesign',{id:item.id},s=>{
    s.designs=s.designs.filter(d=>d.id!==item.id||d.owner!==viewer.value.id)
  })) notify('作品已删除')
}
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
          <div class="account-avatar" aria-hidden="true"><KnotArt :design="book.avatar??5"/></div>
          <strong>{{ book.nickname||viewer.name }}</strong>
          <small v-if="book.bio" class="bio">{{ book.bio }}</small>
          <button class="text-link signout" type="button" @click="signOut">退出登录</button>
        </div>
        <div class="account-tabs" role="group" aria-label="个人记录类型">
          <button v-for="tab in tabs" :key="tab" type="button" :aria-pressed="active === tab" @click="active = tab">{{ tab }}<span v-if="tab==='通知'&&unread"> · {{ unread }}</span></button>
        </div>
      </aside>

      <div class="account-content">
        <h2 v-if="active !== '概览'" class="record-heading">{{ active }}</h2>
        <div v-if="active === '概览'" class="account-overview">
          <section class="continue-study">
            <div class="study-copy">
              <h2>{{ nextCourse && (nextCourse.viewed||nextCourse.id===book.last?.id) ? '继续学习' : nextCourse ? '推荐课程' : '制作学习' }}</h2>
              <template v-if="nextCourse">
                <h3>{{ nextCourse.name }}</h3>
                <p>第 {{ resumeIndex+1 }} 步 · {{ nextCourse.steps[resumeIndex]?.title }}</p>
                <div class="study-progress">
                  <progress :value="nextCourse.viewed" :max="nextCourse.steps.length" aria-label="当前课程浏览进度"></progress>
                  <span>已查看 {{ nextCourse.viewed }} / {{ nextCourse.steps.length }} 步</span>
                </div>
                <RouterLink class="btn" :to="{ name: 'courses', params: { id: nextCourse.id }, query:{step:resumeIndex+1} }">{{ nextCourse.viewed||nextCourse.id===book.last?.id ? '接着学' : '开始学习' }} <span aria-hidden="true">→</span></RouterLink>
              </template>
              <template v-else>
                <p>你已浏览全部课程步骤，可以回看图文或做练习题。</p>
                <RouterLink class="btn" :to="{ name: 'courses' }">回看课程 <span aria-hidden="true">→</span></RouterLink>
              </template>
            </div>
            <KnotArt :design="nextCourse?.art ?? 4" aria-hidden="true" />
          </section>

          <section class="panel">
            <h3>学习概览</h3>
            <p>累计学习 {{summary.days}} 天 · {{summary.minutes}} 分钟 · 已看完 {{summary.completed}} / {{courses.length}} 门课</p>
            <p>练习 {{ownAttempts.length}} 次 · 累计答题正确率 {{summary.accuracy}}</p>
            <RouterLink class="text-link" to="/quiz?review=1">错题本 · {{pending.length}} 题待复习 →</RouterLink>
            <StudyReport :pending="pending" :progress="courseProgress"/>
          </section>
          <StampBook/>
          <CalendarBook/>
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
        <section v-else-if="placeholder" class="blank-record">
          <KnotArt :design="placeholder.art" aria-hidden="true"/>
          <h3>{{placeholder.title}}</h3>
          <p>{{placeholder.description}}</p>
          <RouterLink class="btn" :to="placeholder.to">{{placeholder.label}}　→</RouterLink>
        </section>
        <AccountSettings v-else-if="active==='个人资料'"/>
        <section v-else-if="active==='通知'" class="panel record-list">
          <button v-if="unread" class="text-link" @click="updateBook({kind:'read',keys:inbox.map(i=>i.key)})">全部标为已读</button>
          <RouterLink v-for="item in inbox" :key="item.key" class="record-row" :to="item.to" @click="item.unread&&updateBook({kind:'read',keys:[...(book.read||[]),item.key].slice(-500)})"><strong>{{ item.unread?'● ':'' }}{{ item.title }}</strong><span>{{ item.body }}</span></RouterLink>
        </section>
        <section v-else-if="active==='笔记'">
          <article v-for="note in notes" :key="note.id+note.index" class="entry">
            <small>{{ note.date }}　{{ note.course.name }}</small>
            <h3>{{ note.course.steps[note.index].title }}</h3>
            <p>{{ note.text }}</p>
            <RouterLink class="text-link" :to="{name:'courses',params:{id:note.id},query:{step:note.index+1}}">回到第 {{ note.index+1 }} 步编辑 →</RouterLink>
          </article>
        </section>
        <section v-else-if="active==='作品集'">
          <p>已保存 {{ designs.length }} 件　<RouterLink class="text-link" to="/studio">去工坊配一枚新扣 →</RouterLink></p>
          <div class="grid two">
            <article v-for="item in designs" :key="item.id" class="entry">
              <RouterLink :to="{name:'studio',query:{id:item.id}}">
                <ClothPreview :model="item.model"/>
                <h3>{{ item.title || designWork(item.model)?.name || '历史设计' }}</h3>
              </RouterLink>
              <small>{{ item.model.garment?'对襟短衫':'斜襟旗袍' }} · {{ item.model.pattern?'团花':'素面' }}　{{ item.date?new Date(item.date).toLocaleDateString('zh-CN'):'' }}</small>
              <form v-if="editing===item.id" class="actions" @submit.prevent="rename(item)">
                <input aria-label="作品名" v-model="title" required maxlength="30">
                <button class="btn small">保存名称</button><button type="button" class="text-link" @click="editing=''">取消</button>
              </form>
              <div v-else class="actions">
                <button class="text-link" @click="editing=item.id;title=item.title||''">改名</button>
                <RouterLink class="text-link" :to="{name:'studio',query:{id:item.id}}">继续设计或导出 ↗</RouterLink>
                  <button class="text-link" @click="removeDesign(item)">删除</button>
              </div>
            </article>
          </div>
        </section>
        <section v-else-if="active === '收藏'" class="panel record-list">
          <RouterLink v-for="work in ownWorks" :key="work.id" class="record-row" :to="{ name: 'detail', params: { id: work.id } }"><strong>{{ work.name }}</strong><span>{{ work.category }} ↗</span></RouterLink>
        </section>
        <section v-else-if="active === '学习记录'" class="panel record-list">
          <RouterLink v-for="course in ownCourses" :key="course.id" class="record-row" :to="{ name: 'courses', params: { id: course.id } }"><strong>{{ course.name }}</strong><span>{{ stepsFor(viewer.id, course.id).length }} / {{ course.steps.length }} 步 ↗</span></RouterLink>
        </section>
        <section v-else-if="active === '答题记录'" class="panel record-list">
          <RouterLink v-for="attempt in ownAttempts" :key="attempt.id" class="record-row" :to="{ name: 'result', params: { id: attempt.id } }"><div><strong>{{ attempt.title }}</strong><small>{{ new Date(attempt.date).toLocaleString('zh-CN') }}</small></div><span>答对 {{ attempt.total - attempt.wrong.length }} / {{ attempt.total }} 题 ↗</span></RouterLink>
        </section>
        <section v-else-if="active === '报名记录'" class="panel record-list">
          <RouterLink v-for="item in ownRegistrations" :key="item.eventId" class="record-row" :to="{ name: 'events', params: { id: item.eventId } }"><div><strong>{{ item.event.title }}</strong><small>{{ eventTime(item.event.time) }}</small></div><span>{{ item.status === 'active' ? '已报名' : item.status === 'event-cancelled' ? '活动已取消' : '已取消报名' }} ↗</span></RouterLink>
        </section>
        <section v-else class="panel record-list">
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
.bio,.entry{overflow-wrap:anywhere;white-space:pre-wrap}
.bio{width:100%}
.entry{border-top:1px solid var(--line);padding:16px 0}
.entry h3,.entry .actions{margin-top:10px}
.account-avatar svg{width:100%}
.account-avatar{border-radius:50%}
.record-row{overflow-wrap:anywhere}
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
/* Keep the same horizontal space when switching to a short record list. */
:global(html:has(.account-layout)) { scrollbar-gutter: stable; }
.account-tabs button, .account-stats button {
  transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
}
.account-tabs button:active, .account-stats button:active {
  transform: none;
  filter: none;
}
.account-sidebar { background: #f0eadf; border-top: 3px solid var(--red); }
.account-profile { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 11px; padding: 16px; border-bottom: 1px solid var(--line); }
.account-profile strong { overflow-wrap: anywhere; }
.account-avatar { flex: 0 0 36px; height: 36px; display: grid; place-items: center; background: #e9d9c9; color: var(--red-dark); font-weight: 700; }
.signout { margin-left: auto; font-size: .83rem; white-space: nowrap; }
.account-tabs { display: grid; gap: 2px; margin: 0; padding: 10px; }
.account-tabs button { min-height: 43px; font-weight: 500; padding: 7px 12px; color: var(--ink); text-align: left; background: transparent; border: 0; border-left: 3px solid transparent; }
.account-tabs button:hover { color: var(--red); }
.account-tabs button[aria-pressed=true] { border-color: var(--red); background: var(--surface); color: var(--red-dark); }
/* Count the heading and sidebar toward the viewport height. */
.account:has(.account-layout) { min-height: 100vh; min-height: 100svh; }
.account-content { min-width: 0; }
.blank-record {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
  min-height: clamp(350px, 49svh, 520px);
  padding: 30px 20px;
  background: radial-gradient(ellipse at top, #f4eee7, var(--surface) 76%);
  border-block: 1px solid var(--line);
}
.blank-record svg { width: min(190px, 65%); color: var(--red); margin-bottom: 16px; }
.blank-record :deep(.knot-guides) { opacity: .22; }
.blank-record h3 { font: 600 1.38rem var(--serif); margin: 0; }
.blank-record p { color: var(--muted); margin: 12px 0 24px; max-width: 27em; }
@media(max-width:660px){
  .blank-record { min-height: 0; padding: 22px 14px; }
  .blank-record svg { width: 126px; }
}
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
