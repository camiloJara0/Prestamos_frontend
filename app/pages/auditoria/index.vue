<script setup lang="ts">
definePageMeta({
  middleware: 'gestion'
})

await navigateTo('/perfil?tab=auditoria', { replace: true })
</script>

<template>
  <div />
</template>
