<script setup>
import {materialKind} from '../data/provenance'
import {mediaUrl} from '../data/media'
import stills from 'virtual:film-stills'
import {computed} from 'vue'
import {demo} from '../data/demoStore'
import KnotArt from './KnotArt.vue'

const media=(location.protocol==='file:'?'./public/':import.meta.env.BASE_URL)+'media/'
const hasPhoto=id=>__LOCAL_FILMS__.includes(id)
const props=defineProps({ work: { type: Object, required: true } })
const linked=computed(()=>demo.value.media?.find(m=>m.id==='photo-'+props.work.id))
</script>

<template>
  <RouterLink class="work-card" :to="{ name: 'detail', params: { id: work.id } }">
    <div class="art-panel" :class="'palette-' + work.art % 3">
      <img decoding="async" loading="lazy" v-if="linked" :src="stills[linked.file] || mediaUrl(linked)" :alt="work.name+' · '+linked.credit"/>
      <img decoding="async" loading="lazy" v-else-if="hasPhoto(work.id)" :src="stills[work.id+'.jpg']" :alt="work.name+'实拍'"/>
      <KnotArt v-else :design="work.art" :label="work.name + '示意图'" />
    </div>
    <div class="card-copy">
      <small>{{ work.category }} · {{ materialKind(work) }}</small>
      <div class="card-title"><h3>{{ work.name }}</h3><span aria-hidden="true">↗</span></div>
      <p>{{ work.feature }}</p>
    </div>
  </RouterLink>
</template>

<style scoped>
.work-card { display: grid; grid-template-rows: auto 1fr; }
.art-panel :deep(svg) { aspect-ratio: 2.05; }
.card-copy small { color:var(--red);letter-spacing:.06em }
.card-copy { display: grid; align-content: start; justify-items: start; gap: 7px; padding: clamp(13px, 2vw, 19px); }
.card-title { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; width: 100%; }
.card-title h3 { margin: 0; font-size: clamp(1.12rem, 2vw, 1.38rem); }
.card-title span { color: var(--jade); }
.work-card:hover h3 { color: var(--red-dark); }
@media (max-width: 559px) {
  .work-card { grid-template-columns: minmax(80px, 33%) minmax(0, 1fr); grid-template-rows: auto; }
  .art-panel { display: grid; place-items: center; }
  .art-panel :deep(svg) { aspect-ratio: auto; }
}
</style>
