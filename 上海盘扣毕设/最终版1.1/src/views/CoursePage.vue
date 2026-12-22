<script setup>
import stills from 'virtual:film-stills'
import { book } from '../data/account'
import StudyLog from '../components/StudyLog.vue'
import { coaching } from '../data/coaching'
const hint=computed(()=>step.value?.frame===null?null:coaching[course.value?.id]?.[step.value?.frame??selected.value])
const playing=ref(false)
import FilmShelf from '../components/FilmShelf.vue'
import LessonSheet from '../components/LessonSheet.vue'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import KnotArt from '../components/KnotArt.vue'
import { courses } from '../data/pankou'
import { stamp,films } from '../data/films'
import { lessonVideos } from '../data/lessonVideos'
import { demo, markViewed, stepsFor, viewer } from '../data/demoStore'

const route = useRoute()
const course = computed(() => courses.find(item => item.id === route.params.id))
const selected = ref(0)
const viewed = computed(() => stepsFor(viewer.value?.id, course.value?.id))
const step = computed(() => course.value?.steps[selected.value])
const hasFilm = computed(()=>__LOCAL_FILMS__.includes(course.value?.film))
import {mediaUrl,chapterTime} from '../data/media'
const picture=computed(()=>demo.value.media?.find(m=>m.id==='step-'+course.value?.id+'-'+selected.value))
const custom=computed(()=>demo.value.media?.find(m=>m.id==='video-'+course.value?.id))
const chapters=computed(()=>{
  const duration=custom.value?.duration||films.find(f=>f.id===course.value?.film)?.duration
  return course.value?.steps.map(s=>chapterTime(s.time,duration))
})
const video = computed(() => import.meta.env.MODE==='trial' ? null : custom.value ? {...custom.value,chapters:chapters.value} : lessonVideos[course.value?.id] || (hasFilm.value ? {
  file:course.value.film+'.mp4', chapters:chapters.value, original:true, credit:'本站家庭实拍 · '+course.value.name
} : null))
const player = ref(null)
const mediaBase = (location.protocol === 'file:' ? './public/' : import.meta.env.BASE_URL) + 'media/'
const videoFailed = ref(false)

watch(video, () => { videoFailed.value = false })

function jumpToStep() {
  const seconds = video.value?.chapters?.[selected.value]
  if (!player.value || !Number.isFinite(seconds)) return
  player.value.currentTime = seconds
  player.value.play().catch(()=>{})
}

watch([course, () => viewer.value?.id,()=>route.query.step], () => {
  const firstUnread = course.value?.steps.findIndex((_, index) => !viewed.value.includes(index))
  const requested=Number(route.query.step)-1
  const last=book.value.last
  const resume=last && course.value?.id===last.id && !viewed.value.includes(last.index)
  selected.value = course.value?.steps[requested] ? requested : resume ? last.index : Math.max(0,firstUnread??0)
}, { immediate: true })
</script>

<template>
  <section class="shell page">
    <RouterLink v-if="route.params.id" class="back" :to="{ name: 'courses' }">← 制作学习</RouterLink>
    <header class="page-heading">
      <h1>{{ course?.name || '制作学习' }}</h1>
      <p>{{ course?.intro || '选一款看完整盘法，或点“分步跟练”，从想学的动作开始。' }}</p>
    </header>
    <FilmShelf v-if="!route.params.id"/>

    <template v-if="course">
      <div class="detail-grid step-layout">
        <aside class="lesson-contents panel">
          <div class="lesson-contents-heading">
            <h2>学习步骤</h2><span class="muted">已查看 {{ viewed.length }} / {{ course.steps.length }}</span>
          </div>
          <progress :value="viewed.length" :max="course.steps.length" aria-label="已查看步骤"></progress>
          <ol class="step-list">
            <li v-for="(item, index) in course.steps" :key="item.title">
              <button class="step-button" :aria-current="selected === index ? 'step' : undefined" @click="selected = index">
                <span class="step-number" aria-hidden="true">{{ index + 1 }}</span>
                <span>{{ item.title }}</span>
                <span v-if="viewed.includes(index)" class="step-done" aria-label="已查看">✓</span>
              </button>
            </li>
          </ol>
          <h3>材料与工具</h3><p class="muted">{{ course.supplies }}</p>
        </aside>
        <article id="current-step" class="lesson panel">
          <RouterLink v-if="course.film" class="text-link" :to="'/detail/'+course.film">看成品和配色 ↗</RouterLink>
          <figure v-if="video" class="lesson-video">
            <video v-if="!videoFailed" ref="player" :key="video.file" :src="mediaUrl(video)"
              :poster="video.original ? stills[course.film+'.jpg'] : undefined" @playing="playing=true" @pause="playing=false" @waiting="playing=false" controls playsinline preload="none" @error="videoFailed = true">
              <track v-if="video.captions" kind="captions" label="中文" srclang="zh" :src="mediaBase + video.captions">
            </video>
            <figcaption v-if="videoFailed">视频暂时无法播放，可以继续查看下面的图文步骤。</figcaption>
            <figcaption v-else-if="video.credit">{{ video.credit }}</figcaption>
            <button v-if="!videoFailed && Number.isFinite(video.chapters?.[selected])"
              class="btn secondary small" @click="jumpToStep">从 {{ stamp(video.chapters[selected]) }} 播放</button>
          </figure>
          <Transition name="content-change">
            <div :key="selected">
              <p class="eyebrow">步骤 {{ selected + 1 }} / {{ course.steps.length }}</p>
              <h2>{{ step.title }}</h2><p>{{ step.body }}</p>
              <figure v-if="course.film">
                <img v-if="picture" :src="mediaUrl(picture)" :alt="step.title+' · '+picture.credit">
                <img v-else-if="hasFilm && step.frame!==null" :src="stills[course.film+'-'+(step.frame??selected)+'.jpg']" :alt="step.title+'实拍画面'">
                <KnotArt v-else :design="course.art" :label="course.name+'示意图'"/>
                <figcaption v-if="picture || hasFilm">视频 {{ stamp(chapters[selected]) }} · {{ step.title }} · {{picture?.credit || (step.frame===null?'本站绘制示意':'本站实拍截帧')}}</figcaption>
                <p>{{ step.tip }}</p>
              </figure>
              <LessonSheet v-else-if="step.frame!==null" :course="course.id" :index="step.frame??selected" />
              <p v-if="!course.film" class="callout"><strong>操作要点</strong>　{{ step.tip }}</p>
            </div>
          </Transition>
          <details v-if="hint" :key="course.id+selected" class="callout">
            <summary style="cursor:pointer"><strong>难点纠错</strong> · {{ hint[0] }}？</summary>
            <p>{{ hint[1] }}</p>
          </details>
          <div class="actions lesson-actions">
            <button v-if="selected > 0" class="btn secondary" @click="selected--"><span aria-hidden="true">←</span> 上一步</button>
            <button v-if="viewer" class="btn secondary" :disabled="viewed.includes(selected)" @click="markViewed(course.id, selected)">{{ viewed.includes(selected) ? '已查看' : '标记已查看' }}</button>
            <RouterLink v-else class="btn secondary" :to="{ name: 'account', query: { next: route.fullPath } }">登录后保存进度</RouterLink>
            <button v-if="selected < course.steps.length - 1" class="btn" @click="selected++">下一步 <span aria-hidden="true">→</span></button>
            <RouterLink v-else class="btn" :to="{ name: 'quiz', query: { course: course.id } }">做相关题目</RouterLink>
          </div>
          <StudyLog v-if="viewer" :key="viewer.id" :course="course" :index="selected" :playing="playing"/>
        </article>
      </div>
    </template>
    <div v-else-if="route.params.id" class="empty">找不到这组制作步骤。</div>
    <div v-else class="course-index">
      <template v-for="item in courses" :key="item.id">
      <h2 v-if="item===courses[0]">分步跟练</h2>
      <h2 v-if="item.id==='cord'">基础图解</h2>
      <RouterLink class="course-row" :to="{ name: 'courses', params: { id: item.id } }">
        <div class="course-art">
          <KnotArt :design="item.art" aria-hidden="true" />
        </div>
        <div><h2>{{ item.name }}</h2><p>{{ item.intro }}</p></div>
        <span class="course-meta muted">{{ viewer ? '已查看 ' + stepsFor(viewer.id, item.id).length + ' / ' : '共 ' }}{{ item.steps.length }} 步 <span aria-hidden="true">→</span></span>
      </RouterLink>
      </template>
    </div>
  </section>
</template>

<style scoped>
.lesson figure img,.lesson-video video{width:100%}.lesson figcaption{font-size:.85rem;color:var(--muted);margin:6px 0 14px}
.step-layout { grid-template-columns: minmax(240px, .37fr) minmax(0, 1fr); gap: clamp(16px, 3.5vw, 42px); }
.lesson-contents { background: #eeeade; }
.lesson-contents-heading { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 6px 12px; }
.lesson-contents h2, .lesson-contents h3 { margin: 0; font-size: 1.2rem; }
.lesson-contents h3 { margin-block: 17px 4px; }
.lesson-contents p { margin-bottom: 0; }
.step-list { list-style: none; padding: 0; display: grid; gap: 7px; margin: 9px 0 0; }
.step-button {
  width: 100%;
  min-height: 44px;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 7px 9px;
  border: 1px solid transparent;
  border-radius: var(--control-radius);
  background: var(--surface);
  color: var(--ink);
  text-align: left;
}
.step-button:hover { border-color: #96a697; }
.step-button[aria-current=step] { background: var(--jade-soft); color: var(--jade-dark); border-color: #96a697; font-weight: 700; }
.step-number { display: grid; place-items: center; width: 24px; height: 24px; flex: none; border-radius: 50%; background: #eeeae0; font-size: .82rem; }
.step-button[aria-current=step] .step-number { background: var(--jade); color: #fff9ec; }
.step-done { margin-left: auto; color: var(--jade); }
.lesson-diagram { background: #eee7db; color: #785044; border-radius: 7px; }
.lesson-diagram :deep(svg) { max-height: 240px; }
.lesson-actions { border-top: 1px solid var(--line); padding-top: 16px; }
.lesson-actions > :last-child { margin-inline-start: auto; }
.course-index { display: grid; gap: 12px; }
.course-row { display: grid; grid-template-columns: clamp(85px, 17vw, 165px) minmax(0, 1fr) auto; align-items: center; gap: 12px 24px; padding: 12px 16px; border: 1px solid var(--line); border-radius: 9px; background: var(--surface); }
.course-art { color: var(--jade); background: var(--jade-soft); border-radius: 6px; }
.course-art :deep(svg) { width: 100%; }
.course-art :deep(.knot-guides), .course-art :deep(.knot-shadow) { display: none; }
.course-row h2 { font-size: 1.35rem; }
.course-row p { margin: 0; color: var(--muted); }
.course-row:hover { border-color: #899c8d; }
.course-row:hover h2 { color: var(--red-dark); }
.course-meta span { margin-inline-start: 5px; color: var(--jade); }
@media (max-width: 730px) {
  .step-layout { grid-template-columns: 1fr; }
}
@media (max-width: 520px) {
  .course-row { grid-template-columns: 76px minmax(0, 1fr); gap: 6px 12px; padding: 10px; }
  .course-art { grid-row: span 2; align-self: center; }
  .course-row h2 { font-size: 1.12rem; }
  .course-row p { font-size: .86rem; }
}
</style>
