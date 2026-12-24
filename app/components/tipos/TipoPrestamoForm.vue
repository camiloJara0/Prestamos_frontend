<script setup lang="ts">
import { z } from 'zod'
import type { AplicacionInteres, EstadoTipoPrestamo, IntervaloPago, TipoPrestamo, TipoPrestamoCreate } from '#shared/types/tipo_prestamo'

const props = withDefaults(defineProps<{
  tipo?: TipoPrestamo | null
}>(), {
  tipo: null
})

const emit = defineEmits<{
  guardar: [data: TipoPrestamoCreate]
}>()

const schema = z.object({
  nombre: z.string().min(1, 'El nombre es requerido').max(50, 'Máximo 50 caracteres'),
  descripcion: z.string().min(1, 'La descripción es requerida').max(200, 'Máximo 200 caracteres'),
  interes_mensual: z.number().positive('Debe ser mayor a 0'),
  max_cuotas: z.number().int().min(1, 'Debe ser al menos 1'),
  intervalo_pago: z.enum(['mensual', 'quincenal', 'bimestral', 'personalizado', 'dias_fijos']).default('mensual'),
  intervalo_dias: z.number().int().min(1, 'Debe ser al menos 1 día').nullable().default(null),
  dias_cobro: z.array(z.number().int().min(1, 'Día mínimo 1').max(31, 'Día máximo 31')).nullable().default(null),
  aplicacion_interes: z.enum(['mensual', 'por_pago']).default('por_pago'),
  estado: z.enum(['activo', 'inactivo']).default('activo')
}).superRefine((valor, ctx) => {
  if (valor.intervalo_pago === 'personalizado' && (!valor.intervalo_dias || valor.intervalo_dias < 1)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['intervalo_dias'],
      message: 'El intervalo personalizado requiere los días'
    })
  }
  if (valor.intervalo_pago === 'dias_fijos' && (!valor.dias_cobro || valor.dias_cobro.length === 0)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['dias_cobro'],
      message: 'Indica al menos un día del mes (ej: 15, 30)'
    })
  }
})

const form = reactive({
  nombre: props.tipo?.nombre ?? '',
  descripcion: props.tipo?.descripcion ?? '',
  interes_mensual: props.tipo?.interes_mensual ?? null,
  max_cuotas: props.tipo?.max_cuotas ?? null,
  intervalo_pago: props.tipo?.intervalo_pago ?? 'mensual',
  intervalo_dias: props.tipo?.intervalo_dias ?? null,
  dias_cobro: props.tipo?.dias_cobro ?? null,
  aplicacion_interes: props.tipo?.aplicacion_interes ?? 'por_pago',
  estado: props.tipo?.estado ?? 'activo',
  // Política de pago del tipo (cascada: usuario → tipo → global).
  comportamiento: politicaDeTipo()?.comportamiento ?? 'mantener_parcial',
  prioridad: politicaDeTipo()?.prioridad ?? 'mora_interes_capital',
  base_mora: politicaDeTipo()?.base_mora ?? 'sobre_cuota',
  multi_cuota: politicaDeTipo()?.multi_cuota ?? 'manual',
  nueva_cuota_interes: politicaDeTipo()?.nueva_cuota_interes ?? 'condiciones_originales'
} as {
  nombre: string
  descripcion: string
  interes_mensual: number | null
  max_cuotas: number | null
  intervalo_pago: IntervaloPago
  intervalo_dias: number | null
  dias_cobro: number[] | null
  aplicacion_interes: AplicacionInteres
  estado: EstadoTipoPrestamo
  comportamiento: string
  prioridad: string
  base_mora: string
  multi_cuota: string
  nueva_cuota_interes: string
})

function politicaDeTipo(): Record<string, unknown> | null {
  if (!props.tipo) return null
  try {
    const politica = props.tipo.politica_pago ? JSON.parse(props.tipo.politica_pago) : {}
    const config = props.tipo.configuracion_pago ? JSON.parse(props.tipo.configuracion_pago) : {}
    const combinada = { ...politica, ...config }
    return Object.keys(combinada).length ? combinada : null
  } catch {
    return null
  }
}

const errores = ref<Record<string, string>>({})

const interesInput = computed({
  get: () => form.interes_mensual != null ? String(form.interes_mensual) : '',
  set: (v) => {
    form.interes_mensual = v === '' ? null : Number(v)
  }
})

const cuotasInput = computed({
  get: () => form.max_cuotas != null ? String(form.max_cuotas) : '',
  set: (v) => {
    form.max_cuotas = v === '' ? null : Number(v)
  }
})

const diasInput = computed({
  get: () => form.intervalo_dias != null ? String(form.intervalo_dias) : '',
  set: (v) => {
    form.intervalo_dias = v === '' ? null : Number(v)
  }
})

function separarDiasCobroTexto(texto: string): string[] {
  return texto
    .replace(/\s+(?:y|e)\s+/gi, ',')
    .split(/[,;\s]+/)
    .map(parte => parte.trim())
    .filter(Boolean)
}

function parsearDiasCobroTexto(texto: string): number[] {
  const dias = separarDiasCobroTexto(texto).map(Number).filter(numero => Number.isInteger(numero))
  return [...new Set(dias)].sort((a, b) => a - b)
}

const diasCobroTexto = ref((props.tipo?.dias_cobro ?? []).join(', '))
watch(diasCobroTexto, (valor) => {
  form.dias_cobro = parsearDiasCobroTexto(valor)
})

const opcionesIntervalo = [
  { label: 'Mensual', value: 'mensual' },
  { label: 'Quincenal', value: 'quincenal' },
  { label: 'Bimestral', value: 'bimestral' },
  { label: 'Personalizado (días)', value: 'personalizado' },
  { label: 'Días fijos de cada mes', value: 'dias_fijos' }
]

const opcionesAplicacion = [
  { label: 'Por pago (el % por cada cuota)', value: 'por_pago' },
  { label: 'Mensual (el % por cada mes)', value: 'mensual' }
]

function validar() {
  if (form.intervalo_pago === 'dias_fijos') {
    const tokens = separarDiasCobroTexto(diasCobroTexto.value)
    const invalido = tokens.length === 0 || tokens.some((token) => {
      const numero = Number(token)
      return !Number.isInteger(numero) || numero < 1 || numero > 31
    })
    if (invalido) {
      errores.value = {
        ...errores.value,
        dias_cobro: 'Indica días válidos del 1 al 31 separados por coma (ej: 15, 30)'
      }
      return false
    }
  }
  const resultado = schema.safeParse(form)
  if (!resultado.success) {
    errores.value = {}
    for (const issue of resultado.error.issues) {
      errores.value[issue.path[0] as string] = issue.message
    }
    return false
  }
  errores.value = {}
  return true
}

const OPCIONES_COMPORTAMIENTO = [
  { label: 'Cuota parcial (sin cambios)', value: 'mantener_parcial' },
  { label: 'Capital a la siguiente cuota', value: 'trasladar_capital' },
  { label: 'Reamortizar restantes', value: 'reamortizar' },
  { label: 'Cuota nueva al final', value: 'nueva_cuota' },
  { label: 'Prórroga de plazo', value: 'extender_plazo' },
  { label: 'Solo registrar', value: 'solo_interes' }
]

const OPCIONES_PRIORIDAD_TIPO = [
  { label: 'Mora → Interés → Capital', value: 'mora_interes_capital' },
  { label: 'Interés → Mora → Capital', value: 'interes_mora_capital' },
  { label: 'Capital → Interés → Mora', value: 'capital_interes' }
]

const OPCIONES_BASE_MORA_TIPO = [
  { label: 'Sobre la cuota (histórico)', value: 'sobre_cuota' },
  { label: 'Sobre el capital pendiente', value: 'sobre_capital' },
  { label: 'Sin mora', value: 'sin_mora' }
]

function submit() {
  if (!validar()) return
  // Política de pago del tipo: solo si el prestamista la personalizó
  // (los defaults se resuelven por cascada usuario → global).
  const usaPolitica = form.comportamiento !== 'mantener_parcial'
    || form.prioridad !== 'mora_interes_capital'
    || form.base_mora !== 'sobre_cuota'
    || form.multi_cuota !== 'manual'
  const politicaPago = ['nueva_cuota', 'extender_plazo'].includes(form.comportamiento) || usaPolitica
    ? JSON.stringify({ comportamiento: form.comportamiento, nueva_cuota_interes: form.nueva_cuota_interes })
    : null
  const configuracionPago = usaPolitica
    ? JSON.stringify({ prioridad: form.prioridad, base_mora: form.base_mora, multi_cuota: form.multi_cuota })
    : null
  emit('guardar', {
    ...form,
    interes_mensual: Number(form.interes_mensual),
    max_cuotas: Number(form.max_cuotas),
    intervalo_dias: form.intervalo_pago === 'personalizado' ? Number(form.intervalo_dias) : null,
    dias_cobro: form.intervalo_pago === 'dias_fijos' ? form.dias_cobro : null,
    politica_pago: politicaPago,
    configuracion_pago: configuracionPago
  })
}

defineExpose({ submit, validar })
</script>

<template>
  <form
    class="grid grid-cols-1 sm:grid-cols-2 gap-4"
    @submit.prevent="submit"
  >
    <UFormField
      label="Nombre *"
      :error="errores.nombre"
    >
      <UInput
        v-model="form.nombre"
        class="w-full"
        placeholder="Ej: Personal"
      />
    </UFormField>
    <UFormField
      label="Interés mensual (%) *"
      :error="errores.interes_mensual"
    >
      <UInput
        v-model="interesInput"
        type="number"
        min="0"
        step="0.01"
        placeholder="Ej: 2.5"
        class="w-full"
      />
    </UFormField>
    <UFormField
      label="Máximo de cuotas *"
      :error="errores.max_cuotas"
    >
      <UInput
        v-model="cuotasInput"
        type="number"
        min="1"
        step="1"
        placeholder="Ej: 12"
        class="w-full"
      />
    </UFormField>
    <UFormField
      label="Intervalo de cobro"
      :error="errores.intervalo_pago"
    >
      <USelect
        v-model="form.intervalo_pago"
        :items="opcionesIntervalo"
        class="w-full"
      />
    </UFormField>
    <UFormField
      label="Aplicación del interés"
      :error="errores.aplicacion_interes"
    >
      <USelect
        v-model="form.aplicacion_interes"
        :items="opcionesAplicacion"
        class="w-full"
      />
    </UFormField>
    <UFormField
      v-if="form.intervalo_pago === 'personalizado'"
      label="Días entre cuotas *"
      :error="errores.intervalo_dias"
    >
      <UInput
        v-model="diasInput"
        type="number"
        min="1"
        step="1"
        placeholder="Ej: 10"
        class="w-full"
      />
    </UFormField>
    <UFormField
      v-if="form.intervalo_pago === 'dias_fijos'"
      label="Días de cobro del mes *"
      hint="Separa varios días con coma o «y». Ej: 15, 30"
      :error="errores.dias_cobro"
    >
      <UInput
        v-model="diasCobroTexto"
        placeholder="Ej: 15, 30"
        class="w-full"
      />
    </UFormField>
    <UFormField
      label="Estado"
    >
      <USelect
        v-model="form.estado"
        :items="[{ label: 'Activo', value: 'activo' }, { label: 'Inactivo', value: 'inactivo' }]"
        class="w-full"
      />
    </UFormField>
    <UFormField
      label="Descripción *"
      :error="errores.descripcion"
      class="sm:col-span-2"
    >
      <UTextarea
        v-model="form.descripcion"
        placeholder="Descripción del tipo de préstamo"
        :rows="2"
        class="w-full"
      />
    </UFormField>

    <!-- Política de pago del tipo (cascada: usuario → tipo → global) -->
    <div class="sm:col-span-2 rounded-xl border border-primary-500/20 bg-primary-500/5 p-4 space-y-3">
      <div>
        <h4 class="font-semibold text-sm flex items-center gap-2">
          <UIcon
            name="i-lucide-hand-coins"
            class="w-4 h-4 text-primary"
          />
          Política de pago de este tipo
        </h4>
        <p class="text-xs text-gray-500">
          Aplica a los préstamos creados con este tipo cuando no tengas una política personalizada en tu configuración.
        </p>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <UFormField label="Al pagar solo el interés">
          <USelect
            v-model="form.comportamiento"
            :items="OPCIONES_COMPORTAMIENTO"
            option-value="value"
            option-label="label"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Prioridad del pago">
          <USelect
            v-model="form.prioridad"
            :items="OPCIONES_PRIORIDAD_TIPO"
            option-value="value"
            option-label="label"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Generación de mora">
          <USelect
            v-model="form.base_mora"
            :items="OPCIONES_BASE_MORA_TIPO"
            option-value="value"
            option-label="label"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Pago multi-cuota">
          <USelect
            v-model="form.multi_cuota"
            :items="[{ label: 'Una cuota por pago (manual)', value: 'manual' }, { label: 'Derramar a las siguientes (FIFO)', value: 'fifo' }]"
            option-value="value"
            option-label="label"
            class="w-full"
          />
        </UFormField>
        <UFormField
          v-if="form.comportamiento === 'nueva_cuota'"
          label="Interés de la cuota nueva"
        >
          <USelect
            v-model="form.nueva_cuota_interes"
            :items="[
              { label: 'Solo capital', value: 'solo_capital' },
              { label: 'Capital + interés regular', value: 'capital_interes' },
              { label: 'Interés recalculado', value: 'interes_recalculado' },
              { label: 'Condiciones originales', value: 'condiciones_originales' }
            ]"
            option-value="value"
            option-label="label"
            class="w-full"
          />
        </UFormField>
      </div>
    </div>
  </form>
</template>
