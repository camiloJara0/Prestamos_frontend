<script setup lang="ts">
definePageMeta({
  middleware: 'gestion'
})

await navigateTo('/configuracion?tab=tipos-pago', { replace: true })
</script>

<template>
  <div />
</template>
