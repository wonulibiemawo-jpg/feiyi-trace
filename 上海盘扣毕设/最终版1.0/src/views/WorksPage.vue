<script setup>
import CompareKnots from '../components/CompareKnots.vue'
import { computed, ref } from 'vue'
import HeritageCard from '../components/HeritageCard.vue'
import { categories, catalog } from '../data/pankou'

const search = ref('')
const category = ref('')
const filtered = computed(() => {
  const term = search.value.trim().toLowerCase()
  return catalog.filter(work => (!category.value || work.category === category.value)
    && [work.name, work.category, work.feature, work.use].some(text => text.toLowerCase().includes(term)))
})

function reset() {
  search.value = ''
  category.value = ''
}
</script>

<template>
  <section class="shell page">
    <header class="page-heading">
      <h1>盘扣图鉴</h1>
      <p><RouterLink class="text-link" to="/gallery">数字展馆 ↗</RouterLink>　<RouterLink class="text-link" to="/works#compare">叠图对比 ↓</RouterLink></p>
    </header>
    <div class="toolbar catalog-toolbar">
      <div class="filters" role="group" aria-label="盘扣分类">
        <button v-for="item in ['', ...categories]" :key="item" class="chip" :aria-pressed="category === item" @click="category = item">{{ item || '全部' }}</button>
      </div>
      <label class="search-field catalog-search">
        <span class="sr-only">搜索盘扣</span>
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
          <circle cx="8.5" cy="8.5" r="5" />
          <path d="m12 12 4 4" />
        </svg>
        <input v-model="search" type="search" placeholder="搜索扣形或用途">
      </label>
    </div>
    <p class="result-count" aria-live="polite">共 {{ filtered.length }} 条资料 · {{ filtered.filter(w=>w.film).length }} 条实拍记录</p>
    <div v-if="filtered.length" class="grid catalog-grid">
      <HeritageCard v-for="work in filtered" :key="work.id" :work="work" />
    </div>
    <div v-else class="empty"><h2>没有匹配的盘扣</h2><button class="btn secondary" @click="reset">清除筛选</button></div>
    <CompareKnots id="compare" />
  </section>
</template>

<style scoped>
.catalog-toolbar { padding-block: 6px 16px; border-bottom: 1px solid var(--line); }
.catalog-search { position: relative; }
.catalog-search svg { position: absolute; top: 50%; left: 12px; width: 17px; color: var(--muted); transform: translateY(-50%); pointer-events: none; }
.catalog-search input { padding-inline-start: 36px; }
.result-count { margin-block: 14px; }
.catalog-grid { grid-template-columns:repeat(4,minmax(0,1fr));gap: clamp(12px, 2vw, 24px); }
@media (min-width: 560px) and (max-width: 850px) {
  .catalog-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media(max-width:559px){.catalog-grid{grid-template-columns:1fr}}
@media (max-width: 660px) {
  .catalog-toolbar .filters { width: 100%; }
  .catalog-toolbar .chip { flex: 1 0 auto; padding-inline: 7px; }
}
</style>
