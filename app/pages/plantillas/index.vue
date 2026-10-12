<script setup lang="ts">
definePageMeta({
  middleware: 'admin'
})

await navigateTo('/notificaciones?tab=plantillas', { replace: true })
</script>

<template>
  <div />
</template>
