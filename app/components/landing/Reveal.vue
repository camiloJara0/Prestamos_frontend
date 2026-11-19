<script setup lang="ts">
import { Motion } from 'motion-v'

withDefaults(
  defineProps<{
    delay?: number
    y?: number
    duration?: number
  }>(),
  {
    delay: 0,
    y: 28,
    duration: 0.6
  }
)
</script>

<template>
  <Motion
    as="div"
    :initial="{ opacity: 0, y }"
    :while-in-view="{ opacity: 1, y: 0 }"
    :viewport="{ once: true, margin: '-60px' }"
    :transition="{ duration, delay, ease: [0.21, 0.47, 0.32, 0.98] }"
  >
    <slot />
  </Motion>
</template>
