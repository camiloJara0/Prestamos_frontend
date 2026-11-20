<script setup lang="ts">
import type { ApiError } from '#shared/types/api'
import type { PlanPublico, Simulacion } from '#shared/types/solicitud'
import { simularPrestamo } from '~/services/api/solicitud_publica'

const props = defineProps<{ plan: PlanPublico | null }>()

const capital = defineModel<number>('capital', { default: 1_000_000 })
const cuotas = defineModel<number>('cuotas', { default: 6 })

const formateo = useFormatters()

const simulacion = ref<Simulacion | null>(null)
const cargando = ref(false)
const errorSim = ref<string | null>(null)
let temporizador: ReturnType<typeof setTimeout> | null = null

async function calcular() {
  if (!props.plan || capital.value <= 0 || cuotas.value < 1) return
  cargando.value = true
  try {
    simulacion.value = await simularPrestamo({
      tipo_id: props.plan.id,
      capital: capital.value,
      cuotas: cuotas.value
    })
    errorSim.value = null
  } catch (e) {
    errorSim.value = (e as ApiError).detail
  } finally {
    cargando.value = false
  }
}

function programar() {
  if (temporizador) clearTimeout(temporizador)
  temporizador = setTimeout(calcular, 400)
}

watch([capital, cuotas, () => props.plan?.id], () => {
  if (props.plan && cuotas.value > props.plan.max_cuotas) {
    cuotas.value = props.plan.max_cuotas
  }
  programar()
})

onMounted(programar)

const filasCalendario = computed(() => (simulacion.value?.calendario ?? []).map(f => ({
  numero: `Cuota ${f.numero_cuota}`,
  fecha: formateo.formatoFecha(f.fecha_vencimiento),
  valor: formateo.formatoMoneda(f.valor_cuota)
})))
</script>

<template>
  <div class="rounded-2xl border border-white/10 bg-white/3 p-5 space-y-5 sm:p-6">
    <div class="grid gap-4 sm:grid-cols-2">
      <UFormField
        label="Monto a solicitar"
        class="text-white"
      >
        <UInput
          v-model.number="capital"
          type="number"
          :min="1000"
          :step="50000"
          size="lg"
          class="w-full dark"
        />
      </UFormField>
      <UFormField
        label="Número de cuotas"
        :hint="plan ? `Máximo ${plan.max_cuotas}` : undefined"
        class="text-white"
      >
        <UInput
          v-model.number="cuotas"
          type="number"
          :min="1"
          :max="plan?.max_cuotas ?? 120"
          size="lg"
          class="w-full dark"
        />
      </UFormField>
    </div>

    <UAlert
      v-if="errorSim"
      icon="i-lucide-alert-triangle"
      color="error"
      :title="errorSim"
    />

    <template v-if="simulacion">
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-xl border border-violet-400/20 bg-violet-500/10 p-3.5">
          <p class="text-xs text-white/50">
            Valor por cuota
          </p>
          <p class="mt-0.5 font-display text-lg font-bold text-white">
            {{ formateo.formatoMoneda(simulacion.valor_cuota) }}
          </p>
        </div>
        <div class="rounded-xl border border-white/8 bg-white/4 p-3.5">
          <p class="text-xs text-white/50">
            Interés total
          </p>
          <p class="mt-0.5 font-display text-lg font-bold text-white">
            {{ formateo.formatoMoneda(simulacion.interes_total) }}
          </p>
        </div>
        <div class="rounded-xl border border-white/8 bg-white/4 p-3.5">
          <p class="text-xs text-white/50">
            Monto total a pagar
          </p>
          <p class="mt-0.5 font-display text-lg font-bold text-white">
            {{ formateo.formatoMoneda(simulacion.monto_total) }}
          </p>
        </div>
        <div class="rounded-xl border border-white/8 bg-white/4 p-3.5">
          <p class="text-xs text-white/50">
            Primera cuota
          </p>
          <p class="mt-0.5 font-display text-lg font-bold text-white">
            {{ formateo.formatoFecha(simulacion.fecha_primera_cuota) }}
          </p>
        </div>
      </div>

      <p class="text-xs leading-relaxed text-white/50">
        Plan {{ simulacion.tipo_nombre }} con interés del {{ simulacion.porcentaje_interes }}% por cuota,
        pagos {{ simulacion.frecuencia }}. Cálculo idéntico a un préstamo real.
      </p>

      <div
        v-if="filasCalendario.length"
        class="max-h-56 overflow-auto rounded-xl border border-white/10"
      >
        <UiResponsiveTable
          class="dark text-white!"
          :data="filasCalendario"
          :columns="[
            { accessorKey: 'numero', header: 'Cuota' },
            { accessorKey: 'fecha', header: 'Vence' },
            { accessorKey: 'valor', header: 'Valor' }
          ]"
        />
      </div>
    </template>

    <div
      v-else-if="cargando"
      class="space-y-2"
    >
      <USkeleton class="h-12 rounded-xl bg-white/5" />
      <USkeleton class="h-12 rounded-xl bg-white/5" />
    </div>
  </div>
</template>
