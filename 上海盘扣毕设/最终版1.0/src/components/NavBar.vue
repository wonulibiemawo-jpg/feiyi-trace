<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import KnotArt from './KnotArt.vue'
import { featured } from '../data/pankou'

const route = useRoute()
const sections = { detail: 'works', result: 'quiz', post: 'community', 'new-post': 'community', 'edit-post': 'community' }
const current = computed(() => sections[route.name] || route.name)
const onHome = computed(() => route.name === 'home')
const guide = ref(null)
const open = ref(false)
const choices = featured
const pick = ref(choices[0])
const guess = ref('')
const solved = computed(() => guess.value === pick.value.id)

function nextKnot() {
  guide.value.querySelector('.knot-options button').focus()
  const remaining = choices.filter(work => work.id !== pick.value.id)
  pick.value = remaining[Math.floor(Math.random() * remaining.length)]
  guess.value = ''
}

function toggleGuide() {
  open.value = !open.value
}

function closeOutside(event) {
  if (!guide.value?.contains(event.target)) open.value = false
}

function escapeGuide(event) {
  if (event.key !== 'Escape' || !open.value) return
  open.value = false
  guide.value.querySelector('[aria-controls]').focus()
}

watch(() => route.fullPath, () => { open.value = false })
onMounted(() => document.addEventListener('pointerdown', closeOutside))
onUnmounted(() => document.removeEventListener('pointerdown', closeOutside))

const links = [
  ['home', '首页'], ['history','历史长卷'], ['works', '盘扣图鉴'], ['studio', '设计工坊'], ['courses', '制作学习'], ['quiz', '知识答题'],
  ['community', '作品交流'], ['events', '体验活动'],
]
</script>

<template>
  <header class="site-header">
    <div class="shell header-inner">
      <div ref="guide" class="brand-guide" @keydown="escapeGuide" @focusout="!guide.contains($event.relatedTarget) && (open = false)">
        <component :is="onHome ? 'button' : RouterLink" class="brand"
          v-bind="onHome ? { type: 'button', 'aria-label': '上海盘扣文化 · 猜扣形', 'aria-expanded': open, 'aria-controls': 'brand-guide-panel' } : { to: { name: 'home' }, 'aria-label': '上海盘扣文化 首页' }"
          @click="onHome && toggleGuide()">
          <svg class="butterfly" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none">
  <path d="M24 24C-4 11 18 -6 24 24C30 -6 52 11 24 24C52 37 30 54 24 24C18 54 -4 37 24 24Z" stroke="#86445e" stroke-width="3.4" stroke-linejoin="round"/>
  <circle cx="24" cy="24" r="5.3" fill="#b3875b" stroke="#fffcf7" stroke-width="1.6"/>
</svg>
          <span>上海盘扣文化</span>
          <i v-if="onHome" class="chevron" :class="{ up: open }" aria-hidden="true"></i>
        </component>
        <button v-if="!onHome" class="guide-toggle" type="button" aria-label="猜扣形" title="猜扣形"
          :aria-expanded="open" aria-controls="brand-guide-panel" @click="toggleGuide">
          <i class="chevron" :class="{ up: open }" aria-hidden="true"></i>
        </button>
        <Transition name="guide">
          <section v-show="open" id="brand-guide-panel" class="guide-panel" aria-label="猜扣形">
            <h2>猜猜这枚扣</h2>
            <div class="knot-stage">
              <KnotArt class="mystery-art" :design="pick.art" :label="pick.feature" />
              <strong v-if="guess && !solved" class="wrong-answer" role="status">给我好好学习阿！！！</strong>
            </div>
            <div class="knot-options" role="group" aria-label="选择扣形">
              <button v-for="work in choices" :key="work.id" type="button" :aria-disabled="Boolean(guess)"
                :aria-pressed="guess === work.id" @click="!guess && (guess = work.id)">{{ work.name }}</button>
            </div>
            <p role="status">{{ solved ? '猜对了！' + pick.feature : guess ? '这枚是' + pick.name + '。' : '看轮廓，只有一次机会。' }}</p>
            <button v-if="solved" type="button" class="btn small" @click="nextKnot">换一枚 →</button>
          </section>
        </Transition>
      </div>
      <nav class="site-nav" aria-label="主导航">
        <RouterLink v-for="[name, label] in links" :key="name" :to="{ name }" :class="{ 'is-current': current === name }">{{ label }}</RouterLink>
      </nav>
      <RouterLink :to="{ name: 'account' }" class="account-link">
        <svg class="account-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
          <circle cx="10" cy="6" r="3" />
          <path d="M4 17v-1a6 6 0 0 1 12 0v1" />
        </svg>
        个人中心
      </RouterLink>
    </div>
  </header>
</template>

<style scoped>
.guide-panel .knot-options{display:grid;grid-template-columns:repeat(2,1fr)}
.brand-guide { position: relative; display: flex; align-items: center; }
.brand, .guide-toggle { min-height: 40px; padding: 3px; border: 0; border-radius: 5px; background: transparent; color: var(--ink); }
.brand:hover, .guide-toggle:hover { background: var(--jade-soft); }
.guide-toggle { width: 30px; }
.chevron { display: inline-block; width: 7px; height: 7px; margin: 0 4px 4px; border: solid currentColor; border-width: 0 1.5px 1.5px 0; transform: rotate(45deg); }
.chevron.up { transform: translateY(3px) rotate(225deg); }
.guide-panel { position: absolute; z-index: 5; top: calc(100% + 6px); left: 0; width: min(256px, calc(100vw - 32px)); padding: 8px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); box-shadow: 0 8px 24px #25342b22; }
.guide-panel { padding: 14px; }
.guide-panel h2 { margin-bottom: 9px; font-size: 1.2rem; }
.mystery-art { width: 100%; height: 108px; background: var(--jade); color: #f1d2a0; border-radius: 6px; }
.knot-stage { position: relative; }
.wrong-answer { position: absolute; inset: 0; display: grid; place-items: center; border-radius: 6px; background: #182c24ec; color: #fff2cd; font: bold 1.25rem var(--serif); }
@media (prefers-reduced-motion: no-preference) {
  .wrong-answer { animation: answer-pop .18s ease-out; }
  @keyframes answer-pop { from { opacity: 0; transform: scale(.96); } }
}
.knot-options button[aria-disabled=true] { cursor: default; }
.knot-options { display: flex; gap: 5px; margin: 10px 0 6px; }
.knot-options button { flex: 1; min-height: 40px; padding: 3px; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); color: var(--ink); }
.knot-options button:hover:not([aria-disabled=true]), .knot-options button[aria-pressed=true] { background: var(--jade); color: #fff9ec; }
.guide-panel p { margin: 0; color: var(--muted); font-size: .85rem; }
.guide-panel .btn { margin-top: 8px; }
.guide-enter-active, .guide-leave-active { transition: opacity .14s, transform .14s ease-out; }
.guide-enter-from, .guide-leave-to { opacity: 0; transform: translateY(-4px); }
@media (prefers-reduced-motion: reduce) { .guide-enter-active, .guide-leave-active { transition: none; } }
</style>
