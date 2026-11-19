<script setup lang="ts">
import AuditoriaPanel from '~/components/auditoria/AuditoriaPanel.vue'
import PerfilPanel from '~/components/perfil/PerfilPanel.vue'

definePageMeta({
  middleware: 'auth'
})

const auth = useAuthStore()

const items = computed(() => [
  { label: 'Mi cuenta', value: 'cuenta', icon: 'i-lucide-user', slot: 'cuenta' },
  ...(auth.esGestion
    ? [{ label: 'Auditoría', value: 'auditoria', icon: 'i-lucide-shield-check', slot: 'auditoria' }]
    : [])
])

const { activa, alCambiarTab } = useHubTabs('cuenta', () => items.value.map(i => i.value))
</script>

<template>
  <div class="p-4 sm:p-6 space-y-4">
    <UiPageHeader
      titulo="Perfil"
      descripcion="Tu cuenta, contraseña, notificaciones push y trazabilidad de operaciones."
      icono="i-lucide-user"
    />

    <UTabs
      :model-value="activa"
      :items="items"
      @update:model-value="alCambiarTab"
    >
      <template #cuenta>
        <PerfilPanel />
      </template>
      <template
        v-if="auth.esGestion"
        #auditoria
      >
        <AuditoriaPanel />
      </template>
    </UTabs>
  </div>
</template>
