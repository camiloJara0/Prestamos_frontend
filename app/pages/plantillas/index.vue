<script setup lang="ts">
definePageMeta({
  middleware: 'gestion'
})

await navigateTo('/notificaciones?tab=plantillas', { replace: true })
</script>

<template>
  <div />
</template>
