<script setup>
import { computed } from 'vue'

const props = defineProps({
  design: { type: Number, default: 0 },
  label: { type: String, default: '盘扣造型示意图' },
})

import { designs } from '../data/paths'
const path = computed(() => designs[props.design] || designs[0])
</script>

<template>
  <svg viewBox="0 0 440 260" role="img" :aria-label="label" class="knot-art">
    <g class="knot-guides" fill="none" stroke="currentColor" stroke-width="1">
      <path d="M28 55 V28 H55 M385 28 H412 V55 M28 205 V232 H55 M385 232 H412 V205"/>
      <path d="M34 130 H406 M220 34 V226" stroke-dasharray="3 6"/>
    </g>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path :d="path" class="knot-shadow" stroke-width="13" transform="translate(0 3)"/>
      <path :d="path" stroke="currentColor" stroke-width="10"/>
      <path :d="path" class="knot-thread" stroke-width="1.5" stroke-dasharray="1 3.4"/>
    </g>
  </svg>
</template>
