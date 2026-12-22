<script setup>
import NavBar from './components/NavBar.vue'
import { onMounted, onErrorCaptured, ref } from 'vue'
import { connectionError, notice, ready, refresh } from './data/demoStore'

const trial=import.meta.env.MODE==='trial'
const renderFailed=ref(false)
onErrorCaptured(error=>{
  console.error(error)
  renderFailed.value=true
  return false
})
function reload(){window.location.reload()}
onMounted(refresh)
</script>

<template>
  <NavBar />
  <p v-if="trial" style="text-align:center;padding:6px 12px;background:#eeeade;font-size:14px">同学试用版 · 请用昵称和临时密码，勿填写真实个人信息。教学仅展示图文。</p>
  <main id="main-content" class="site-main">
    <section v-if="renderFailed" class="shell page" role="alert">
      <h1>页面未能完整显示</h1>
      <p>请刷新重试。如果使用本地网址，请确认「启动盘扣网站.cmd」窗口仍在运行。</p>
      <button class="btn" @click="reload">重新加载</button>
    </section>
    <section v-else-if="!ready || connectionError" class="shell page">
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
        <RouterLink v-if="!trial" :to="{ name: 'admin' }">站点管理</RouterLink>
      </div>
    </div>
  </footer>
  <Transition name="toast">
    <div v-if="notice" class="toast" role="status">{{ notice }}</div>
  </Transition>
</template>
