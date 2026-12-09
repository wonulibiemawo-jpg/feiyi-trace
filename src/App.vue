<script setup>
import NavBar from './components/NavBar.vue'
import { onMounted } from 'vue'
import { connectionError, notice, ready, refresh } from './data/demoStore'

onMounted(refresh)
</script>

<template>
  <NavBar />
  <main id="main-content" class="site-main">
    <section v-if="!ready || connectionError" class="shell page">
      <div class="panel" role="status">
        <p>{{ connectionError || '正在连接网站服务…' }}</p>
        <button v-if="connectionError" class="btn" @click="refresh">重新连接</button>
      </div>
    </section>
    <RouterView v-else v-slot="{ Component, route }">
      <Transition name="page-change" @before-leave="el => { el.inert = true }" @before-enter="el => { el.inert = false }">
        <component :is="Component" :key="route.path" />
      </Transition>
    </RouterView>
  </main>
  <footer class="site-footer">
    <div class="shell footer-inner">
      <div><strong>上海盘扣文化</strong><p>上海中侨职业技术大学 · 数字媒体技术毕业设计</p></div>
      <div class="footer-links">
        <RouterLink :to="{ name: 'home', hash: '#sources' }">资料出处</RouterLink>
        <RouterLink :to="{ name: 'admin' }">管理演示</RouterLink>
      </div>
    </div>
  </footer>
  <Transition name="toast">
    <div v-if="notice" class="toast" role="status">{{ notice }}</div>
  </Transition>
</template>
