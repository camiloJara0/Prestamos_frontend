<script setup lang="ts">
import { z } from 'zod'
import type { TipoCita, TipoCitaCreate } from '#shared/types/agenda'

const props = defineProps<{
  open: boolean
  tiposCita: TipoCita[]
  guardando?: boolean
}>()

const emit = defineEmits<{
  'update:open': [valor: boolean]
  'crear': [data: TipoCitaCreate]
  'actualizar': [id: number, data: Partial<TipoCitaCreate> & { estado?: string }]
  'eliminar': [id: number]
}>()

const schema = z.object({
  nombre: z.string().trim().min(2, 'Mínimo 2 caracteres').max(100, 'Máximo 100 caracteres'),
  descripcion: z.string().max(255, 'Máximo 255 caracteres').optional().or(z.literal('')),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color hex no válido'),
  duracion_minutos: z.number().int().min(5, 'Mínimo 5 minutos').max(720, 'Máximo 720 minutos')
})

const form = reactive({
  nombre: '',
  descripcion: '',
  color: '#7c3aed',
  duracion_minutos: 30
})

const errores = ref<Record<string, string>>({})
const editando = ref<TipoCita | null>(null)

function abrirNuevo() {
  editando.value = null
  form.nombre = ''
  form.descripcion = ''
  form.color = '#7c3aed'
  form.duracion_minutos = 30
  errores.value = {}
}

function abrirEdicion(tipo: TipoCita) {
  editando.value = tipo
  form.nombre = tipo.nombre
  form.descripcion = tipo.descripcion ?? ''
  form.color = tipo.color
  form.duracion_minutos = tipo.duracion_minutos
  errores.value = {}
}

function enviar() {
  const resultado = schema.safeParse({ ...form })
  if (!resultado.success) {
    errores.value = {}
    for (const issue of resultado.error.issues) {
      errores.value[String(issue.path[0])] = issue.message
    }
    return
  }
  errores.value = {}
  const data: TipoCitaCreate = {
    nombre: form.nombre.trim(),
    descripcion: form.descripcion || null,
    color: form.color,
    duracion_minutos: form.duracion_minutos
  }
  if (editando.value) {
    emit('actualizar', editando.value.id, data)
  } else {
    emit('crear', data)
    abrirNuevo()
  }
}

function eliminar(tipo: TipoCita) {
  emit('eliminar', tipo.id)
}

function alternarEstado(tipo: TipoCita) {
  emit('actualizar', tipo.id, { estado: tipo.estado === 'activo' ? 'inactivo' : 'activo' })
}

watch(() => props.open, (abierto) => {
  if (abierto) abrirNuevo()
})
</script>

<template>
  <UModal
    :open="open"
    :ui="{ content: 'max-w-2xl' }"
    @update:open="emit('update:open', $event)"
  >
    <template #title>
      Gestionar tipos de cita
    </template>

    <template #body>
      <div class="flex flex-col gap-5">
        <!-- Lista -->
        <div class="flex flex-col gap-2">
          <div
            v-if="tiposCita.length === 0"
            class="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 px-4 py-6 text-center text-sm text-gray-400"
          >
            Aún no hay tipos de cita. Crea el primero.
          </div>

          <div
            v-for="tipo in tiposCita"
            :key="tipo.id"
            class="flex items-center gap-3 rounded-xl border border-gray-200 dark:border-gray-700/60 px-3 py-2"
            :class="{ 'ring-1 ring-primary/40': editando?.id === tipo.id }"
          >
            <span
              class="h-4 w-4 shrink-0 rounded-full border border-black/10"
              :style="{ backgroundColor: tipo.color }"
            />
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <span class="truncate text-sm font-medium">{{ tipo.nombre }}</span>
                <UBadge
                  size="xs"
                  variant="subtle"
                  :color="tipo.estado === 'activo' ? 'success' : 'neutral'"
                >
                  {{ tipo.estado === 'activo' ? 'Activo' : 'Inactivo' }}
                </UBadge>
              </div>
              <div class="text-xs text-gray-400">
                {{ tipo.duracion_minutos }} min<template v-if="tipo.descripcion">
                  · {{ tipo.descripcion }}
                </template>
              </div>
            </div>
            <div class="flex shrink-0 items-center gap-0.5">
              <UButton
                icon="i-lucide-power"
                color="neutral"
                variant="ghost"
                size="xs"
                :title="tipo.estado === 'activo' ? 'Desactivar' : 'Activar'"
                @click="alternarEstado(tipo)"
              />
              <UButton
                icon="i-lucide-pencil"
                color="neutral"
                variant="ghost"
                size="xs"
                title="Editar"
                @click="abrirEdicion(tipo)"
              />
              <UButton
                icon="i-lucide-trash-2"
                color="error"
                variant="ghost"
                size="xs"
                title="Eliminar"
                @click="eliminar(tipo)"
              />
            </div>
          </div>
        </div>

        <!-- Formulario -->
        <form
          class="rounded-xl bg-gray-50 dark:bg-gray-800/40 p-4 grid grid-cols-1 gap-4 sm:grid-cols-2"
          @submit.prevent="enviar"
        >
          <div class="sm:col-span-2 flex items-center justify-between">
            <h4 class="text-sm font-semibold">
              {{ editando ? `Editar "${editando.nombre}"` : 'Nuevo tipo de cita' }}
            </h4>
            <UButton
              v-if="editando"
              label="Cancelar edición"
              color="neutral"
              variant="ghost"
              size="xs"
              icon="i-lucide-x"
              @click="abrirNuevo"
            />
          </div>

          <UFormField
            label="Nombre *"
            :error="errores.nombre"
          >
            <UInput
              v-model="form.nombre"
              placeholder="Ej: Visita domiciliaria"
              class="w-full"
            />
          </UFormField>

          <UFormField
            label="Duración (min) *"
            :error="errores.duracion_minutos"
          >
            <UInput
              v-model.number="form.duracion_minutos"
              type="number"
              min="5"
              max="720"
              class="w-full"
            />
          </UFormField>

          <UFormField
            label="Color *"
            :error="errores.color"
          >
            <div class="flex items-center gap-2">
              <input
                v-model="form.color"
                type="color"
                class="h-9 w-12 cursor-pointer rounded border border-gray-300 dark:border-gray-600 bg-transparent"
              >
              <UInput
                v-model="form.color"
                class="w-full"
                placeholder="#7c3aed"
              />
            </div>
          </UFormField>

          <UFormField
            label="Descripción"
            :error="errores.descripcion"
          >
            <UInput
              v-model="form.descripcion"
              placeholder="Opcional"
              class="w-full"
            />
          </UFormField>

          <div class="sm:col-span-2 flex justify-end">
            <UButton
              :label="editando ? 'Guardar cambios' : 'Crear tipo'"
              color="primary"
              icon="i-lucide-plus"
              type="button"
              @click="enviar"
            />
          </div>
        </form>
      </div>
    </template>

    <template #footer>
      <div class="flex justify-end">
        <UButton
          label="Cerrar"
          color="neutral"
          variant="outline"
          @click="emit('update:open', false)"
        />
      </div>
    </template>
  </UModal>
</template>
