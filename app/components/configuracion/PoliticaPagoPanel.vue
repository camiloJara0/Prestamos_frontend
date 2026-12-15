<script setup lang="ts">
import type { PoliticaPagoInteres } from '#shared/types/pago'
import { getConfiguracion, actualizarConfiguracion } from '~/services/api/configuracion'

const toast = useToast()

const CLAVE = 'politica_pago_interes'

const OPCIONES_COMPORTAMIENTO = [
  { label: 'Cuota parcial (sin cambios)', value: 'mantener_parcial', descripcion: 'El capital programado queda pendiente en la misma cuota.' },
  { label: 'Trasladar capital', value: 'trasladar_capital', descripcion: 'El capital pendiente se suma a la siguiente cuota.' },
  { label: 'Reamortizar', value: 'reamortizar', descripcion: 'El capital se redistribuye entre las cuotas restantes.' },
  { label: 'Cuota nueva al final', value: 'nueva_cuota', descripcion: 'Se crea una cuota nueva al final del cronograma.' },
  { label: 'Extender plazo', value: 'extender_plazo', descripcion: 'Los vencimientos se mueven hacia adelante (prórroga).' },
  { label: 'Solo registrar', value: 'solo_interes', descripcion: 'Solo se registra el pago; nada cambia automáticamente.' }
]

const OPCIONES_PRIORIDAD = [
  { label: 'Mora → Interés → Capital', value: 'mora_interes_capital', descripcion: 'Prioriza la mora y el interés antes de amortizar capital.' },
  { label: 'Interés → Mora → Capital', value: 'interes_mora_capital' },
  { label: 'Capital → Interés → Mora', value: 'capital_interes' },
  { label: 'Personalizada', value: 'personalizada' }
]

const OPCIONES_BASE_MORA = [
  { label: 'Sobre la cuota (histórico)', value: 'sobre_cuota', descripcion: 'La mora diaria se calcula sobre el valor total de la cuota.' },
  { label: 'Sobre el capital pendiente', value: 'sobre_capital', descripcion: 'La mora se calcula solo sobre el capital que falta por pagar.' },
  { label: 'Sin mora', value: 'sin_mora', descripcion: 'No se genera mora en ningún caso.' }
]

const OPCIONES_VARIANTE = [
  { label: 'Solo capital (sin interés)', value: 'solo_capital' },
  { label: 'Capital + interés regular', value: 'capital_interes' },
  { label: 'Interés recalculado', value: 'interes_recalculado', descripcion: 'Interés sobre el capital trasladado a la tasa del préstamo.' },
  { label: 'Condiciones originales', value: 'condiciones_originales' }
]

const OPCIONES_COMPONENTE = [
  { label: 'Mora', value: 'mora' },
  { label: 'Interés', value: 'interes' },
  { label: 'Capital', value: 'capital' }
]

const loading = ref(false)
const guardando = ref(false)
const error = ref<string | null>(null)
const existe = ref(true)
const justificacion = ref('')

const comportamiento = ref<string>('mantener_parcial')
const prioridad = ref<string>('mora_interes_capital')
const baseMora = ref<string>('sobre_cuota')
const nuevaCuotaInteres = ref<string>('solo_capital')
const extensionPeriodos = ref<number>(1)
const orden = ref<string[]>(['mora', 'interes', 'capital'])

function desdePolitica(p: Partial<PoliticaPagoInteres> | null) {
  comportamiento.value = p?.comportamiento ?? 'mantener_parcial'
  prioridad.value = p?.prioridad ?? 'mora_interes_capital'
  baseMora.value = p?.base_mora ?? 'sobre_cuota'
  nuevaCuotaInteres.value = p?.nueva_cuota_interes ?? 'condiciones_originales'
  extensionPeriodos.value = p?.extension_periodos ?? 1
  orden.value = [...(p?.orden_personalizado ?? ['mora', 'interes', 'capital'])]
}

async function cargar() {
  loading.value = true
  error.value = null
  try {
    const config = await getConfiguracion(CLAVE)
    existe.value = true
    let datos: Partial<PoliticaPagoInteres> | null = null
    try {
      datos = JSON.parse(config.valor)
    } catch {
      datos = null
    }
    desdePolitica(datos)
  } catch {
    existe.value = false
    error.value = 'No se pudo cargar la política de pago.'
  } finally {
    loading.value = false
  }
}
cargar()

function validarOrdenPersonalizada(): string | null {
  const unicos = new Set(orden.value)
  return unicos.size === 3 ? null : 'Los tres componentes deben ser distintos'
}

function construirJson(): string {
  return JSON.stringify({
    comportamiento: comportamiento.value,
    prioridad: prioridad.value,
    base_mora: baseMora.value,
    nueva_cuota_interes: nuevaCuotaInteres.value,
    extension_periodos: Math.max(1, Math.round(extensionPeriodos.value || 1)),
    orden_personalizado: orden.value
  })
}

async function guardar() {
  if (prioridad.value === 'personalizada') {
    const problema = validarOrdenPersonalizada()
    if (problema) {
      toast.add({ title: problema, color: 'error' })
      return
    }
  }
  if (!justificacion.value.trim()) {
    toast.add({ title: 'Describe brevemente el motivo del cambio', color: 'error' })
    return
  }
  guardando.value = true
  try {
    await actualizarConfiguracion(CLAVE, construirJson(), justificacion.value.trim())
    justificacion.value = ''
    toast.add({ title: 'Política de pago guardada correctamente', color: 'success' })
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'No se pudo guardar la política', color: 'error' })
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <UAlert
      icon="i-lucide-scroll-text"
      color="info"
      title="Política de pago parcial de intereses"
      description="Define qué ocurre cuando un pago cubre únicamente el interés de una cuota. La política se congela en cada préstamo al desembolsarlo: los cambios solo aplican a préstamos nuevos."
    />

    <UAlert
      v-if="error"
      icon="i-lucide-alert-triangle"
      color="error"
      :title="error"
      :actions="[{ label: 'Reintentar', color: 'primary', variant: 'outline', onClick: cargar }]"
    />

    <USkeleton
      v-if="loading"
      class="h-64 rounded-xl"
    />

    <div
      v-else
      class="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start"
    >
      <UCard>
        <template #header>
          <div class="flex items-center gap-2">
            <UIcon
              name="i-lucide-hand-coins"
              class="text-primary size-5"
            />
            <div>
              <h3 class="font-bold">
                Comportamiento
              </h3>
              <p class="text-xs text-gray-500">
                Qué pasa con el capital pendiente cuando se paga solo el interés.
              </p>
            </div>
          </div>
        </template>

        <div class="space-y-4">
          <UFormField
            label="Opción"
            description="Aplica cuando el pago cubre todo el interés pendiente y no amortiza capital."
          >
            <USelect
              v-model="comportamiento"
              :items="OPCIONES_COMPORTAMIENTO"
              option-value="value"
              option-label="label"
              class="w-full"
            />
          </UFormField>

          <template
            v-for="op in OPCIONES_COMPORTAMIENTO"
            :key="op.value"
          >
            <p
              v-if="op.value === comportamiento && op.descripcion"
              class="text-xs text-gray-500 -mt-2"
            >
              {{ op.descripcion }}
            </p>
          </template>

          <UFormField
            v-if="comportamiento === 'extender_plazo'"
            label="Períodos de prórroga"
            description="Cuántos períodos se mueve el vencimiento (según la frecuencia del préstamo)."
          >
            <UInput
              v-model.number="extensionPeriodos"
              type="number"
              :min="1"
              :max="120"
              :step="1"
              class="w-full"
            />
          </UFormField>

          <UFormField
            v-if="comportamiento === 'nueva_cuota'"
            label="Interés de la cuota nueva"
            description="Cómo se calcula el interés de la cuota generada."
          >
            <USelect
              v-model="nuevaCuotaInteres"
              :items="OPCIONES_VARIANTE"
              option-value="value"
              option-label="label"
              class="w-full"
            />
          </UFormField>
        </div>
      </UCard>

      <UCard>
        <template #header>
          <div class="flex items-center gap-2">
            <UIcon
              name="i-lucide-layers"
              class="text-primary size-5"
            />
            <div>
              <h3 class="font-bold">
                Prioridad del pago y mora
              </h3>
              <p class="text-xs text-gray-500">
                Cómo se reparte un pago y sobre qué se genera la mora.
              </p>
            </div>
          </div>
        </template>

        <div class="space-y-4">
          <UFormField
            label="Prioridad de aplicación"
            description="Orden en el que el pago cubre mora, interés y capital."
          >
            <USelect
              v-model="prioridad"
              :items="OPCIONES_PRIORIDAD"
              option-value="value"
              option-label="label"
              class="w-full"
            />
          </UFormField>

          <div
            v-if="prioridad === 'personalizada'"
            class="grid grid-cols-3 gap-2"
          >
            <UFormField label="1º componente">
              <USelect
                v-model="orden[0]"
                :items="OPCIONES_COMPONENTE"
                option-value="value"
                option-label="label"
                class="w-full"
              />
            </UFormField>
            <UFormField label="2º componente">
              <USelect
                v-model="orden[1]"
                :items="OPCIONES_COMPONENTE"
                option-value="value"
                option-label="label"
                class="w-full"
              />
            </UFormField>
            <UFormField label="3º componente">
              <USelect
                v-model="orden[2]"
                :items="OPCIONES_COMPONENTE"
                option-value="value"
                option-label="label"
                class="w-full"
              />
            </UFormField>
          </div>

          <UFormField
            label="Generación de mora"
            description="Base sobre la que se calcula la mora de cuotas vencidas."
          >
            <USelect
              v-model="baseMora"
              :items="OPCIONES_BASE_MORA"
              option-value="value"
              option-label="label"
              class="w-full"
            />
          </UFormField>
        </div>
      </UCard>
    </div>

    <UCard v-if="existe">
      <template #footer>
        <div class="space-y-3">
          <UFormField
            label="Justificación del cambio"
            description="Queda registrada en el historial de políticas junto con el valor anterior."
          >
            <UInput
              v-model="justificacion"
              placeholder="Ej: ahora cobramos mora solo sobre el capital pendiente"
              class="w-full"
            />
          </UFormField>
          <div class="flex justify-end">
            <UButton
              color="primary"
              icon="i-lucide-save"
              :loading="guardando"
              @click="guardar"
            >
              Guardar política
            </UButton>
          </div>
        </div>
      </template>
    </UCard>
  </div>
</template>
