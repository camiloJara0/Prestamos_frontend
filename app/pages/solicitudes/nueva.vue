<script setup lang="ts">
import { z } from 'zod'
import type { Cliente } from '#shared/types/clientes'
import type { TipoPrestamo } from '#shared/types/tipo_prestamo'
import { useSolicitudes } from '~/composables/domain/useSolicitudes'
import { getClientes } from '~/services/api/clientes'
import { getTiposPrestamo } from '~/services/api/tipo'

definePageMeta({
  middleware: 'auth'
})

const { crear } = useSolicitudes()
const toast = useToast()
const formateo = useFormatters()

const clientes = ref<Cliente[]>([])
const tipos = ref<TipoPrestamo[]>([])
const cargandoCatalogos = ref(true)
const enviando = ref(false)

const schema = z.object({
  cliente_id: z.number().positive('Selecciona un cliente'),
  tipo_prestamo_id: z.number().positive('Selecciona un tipo de préstamo'),
  monto_solicitado: z.number().positive('El monto debe ser mayor a cero'),
  plazo_cuotas: z.number().int().min(1, 'Mínimo 1 cuota').max(120, 'Máximo 120 cuotas'),
  motivo: z.string().min(5, 'Describe el motivo (mínimo 5 caracteres)').max(500),
  porcentaje_interes: z.number().min(0).max(100).optional()
})

const form = reactive({
  cliente_id: 0,
  tipo_prestamo_id: 0,
  monto_solicitado: 0,
  plazo_cuotas: 12,
  motivo: '',
  porcentaje_interes: undefined as number | undefined
})

const errores = ref<Record<string, string>>({})

Promise.all([
  getClientes({ page: 1, limit: 100 }).then(r => (clientes.value = r.items.filter(c => c.estado === 'activo'))),
  getTiposPrestamo({ page: 1, limit: 100 }).then(r => (tipos.value = r.items.filter(t => t.estado === 'activo')))
]).finally(() => (cargandoCatalogos.value = false))

const tipoSeleccionado = computed(() => tipos.value.find(t => t.id === form.tipo_prestamo_id))

const itemsClientes = computed(() =>
  clientes.value.map(c => ({ label: `${c.nombre} · ${c.cedula}`, value: c.id }))
)

const itemsTipos = computed(() =>
  tipos.value.map(t => ({
    label: t.interes_mensual != null
      ? `${t.nombre} (${formateo.formatoPorcentaje(t.interes_mensual)}/mes)`
      : t.nombre,
    value: t.id
  }))
)

async function enviar() {
  const resultado = schema.safeParse(form)
  if (!resultado.success) {
    errores.value = {}
    for (const issue of resultado.error.issues) {
      const campo = String(issue.path[0])
      if (!errores.value[campo]) errores.value[campo] = issue.message
    }
    toast.add({ title: 'Revisa los campos marcados', color: 'error' })
    return
  }
  errores.value = {}
  enviando.value = true
  try {
    const solicitud = await crear({
      cliente_id: form.cliente_id,
      tipo_prestamo_id: form.tipo_prestamo_id,
      monto_solicitado: form.monto_solicitado,
      plazo_cuotas: form.plazo_cuotas,
      motivo: form.motivo,
      ...(form.porcentaje_interes != null ? { porcentaje_interes: form.porcentaje_interes } : {})
    })
    toast.add({ title: `Solicitud #${solicitud.id} registrada`, color: 'success' })
    await navigateTo(`/solicitudes/${solicitud.id}`)
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo registrar la solicitud', color: 'error' })
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div class="p-4 sm:p-6 max-w-3xl mx-auto space-y-4">
    <UiPageHeader
      titulo="Nueva solicitud"
      descripcion="Registra la solicitud de préstamo de un cliente activo."
      icono="i-lucide-file-plus"
    >
      <template #actions>
        <UButton
          label="Volver"
          color="neutral"
          variant="outline"
          icon="i-lucide-arrow-left"
          to="/solicitudes"
        />
      </template>
    </UiPageHeader>

    <UCard>
      <form
        class="space-y-4"
        @submit.prevent="enviar"
      >
        <UFormField
          label="Cliente"
          :error="errores.cliente_id"
          required
        >
          <USelect
            v-model="form.cliente_id"
            :items="itemsClientes"
            :loading="cargandoCatalogos"
            placeholder="Selecciona un cliente"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Tipo de préstamo"
          :error="errores.tipo_prestamo_id"
          required
        >
          <USelect
            v-model="form.tipo_prestamo_id"
            :items="itemsTipos"
            :loading="cargandoCatalogos"
            placeholder="Selecciona un tipo"
            class="w-full"
          />
        </UFormField>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <UFormField
            label="Monto solicitado"
            :error="errores.monto_solicitado"
            required
          >
            <UInput
              v-model.number="form.monto_solicitado"
              type="number"
              min="1"
              step="0.01"
              placeholder="0"
              class="w-full"
            />
          </UFormField>

          <UFormField
            label="Plazo (cuotas)"
            :error="errores.plazo_cuotas"
            required
          >
            <UInput
              v-model.number="form.plazo_cuotas"
              type="number"
              min="1"
              :max="tipoSeleccionado?.max_cuotas ?? 120"
              class="w-full"
            />
          </UFormField>
        </div>

        <UFormField
          label="Interés personalizado (%)"
          :error="errores.porcentaje_interes"
          :hint="tipoSeleccionado?.interes_mensual != null
            ? `Vacío usa el del tipo: ${formateo.formatoPorcentaje(tipoSeleccionado.interes_mensual)}`
            : 'Vacío usa el interés por defecto'"
        >
          <UInput
            v-model.number="form.porcentaje_interes"
            type="number"
            min="0"
            max="100"
            step="0.5"
            placeholder="Opcional"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Motivo"
          :error="errores.motivo"
          required
        >
          <UTextarea
            v-model="form.motivo"
            :rows="3"
            maxlength="500"
            placeholder="¿Para qué destinará el préstamo?"
            class="w-full"
          />
        </UFormField>

        <div class="flex justify-end gap-2 pt-2">
          <UButton
            label="Cancelar"
            color="neutral"
            variant="outline"
            to="/solicitudes"
            :disabled="enviando"
          />
          <UButton
            label="Registrar solicitud"
            color="primary"
            icon="i-lucide-send"
            type="submit"
            :loading="enviando"
          />
        </div>
      </form>
    </UCard>
  </div>
</template>
