<script setup lang="ts">
import LandingNav from '~/components/landing/Nav.vue'
import LandingFooter from '~/components/landing/Footer.vue'

useHead({
  htmlAttrs: { class: 'scroll-smooth' }
})
</script>

<template>
  <div class="min-h-screen bg-[#07040f] text-white antialiased selection:bg-violet-500/30">
    <LandingNav />
    <main>
      <slot />
    </main>
    <LandingFooter />
  </div>
</template>
