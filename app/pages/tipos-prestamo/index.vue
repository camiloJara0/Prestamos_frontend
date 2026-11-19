<script setup lang="ts">
definePageMeta({
  middleware: 'gestion'
})

await navigateTo('/configuracion?tab=tipos-prestamo', { replace: true })
</script>

<template>
  <div />
</template>
