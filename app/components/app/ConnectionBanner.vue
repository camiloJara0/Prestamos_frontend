<script setup lang="ts">
const syncStore = useSyncStore()
const toast = useToast()

const visible = computed(() => !syncStore.isOnline || syncStore.pendingCount > 0)

const message = computed(() => {
  if (!syncStore.isOnline) return 'Sin conexión — los datos mostrados pueden estar desactualizados. Los registros nuevos se guardan en cola.'
  if (syncStore.pendingCount > 0) return `${syncStore.pendingCount} operación(es) pendiente(s) de sincronizar.`
  return ''
})

const color = computed(() => !syncStore.isOnline ? 'warning' : 'info')

async function sincronizarAhora() {
  const resumen = await syncStore.sincronizar()
  if (resumen) {
    toast.add({
      title: 'Sincronización completada',
      description: `${resumen.exitosos} enviados · ${resumen.fallidos} fallidos · ${resumen.conflictos} conflictos`,
      color: resumen.fallidos + resumen.conflictos > 0 ? 'warning' : 'success'
    })
  }
}
</script>

<template>
  <Transition name="slide-down">
    <div
      v-if="visible"
      class="flex items-center justify-center gap-2 px-4 py-2 text-sm"
      :class="{
        'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300': color === 'warning',
        'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300': color === 'info'
      }"
    >
      <UIcon
        :name="!syncStore.isOnline ? 'i-lucide-wifi-off' : 'i-lucide-clock'"
        class="w-4 h-4 shrink-0"
      />
      <span>{{ message }}</span>
      <UButton
        v-if="syncStore.isOnline && syncStore.pendingCount > 0"
        label="Sincronizar ahora"
        size="xs"
        variant="soft"
        :loading="syncStore.syncing"
        @click="sincronizarAhora"
      />
    </div>
  </Transition>
</template>

<style scoped>
.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.3s ease;
}
.slide-down-enter-from,
.slide-down-leave-to {
  transform: translateY(-100%);
  opacity: 0;
}
</style>
