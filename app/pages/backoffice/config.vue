<script setup lang="ts">
import type { ConfigItem } from '#shared/types/backoffice'
import {
  actualizarConfiguracionBackoffice,
  getConfiguracionBackoffice
} from '~/services/api/backoffice'

definePageMeta({
  layout: 'backoffice',
  middleware: 'backoffice'
})

const toast = useToast()

const items = ref<ConfigItem[]>([])
const loading = ref(true)
const error = ref<string | null>(null)
const editando = ref<string | null>(null)
const valorEdicion = ref('')
const enviando = ref(false)

async function cargar() {
  loading.value = true
  error.value = null
  try {
    items.value = await getConfiguracionBackoffice()
  } catch (e) {
    error.value = (e as { detail: string }).detail || 'No se pudo cargar la configuración'
  } finally {
    loading.value = false
  }
}

cargar()

function iniciarEdicion(item: ConfigItem) {
  editando.value = item.clave
  valorEdicion.value = item.valor
}

async function guardar(item: ConfigItem) {
  if (valorEdicion.value.trim() === '' || valorEdicion.value === item.valor) {
    editando.value = null
    return
  }
  enviando.value = true
  try {
    const actualizado = await actualizarConfiguracionBackoffice(item.clave, valorEdicion.value.trim())
    const idx = items.value.findIndex(i => i.id === item.id)
    if (idx >= 0) items.value[idx] = actualizado
    toast.add({ title: `Parámetro "${item.clave}" actualizado`, color: 'success' })
    editando.value = null
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'No se pudo guardar', color: 'error' })
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <UiPageHeader
      titulo="Configuración del sistema"
      descripcion="Parámetros globales editables. Los secretos viven en el entorno, nunca aquí."
      icono="i-lucide-sliders-horizontal"
    >
      <template #actions>
        <UButton
          label="Actualizar"
          icon="i-lucide-refresh-cw"
          color="neutral"
          variant="outline"
          :loading="loading"
          @click="cargar"
        />
      </template>
    </UiPageHeader>

    <USkeleton
      v-if="loading"
      class="h-64 rounded-xl"
    />

    <UAlert
      v-else-if="error"
      color="error"
      title="Error"
      :description="error"
    >
      <template #footer>
        <UButton
          label="Reintentar"
          color="error"
          variant="outline"
          size="xs"
          @click="cargar"
        />
      </template>
    </UAlert>

    <UCard v-else>
      <UiResponsiveTable
        sticky
        :data="items"
        :columns="[
          { accessorKey: 'clave', header: 'Parámetro' },
          { accessorKey: 'valor', header: 'Valor' },
          { accessorKey: 'tipo_valor', header: 'Tipo' },
          { accessorKey: 'descripcion', header: 'Descripción', cell: ({ row }) => row.original.descripcion ?? '—' },
          { accessorKey: 'acciones', header: 'Acciones' }
        ]"
      >
        <template #valor-cell="{ row }">
          <UInput
            v-if="editando === row.original.clave"
            v-model="valorEdicion"
            class="w-44"
            size="sm"
            @keydown.enter="guardar(row.original)"
            @keydown.esc="editando = null"
          />
          <span
            v-else
            class="font-mono text-sm"
          >{{ row.original.valor }}</span>
        </template>
        <template #acciones-cell="{ row }">
          <div class="flex gap-1">
            <template v-if="editando === row.original.clave">
              <UButton
                icon="i-lucide-check"
                color="success"
                variant="ghost"
                size="xs"
                :loading="enviando"
                @click="guardar(row.original)"
              />
              <UButton
                icon="i-lucide-x"
                color="neutral"
                variant="ghost"
                size="xs"
                :disabled="enviando"
                @click="editando = null"
              />
            </template>
            <UButton
              v-else
              icon="i-lucide-pencil"
              color="neutral"
              variant="ghost"
              size="xs"
              title="Editar"
              @click="iniciarEdicion(row.original)"
            />
          </div>
        </template>
      </UiResponsiveTable>

      <UiEmptyState
        v-if="items.length === 0"
        icono="i-lucide-sliders-horizontal"
        titulo="Sin parámetros"
        descripcion="No hay parámetros de configuración registrados."
      />
    </UCard>
  </div>
</template>
