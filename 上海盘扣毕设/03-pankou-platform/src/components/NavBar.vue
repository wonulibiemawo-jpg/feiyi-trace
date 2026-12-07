<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const sections = { detail: 'works', result: 'quiz', post: 'community', 'new-post': 'community', 'edit-post': 'community' }
const current = computed(() => sections[route.name] || route.name)

const links = [
  ['home', '首页'], ['works', '盘扣图鉴'], ['courses', '制作学习'], ['quiz', '知识答题'],
  ['community', '作品交流'], ['events', '体验活动'],
]
</script>

<template>
  <header class="site-header">
    <div class="shell header-inner">
      <RouterLink :to="{ name: 'home' }" class="brand" aria-label="上海盘扣文化 首页">
        <span class="brand-mark" aria-hidden="true">扣</span>
        <span>上海盘扣文化</span>
      </RouterLink>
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
