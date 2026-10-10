<script setup lang="ts">
import { z } from 'zod'
import type { Plantilla, PlantillaCreate } from '#shared/types/plantilla'
import { deletePlantilla, getPlantillas, createPlantilla, updatePlantilla, previsualizarPlantilla } from '~/services/api/plantilla'
import ConfirmDialog from '~/components/ui/ConfirmDialog.vue'

definePageMeta({ middleware: 'admin' })

const toast = useToast()

const plantillas = ref<Plantilla[]>([])
const cargando = ref(false)
const filtroCanal = ref('all')
const modalEditar = ref(false)
const modalPrevisualizar = ref(false)
const plantillaEditando = ref<Plantilla | null>(null)
const confirmandoEliminar = ref<Plantilla | null>(null)
const enviando = ref(false)

const CANALES = [
  { label: 'Todos', value: 'all' },
  { label: 'Email', value: 'email' },
  { label: 'SMS', value: 'sms' },
  { label: 'WhatsApp', value: 'whatsapp' }
]

const schema = z.object({
  clave: z.string().min(3).max(80).regex(/^[a-z0-9_]+/, 'Solo minúsculas, números y guiones bajos'),
  nombre: z.string().min(3).max(120),
  asunto: z.string().max(200).optional(),
  cuerpo: z.string().min(5, 'El cuerpo debe tener al menos 5 caracteres')
})

const form = reactive({
  clave: '',
  canal: 'email' as PlantillaCreate['canal'],
  nombre: '',
  asunto: '',
  cuerpo: '',
  activa: true
})

const formPreview = reactive({ clave: '', canal: 'email' as PlantillaCreate['canal'], cuerpo: '', contexto: '' })
const previewResultado = ref<{ asunto: string, cuerpo: string, variables: string[] } | null>(null)

async function cargar() {
  cargando.value = true
  try {
    plantillas.value = await getPlantillas((filtroCanal.value !== 'all' ? filtroCanal.value : undefined) as never)
  } catch {
    toast.add({ title: 'No se pudieron cargar las plantillas', color: 'error' })
  } finally {
    cargando.value = false
  }
}
cargar()

function abrirCrear() {
  plantillaEditando.value = null
  Object.assign(form, { clave: '', canal: 'email', nombre: '', asunto: '', cuerpo: '', activa: true })
  modalEditar.value = true
}

function abrirEdicion(p: Plantilla) {
  plantillaEditando.value = p
  Object.assign(form, { clave: p.clave, canal: p.canal, nombre: p.nombre, asunto: p.asunto ?? '', cuerpo: p.cuerpo, activa: p.activa })
  modalEditar.value = true
}

async function guardar() {
  const resultado = schema.safeParse(form)
  if (!resultado.success) {
    toast.add({ title: resultado.error.issues[0]?.message ?? 'Datos inválidos', color: 'error' })
    return
  }
  enviando.value = true
  try {
    if (plantillaEditando.value) {
      await updatePlantilla(plantillaEditando.value.id, {
        nombre: form.nombre,
        asunto: form.asunto || null,
        cuerpo: form.cuerpo,
        activa: form.activa
      })
      toast.add({ title: 'Plantilla actualizada', color: 'success' })
    } else {
      await createPlantilla({
        clave: form.clave,
        canal: form.canal,
        nombre: form.nombre,
        asunto: form.asunto || null,
        cuerpo: form.cuerpo,
        activa: form.activa
      })
      toast.add({ title: 'Plantilla creada', color: 'success' })
    }
    modalEditar.value = false
    await cargar()
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo guardar la plantilla', color: 'error' })
  } finally {
    enviando.value = false
  }
}

async function eliminar() {
  if (!confirmandoEliminar.value) return
  enviando.value = true
  try {
    await deletePlantilla(confirmandoEliminar.value.id)
    toast.add({ title: 'Plantilla eliminada', color: 'success' })
    confirmandoEliminar.value = null
    await cargar()
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo eliminar', color: 'error' })
  } finally {
    enviando.value = false
  }
}

async function previsualizar() {
  if (!formPreview.cuerpo.trim()) {
    toast.add({ title: 'Escribe un cuerpo para previsualizar', color: 'error' })
    return
  }
  let contexto: Record<string, string> = {}
  if (formPreview.contexto.trim()) {
    try {
      contexto = JSON.parse(formPreview.contexto) as Record<string, string>
    } catch {
      toast.add({ title: 'El contexto debe ser JSON válido', color: 'error' })
      return
    }
  }
  enviando.value = true
  try {
    previewResultado.value = await previsualizarPlantilla({
      clave: formPreview.clave || 'preview',
      canal: formPreview.canal,
      cuerpo: formPreview.cuerpo,
      contexto
    })
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo previsualizar', color: 'error' })
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div class="p-6 space-y-4">
    <UiPageHeader
      titulo="Plantillas de mensajes"
      descripcion="Correos y SMS enviados por eventos; administra asuntos, cuerpos y variables (RF-063)."
      icono="i-lucide-layout-template"
    >
      <template #actions>
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-eye"
          @click="() => { previewResultado = null; modalPrevisualizar = true }"
        >
          Previsualizar
        </UButton>
        <UButton
          color="primary"
          icon="i-lucide-plus"
          @click="abrirCrear"
        >
          Nueva plantilla
        </UButton>
      </template>
    </UiPageHeader>

    <UCard>
      <div class="flex items-end gap-3">
        <UFormField label="Canal">
          <USelect
            v-model="filtroCanal"
            :items="CANALES"
            class="w-44"
            @update:model-value="cargar"
          />
        </UFormField>
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-rotate-cw"
          @click="cargar"
        >
          Actualizar
        </UButton>
      </div>
    </UCard>

    <div
      v-if="cargando"
      class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
    >
      <USkeleton
        v-for="i in 6"
        :key="i"
        class="h-32"
      />
    </div>

    <div
      v-else-if="plantillas.length"
      class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
    >
      <UCard
        v-for="p in plantillas"
        :key="p.id"
        class="flex flex-col"
      >
        <div class="flex items-start justify-between gap-2">
          <div>
            <p class="font-semibold text-sm">
              {{ p.nombre }}
            </p>
            <p class="text-xs text-gray-500 dark:text-gray-400 font-mono">
              {{ p.clave }}
            </p>
          </div>
          <UBadge
            :color="p.canal === 'email' ? 'info' : p.canal === 'sms' ? 'warning' : 'success'"
            variant="subtle"
          >
            {{ p.canal }}
          </UBadge>
        </div>
        <p
          v-if="p.asunto"
          class="text-sm mt-2 text-gray-600 dark:text-gray-300"
        >
          <span class="font-medium">Asunto:</span> {{ p.asunto }}
        </p>
        <p class="text-xs text-gray-500 dark:text-gray-400 mt-2 line-clamp-3 whitespace-pre-wrap">
          {{ p.cuerpo }}
        </p>
        <div class="flex items-center gap-1 mt-3 pt-2 border-t border-gray-100 dark:border-gray-800">
          <UBadge
            :color="p.activa ? 'success' : 'neutral'"
            variant="subtle"
          >
            {{ p.activa ? 'Activa' : 'Inactiva' }}
          </UBadge>
          <div class="ml-auto flex gap-1">
            <UButton
              icon="i-lucide-pencil"
              color="neutral"
              variant="ghost"
              size="xs"
              aria-label="Editar"
              @click="abrirEdicion(p)"
            />
            <UButton
              icon="i-lucide-trash-2"
              color="error"
              variant="ghost"
              size="xs"
              aria-label="Eliminar"
              @click="() => { confirmandoEliminar = p }"
            />
          </div>
        </div>
      </UCard>
    </div>

    <UCard
      v-else
      class="text-center py-10 text-gray-500 dark:text-gray-400 text-sm"
    >
      No hay plantillas para este filtro.
    </UCard>

    <UModal
      :open="modalEditar"
      @update:open="modalEditar = $event"
    >
      <template #title>
        {{ plantillaEditando ? 'Editar plantilla' : 'Nueva plantilla' }}
      </template>
      <template #body>
        <div class="space-y-4">
          <UFormField
            label="Clave"
            required
            hint="Identificador en minúsculas (ej: solicitud_aprobada)"
          >
            <UInput
              v-model="form.clave"
              :disabled="!!plantillaEditando"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Canal"
            required
          >
            <USelect
              v-model="form.canal"
              :items="[
                { label: 'Email', value: 'email' },
                { label: 'SMS', value: 'sms' },
                { label: 'WhatsApp', value: 'whatsapp' }
              ]"
              :disabled="!!plantillaEditando"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Nombre"
            required
          >
            <UInput
              v-model="form.nombre"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Asunto (solo email)">
            <UInput
              v-model="form.asunto"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Cuerpo"
            required
            hint="Usa {{variable}} para las variables disponibles"
          >
            <UTextarea
              v-model="form.cuerpo"
              :rows="5"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Activa">
            <USwitch v-model="form.activa" />
          </UFormField>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 pt-2">
          <UButton
            label="Cancelar"
            color="neutral"
            variant="outline"
            :disabled="enviando"
            @click="() => { modalEditar = false }"
          />
          <UButton
            label="Guardar"
            color="primary"
            icon="i-lucide-save"
            :loading="enviando"
            @click="guardar"
          />
        </div>
      </template>
    </UModal>

    <UModal
      :open="modalPrevisualizar"
      @update:open="modalPrevisualizar = $event"
    >
      <template #title>
        Previsualizar plantilla
      </template>
      <template #body>
        <div class="space-y-4">
          <UFormField label="Clave">
            <UInput
              v-model="formPreview.clave"
              placeholder="ej: recordatorio_vencimiento"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Canal">
            <USelect
              v-model="formPreview.canal"
              :items="[
                { label: 'Email', value: 'email' },
                { label: 'SMS', value: 'sms' },
                { label: 'WhatsApp', value: 'whatsapp' }
              ]"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Cuerpo"
            hint="Las variables se reemplazan con el contexto"
          >
            <UTextarea
              v-model="formPreview.cuerpo"
              :rows="4"
              placeholder="Hola {{cliente_nombre}}, tu cuota vence el {{fecha_vencimiento}}"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Contexto (JSON)"
            hint="Ej: {&quot;cliente_nombre&quot;: &quot;María&quot;, &quot;fecha_vencimiento&quot;: &quot;2026-10-15&quot;}"
          >
            <UTextarea
              v-model="formPreview.contexto"
              :rows="3"
              class="w-full font-mono"
            />
          </UFormField>

          <div
            v-if="previewResultado"
            class="rounded-lg border border-gray-200 dark:border-gray-700 p-3 space-y-2 text-sm"
          >
            <p
              v-if="previewResultado.asunto"
              class="font-medium"
            >
              {{ previewResultado.asunto }}
            </p>
            <p class="whitespace-pre-wrap">
              {{ previewResultado.cuerpo }}
            </p>
            <p class="text-xs text-gray-500 dark:text-gray-400">
              Variables: {{ previewResultado.variables.join(', ') || 'ninguna' }}
            </p>
          </div>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 pt-2">
          <UButton
            label="Cerrar"
            color="neutral"
            variant="outline"
            @click="() => { modalPrevisualizar = false }"
          />
          <UButton
            label="Previsualizar"
            color="primary"
            icon="i-lucide-eye"
            :loading="enviando"
            @click="previsualizar"
          />
        </div>
      </template>
    </UModal>

    <ConfirmDialog
      :open="!!confirmandoEliminar"
      titulo="Eliminar plantilla"
      :mensaje="`¿Eliminar la plantilla '${confirmandoEliminar?.nombre}'?`"
      :loading="enviando"
      @update:open="(v: boolean) => !v && (confirmandoEliminar = null)"
      @confirmar="eliminar"
    />
  </div>
</template>
