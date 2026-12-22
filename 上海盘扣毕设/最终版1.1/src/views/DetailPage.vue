<script setup>
import {materialKind,materialSource} from '../data/provenance'
import {mediaUrl} from '../data/media'
import stills from 'virtual:film-stills'
import FilmShelf from '../components/FilmShelf.vue'
import CompareKnots from '../components/CompareKnots.vue'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import KnotArt from '../components/KnotArt.vue'
import { courses, sources, works } from '../data/pankou'
import { demo, favoritesFor, toggleFavorite, viewer } from '../data/demoStore'

const route = useRoute()
const work = computed(() => works.find(item => item.id === route.params.id))
const course = computed(() => courses.find(item => item.id === work.value?.course))
const photo=computed(()=>demo.value.media?.find(m=>m.id==='photo-'+work.value?.id) ||
  (__LOCAL_FILMS__.includes(work.value?.id) ? {file:work.value.id+'-3.jpg',credit:'制作视频 · 成品画面'} : null))
const base=(location.protocol === 'file:' ? './public/' : import.meta.env.BASE_URL) + 'media/'
const saved = computed(() => viewer.value && favoritesFor(viewer.value.id).includes(work.value?.id))
</script>

<template>
  <section class="shell page">
    <RouterLink class="back" :to="{ name: 'works' }">← 盘扣图鉴</RouterLink>
    <template v-if="work">
      <div class="detail-grid specimen">
        <figure class="art-panel detail-art" :class="'palette-' + work.art % 3">
          <template v-if="photo">
            <a :href="mediaUrl(photo)" target="_blank" rel="noopener"><img style="width:100%" :src="stills[photo.file] || mediaUrl(photo)" :alt="work.name+'实物照片'"></a>
            <figcaption>{{ photo.credit }} · 点击查看原图 ↗</figcaption>
          </template>
          <KnotArt v-if="!photo" :design="work.art" :label="work.name + '示意图'" />
          <figcaption v-if="!photo">本站绘制 · 造型示意</figcaption>
        </figure>
        <div class="specimen-copy">
          <p class="eyebrow">{{ work.category }} · {{ materialKind(work) }}</p>
          <h1>{{ work.name }}</h1>
          <dl class="definition">
            <div><dt>特点</dt><dd>{{ work.feature }}</dd></div>
            <div><dt>用途</dt><dd>{{ work.use }}</dd></div>
            <div><dt>来源</dt><dd>{{materialSource(work)}}</dd></div>
            <div><dt>延伸阅读</dt><dd><a :href="sources.culture" target="_blank" rel="noopener">上海文旅 · 盘扣技艺介绍 ↗</a></dd></div>
          </dl>
          <div class="actions">
            <RouterLink class="btn" :to="{name:'studio',query:{knot:work.id}}">试在衣襟上</RouterLink>
            <button v-if="viewer" class="btn secondary" :aria-pressed="Boolean(saved)" @click="toggleFavorite(work.id)">{{ saved ? '取消收藏' : '收藏资料' }}</button>
            <RouterLink v-else class="btn secondary" :to="{ name: 'account', query: { next: route.fullPath } }">登录后收藏</RouterLink>
          </div>
        </div>
      </div>
      <FilmShelf :only="work.id"/>

      <section v-if="course" class="related specimen-study">
        <div><p class="eyebrow">动手练习</p><h2>{{ course.name }}</h2><p>{{ course.intro }}</p></div>
        <div class="actions">
          <RouterLink class="btn" :to="{ name: 'courses', params: { id: course.id } }">查看步骤</RouterLink>
          <RouterLink class="btn secondary" :to="{ name: 'quiz', query: { course: course.id } }">相关知识题</RouterLink>
        </div>
      </section>
      <CompareKnots :first="work.id" />
    </template>
    <div v-else class="empty"><h1>没有找到这份盘扣资料</h1><p>你可以从图鉴重新选择想看的样式。</p></div>
  </section>
</template>

<style scoped>
.specimen { grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: clamp(22px, 5vw, 64px); align-items: center; }
.specimen .detail-art :deep(.knot-shadow) { display: none; }
.specimen-copy h1 { font-size: clamp(2rem, 5vw, 3.4rem); }
.specimen-study { margin-top: 34px; border-top: 1px solid var(--line); padding-top: 22px; }
@media (max-width: 660px) {
  .specimen { grid-template-columns: 1fr; }
  .specimen-copy { grid-row: 1; }
}
</style>
