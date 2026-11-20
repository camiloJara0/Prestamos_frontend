<script setup lang="ts">
definePageMeta({
  middleware: 'gestion'
})

const { activa, alCambiarTab } = useHubTabs('parametros', () => ['parametros', 'whatsapp-api', 'tipos-prestamo', 'tipos-pago'])

const items = [
  { label: 'Parámetros', value: 'parametros', icon: 'i-lucide-settings', slot: 'parametros' },
  { label: 'WhatsApp API', value: 'whatsapp-api', icon: 'i-simple-icons:whatsapp', slot: 'whatsapp-api' },
  { label: 'Tipos de préstamo', value: 'tipos-prestamo', icon: 'i-lucide-tags', slot: 'tipos-prestamo' },
  { label: 'Tipos de pago', value: 'tipos-pago', icon: 'i-lucide-list', slot: 'tipos-pago' }
]
</script>

<template>
  <div class="p-4 sm:p-6 space-y-4">
    <UiPageHeader
      titulo="Configuración"
      descripcion="Parámetros del sistema, tipos de préstamo y tipos de pago en un solo módulo."
      icono="i-lucide-settings"
    />

    <UTabs
      :model-value="activa"
      :items="items"
      @update:model-value="alCambiarTab"
    >
      <template #parametros>
        <ConfiguracionParametrosPanel />
      </template>
      <template #whatsapp-api>
        <ConfiguracionWhatsAppApiPanel />
      </template>
      <template #tipos-prestamo>
        <ConfiguracionTiposPrestamoPanel />
      </template>
      <template #tipos-pago>
        <ConfiguracionTiposPagoPanel />
      </template>
    </UTabs>
  </div>
</template>
