<script setup lang="ts">
definePageMeta({
  middleware: 'admin'
})

await navigateTo('/configuracion?tab=tipos-prestamo', { replace: true })
</script>

<template>
  <div />
</template>
