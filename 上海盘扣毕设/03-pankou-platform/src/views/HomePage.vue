<script setup>
import KnotArt from '../components/KnotArt.vue'
import { courses, sources, works } from '../data/pankou'

const featured = ['straight', 'pipa', 'flower'].map(id => works.find(work => work.id === id))
const cover = featured[2]
const firstCourse = courses[0]
</script>

<template>
  <div class="shell home">
    <section class="hero" aria-labelledby="home-title">
      <div class="hero-copy">
        <p class="eyebrow">上海市级非物质文化遗产 · 徐汇区</p>
        <h1 id="home-title">上海盘扣</h1>
        <p class="hero-text">布条盘出花形，扣头穿过扣环。小小一枚盘扣，既能固定衣襟，也能装点衣服。从常见的扣形认起，再试着用布条做一枚。</p>
        <div class="actions">
          <RouterLink class="btn" :to="{ name: 'works' }">翻看盘扣图鉴 <span aria-hidden="true">→</span></RouterLink>
          <RouterLink class="text-link" :to="{ name: 'courses' }">查看制作步骤</RouterLink>
        </div>
      </div>
      <figure class="cover">
        <div class="cover-art">
          <KnotArt :design="cover.art" :label="cover.name + '盘绕轮廓示意图'" />
        </div>
        <figcaption><strong>{{ cover.name }}</strong><span>本站绘制 · 造型示意</span></figcaption>
      </figure>
    </section>

    <section class="home-section" aria-labelledby="samples-title">
      <div class="section-heading">
        <h2 id="samples-title">三种常见扣形</h2>
        <RouterLink class="text-link" :to="{ name: 'works' }">查看全部 {{ works.length }} 款 <span aria-hidden="true">→</span></RouterLink>
      </div>
      <div class="sample-index">
        <RouterLink v-for="(work, index) in featured" :key="work.id" class="sample"
          :to="{ name: 'detail', params: { id: work.id } }">
          <div class="sample-art" :class="'palette-' + index">
            <KnotArt :design="work.art" aria-hidden="true" />
          </div>
          <div class="sample-title"><h3>{{ work.name }}</h3><span aria-hidden="true">↗</span></div>
          <p>{{ work.feature }}</p>
        </RouterLink>
      </div>
    </section>

    <section class="home-section learning-band" aria-labelledby="learn-title">
      <div>
        <h2 id="learn-title">第一课 · {{ firstCourse.name }}</h2>
        <p>备一段练习布条、针线、剪刀和尺，先用样布试试扣头和扣环能否顺利开合。</p>
      </div>
      <div class="actions">
        <RouterLink class="btn" :to="{ name: 'courses', params: { id: firstCourse.id } }">开始第一课</RouterLink>
        <RouterLink class="text-link" :to="{ name: 'quiz' }">做练习题</RouterLink>
      </div>
    </section>

    <section id="sources" class="home-section source-section">
      <h2>资料出处</h2>
      <p>2009 年，徐汇区申报的「中式服装盘扣制作技艺」列入第二批上海市非物质文化遗产名录。图鉴与练习中的插图为本站绘制的示意图。</p>
      <div class="source-links">
        <a :href="sources.city" target="_blank" rel="noopener">上海市人民政府 · 第二批上海市非遗名录 ↗</a>
        <a :href="sources.culture" target="_blank" rel="noopener">上海市文旅推广网 · 中式服装盘扣制作技艺 ↗</a>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home { padding-top: clamp(22px, 4vw, 50px); }
.hero { grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr); padding-bottom: clamp(22px, 4vw, 44px); }
.hero-copy .eyebrow { letter-spacing: .06em; }
.hero h1 { font-size: clamp(3rem, 7vw, 6rem); margin: .14em 0 .2em; }
.hero-text { max-width: 23em; line-height: 1.9; margin-bottom: 26px; }
.hero-copy .actions { gap: 10px 20px; }
.cover { background: #222f2a; color: #f6e4c2; padding: clamp(13px, 2.4vw, 27px); }
.cover-art {
  border: 1px solid #ceb99160;
  background: repeating-linear-gradient(0deg, #ffffff07 0 1px, transparent 1px 4px),
    repeating-linear-gradient(90deg, #00000019 0 1px, transparent 1px 4px),
    radial-gradient(ellipse at center, #3b5146, #222f2a 80%);
}
.cover-art :deep(svg) { width: 100%; height: auto; aspect-ratio: 1.64; color: #e2c597; }
.cover-art :deep(.knot-thread) { opacity: 1; }
.cover figcaption { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; padding-top: 11px; font-size: .83rem; }
.cover figcaption span { color: #ddcdb0; }
.home-section { margin-block: clamp(26px, 5vw, 55px); }
.sample-index { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(16px, 3vw, 32px); }
.sample { border-bottom: 1px solid var(--line); padding-bottom: 14px; }
.sample-art :deep(svg) { width: 100%; aspect-ratio: 2.12; }
.sample-art :deep(.knot-guides) { opacity: .22; }
.sample-art :deep(.knot-shadow) { display: none; }
.sample-title { display: flex; gap: 12px; align-items: baseline; justify-content: space-between; margin-top: 12px; }
.sample-title h3 { margin-bottom: 4px; }
.sample-title span, .sample:hover h3 { color: var(--red); }
.sample:hover { border-color: var(--red); }
.sample p { margin: 0; color: var(--muted); font-size: .9rem; }
.learning-band { padding: clamp(18px, 4vw, 34px); background: #e9e9dd; border: 0; }
.learning-band p { color: var(--muted); }
.learning-band .actions { flex: 0 0 auto; }
.source-section h2 { font-size: 1.35rem; }
.source-links { font-size: .9rem; }
@media (max-width: 660px) {
  .hero { grid-template-columns: 1fr; }
  .hero h1 { font-size: clamp(2.65rem, 10vw, 4rem); }
  .hero-text { margin-bottom: 16px; }
  .sample-index { grid-template-columns: 1fr; gap: 0; border-top: 1px solid var(--line); }
  .sample { display: grid; grid-template-columns: minmax(76px, 26%) 1fr; gap: 2px 14px; align-content: center; padding: 10px 0; }
  .sample-art { grid-row: span 2; align-self: center; }
  .sample-art :deep(svg) { aspect-ratio: 1.55; }
  .sample-title { margin-top: 0; }
  .sample-title h3 { font-size: 1.13rem; margin: 0; }
}
</style>
