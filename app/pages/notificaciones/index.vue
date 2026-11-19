<script setup lang="ts">
definePageMeta({
  middleware: 'auth'
})

const auth = useAuthStore()

const items = computed(() => [
  { label: 'Bandeja', value: 'bandeja', icon: 'i-lucide-inbox', slot: 'bandeja' },
  ...(auth.esGestion
    ? [
        { label: 'Plantillas', value: 'plantillas', icon: 'i-lucide-layout-template', slot: 'plantillas' },
        { label: 'Recordatorios', value: 'recordatorios', icon: 'i-lucide-alarm-clock', slot: 'recordatorios' },
        { label: 'WhatsApp', value: 'whatsapp', icon: 'i-lucide-message-circle', slot: 'whatsapp' }
      ]
    : [])
])

const { activa, alCambiarTab } = useHubTabs('bandeja', () => items.value.map(i => i.value))
</script>

<template>
  <div class="p-4 sm:p-6 space-y-4">
    <UiPageHeader
      titulo="Notificaciones"
      descripcion="Bandeja de avisos internos, plantillas de mensajes y recordatorios masivos."
      icono="i-lucide-bell"
    />

    <UTabs
      :model-value="activa"
      :items="items"
      @update:model-value="alCambiarTab"
    >
      <template #bandeja>
        <NotificacionesBandejaPanel />
      </template>
      <template
        v-if="auth.esGestion"
        #plantillas
      >
        <NotificacionesPlantillasPanel />
      </template>
      <template
        v-if="auth.esGestion"
        #recordatorios
      >
        <NotificacionesRecordatoriosPanel />
      </template>
      <template
        v-if="auth.esGestion"
        #whatsapp
      >
        <NotificacionesWhatsAppPanel />
      </template>
    </UTabs>
  </div>
</template>
