<script setup lang="ts">
definePageMeta({
  middleware: 'admin'
})

await navigateTo('/perfil?tab=auditoria', { replace: true })
</script>

<template>
  <div />
</template>
