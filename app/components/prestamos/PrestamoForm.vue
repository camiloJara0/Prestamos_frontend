<script setup lang="ts">
import { z } from 'zod'
import { calcularPrestamo, calcularCuotas } from '~/utils/calculadoraPrestamo'
import { createCliente } from '~/services/api/clientes'
import { createTipoPrestamo } from '~/services/api/tipo'
import type { Cliente, ClienteCreate } from '#shared/types/clientes'
import type { TipoPrestamo, TipoPrestamoCreate } from '#shared/types/tipo_prestamo'
import type { PrestamoCreate } from '#shared/types/prestamo'
import type { PoliticaPagoInteres } from '#shared/types/pago'
import { getConfiguracion } from '~/services/api/configuracion'

const props = withDefaults(defineProps<{
  clientes?: Cliente[]
  tiposPrestamo?: TipoPrestamo[]
  capitalDisponible?: number
}>(), {
  clientes: () => [],
  tiposPrestamo: () => [],
  capitalDisponible: 0
})

const emit = defineEmits<{
  guardar: [data: PrestamoCreate]
}>()

const toast = useToast()

const schema = z.object({
  cliente_id: z.number().positive('Selecciona un cliente'),
  tipo_prestamo_id: z.number().positive('Selecciona un tipo de préstamo'),
  fecha_prestamo: z.string().min(1, 'La fecha es requerida'),
  capital_prestado: z.number().positive('El capital debe ser mayor a 0'),
  porcentaje_interes: z.number().positive('El interés debe ser mayor a 0'),
  numero_cuotas: z.number().int().min(1, 'Debe haber al menos 1 cuota')
})

const form = reactive({
  cliente_id: 0 as number,
  tipo_prestamo_id: 0 as number,
  fecha_prestamo: hoyLocal(),
  capital_prestado: null as number | null,
  porcentaje_interes: null as number | null,
  numero_cuotas: null as number | null,
  aplicacion: null as string | null | undefined,
  dias_entre_cuotas: null as number | null,
  observaciones: ''
})

const errores = ref<Record<string, string>>({})
const busquedaCliente = ref('')
const clienteDropdownAbierto = ref(false)

// Catálogos ampliados con los registros creados desde el propio formulario
// (crear cliente / crear tipo de préstamo sin salir del paso).
// Declarados AQUÍ: tipoSeleccionado y su watch (sección de política) los
// leen en setup, antes de que un const posterior esté inicializado (TDZ).
const clientesNuevos = ref<Cliente[]>([])
const tiposNuevos = ref<TipoPrestamo[]>([])

const todosClientes = computed(() => [...props.clientes, ...clientesNuevos.value])
const todosTipos = computed(() => [...props.tiposPrestamo, ...tiposNuevos.value])

// --- Condiciones específicas del préstamo (T2.4) ---
// Excepciones voluntarias de política, prellenadas desde la configuración
// global. Lo que se cambie se congela en el snapshot del préstamo.
const POLITICA_DEFAULT_FE: Pick<PoliticaPagoInteres, 'comportamiento' | 'prioridad' | 'base_mora' | 'nueva_cuota_interes' | 'extension_periodos'> = {
  comportamiento: 'mantener_parcial',
  prioridad: 'mora_interes_capital',
  base_mora: 'sobre_cuota',
  nueva_cuota_interes: 'condiciones_originales',
  extension_periodos: 1
}

const ETIQUETAS_COMPORAMIENTO: Record<string, string> = {
  mantener_parcial: 'Cuota parcial (sin cambios)',
  trasladar_capital: 'Capital a la siguiente cuota',
  reamortizar: 'Reamortizar cuotas restantes',
  nueva_cuota: 'Cuota nueva al final',
  extender_plazo: 'Prórroga de plazo',
  solo_interes: 'Solo registrar el pago'
}

const OPCIONES_COMPORAMIENTO = Object.entries(ETIQUETAS_COMPORAMIENTO)
  .map(([value, label]) => ({ value, label }))

const OPCIONES_PRIORIDAD = [
  { value: 'mora_interes_capital', label: 'Mora → Interés → Capital' },
  { value: 'interes_mora_capital', label: 'Interés → Mora → Capital' },
  { value: 'capital_interes', label: 'Capital → Interés → Mora' },
  { value: 'personalizada', label: 'Personalizada (orden de la configuración)' }
]

const OPCIONES_BASE_MORA = [
  { value: 'sobre_cuota', label: 'Sobre la cuota (histórico)' },
  { value: 'sobre_capital', label: 'Sobre el capital pendiente' },
  { value: 'sin_mora', label: 'Sin mora' }
]

const OPCIONES_VARIANTE = [
  { value: 'solo_capital', label: 'Solo capital (sin interés)' },
  { value: 'capital_interes', label: 'Capital + interés regular' },
  { value: 'interes_recalculado', label: 'Interés recalculado' },
  { value: 'condiciones_originales', label: 'Condiciones originales' }
]

const politicaGlobal = ref<PoliticaPagoInteres | null>(null)
const condAbierta = ref(false)
const politicaForm = reactive({
  comportamiento: POLITICA_DEFAULT_FE.comportamiento,
  prioridad: POLITICA_DEFAULT_FE.prioridad,
  base_mora: POLITICA_DEFAULT_FE.base_mora,
  nueva_cuota_interes: POLITICA_DEFAULT_FE.nueva_cuota_interes,
  extension_periodos: POLITICA_DEFAULT_FE.extension_periodos
})

// Base de comparación: la config guardada (panel del prestamista) o los
// defaults. Aunque la carga falle (API sin la clave), el dirty detection
// compara contra los DEFAULTS y las condiciones específicas SE ENVÍAN
// (corrección del bug "al cambiar configuración desde el form no se guarda").
const politicaBase = computed(() => politicaGlobal.value ?? POLITICA_DEFAULT_FE)

const tipoSeleccionado = computed(() =>
  todosTipos.value.find(t => t.id === form.tipo_prestamo_id)
)

// Política del TIPO DE PRÉSTAMO seleccionado (cascada usuario → tipo → global).
const tipoConPolitica = computed<Partial<PoliticaPagoInteres> | null>(() => {
  const t = tipoSeleccionado.value
  if (!t) return null
  const parse = (s?: string | null): Partial<PoliticaPagoInteres> | null => {
    if (!s) return null
    try {
      const d = JSON.parse(s)
      return d && typeof d === 'object' ? d : null
    } catch { return null }
  }
  const combinada = { ...(parse(t.politica_pago) ?? {}), ...(parse(t.configuracion_pago) ?? {}) }
  return Object.keys(combinada).length ? combinada : null
})

const condPersonalizada = computed(() => {
  const base = politicaBase.value
  return (
    politicaForm.comportamiento !== base.comportamiento
    || politicaForm.prioridad !== base.prioridad
    || politicaForm.base_mora !== base.base_mora
    || politicaForm.nueva_cuota_interes !== base.nueva_cuota_interes
    || politicaForm.extension_periodos !== base.extension_periodos
  )
})

function llenarDesdeBase() {
  llenarPolitica(politicaBase.value)
  if (tipoConPolitica.value) {
    llenarPolitica({ ...politicaBase.value, ...tipoConPolitica.value })
  }
}

// Al cambiar el tipo de préstamo, el prefill sigue la política del tipo
// (si el usuario ya personalizó a mano, no se pisa su elección).
watch(tipoSeleccionado, () => {
  if (!condPersonalizada.value) llenarDesdeBase()
})

function llenarPolitica(p: Partial<PoliticaPagoInteres>) {
  politicaForm.comportamiento = p.comportamiento ?? POLITICA_DEFAULT_FE.comportamiento
  politicaForm.prioridad = p.prioridad ?? POLITICA_DEFAULT_FE.prioridad
  politicaForm.base_mora = p.base_mora ?? POLITICA_DEFAULT_FE.base_mora
  politicaForm.nueva_cuota_interes = p.nueva_cuota_interes ?? POLITICA_DEFAULT_FE.nueva_cuota_interes
  politicaForm.extension_periodos = p.extension_periodos ?? POLITICA_DEFAULT_FE.extension_periodos
}

async function cargarPolitica() {
  try {
    const cfg = await getConfiguracion('politica_pago_interes')
    const datos = JSON.parse(cfg.valor) as Partial<PoliticaPagoInteres>
    politicaGlobal.value = { ...POLITICA_DEFAULT_FE, ...datos } as PoliticaPagoInteres
    llenarDesdeBase()
  } catch {
    // Sin configuración accesible: el backend resolverá los defaults.
    politicaGlobal.value = null
    llenarDesdeBase()
  }
}
cargarPolitica()

function restaurarGlobal() {
  if (politicaGlobal.value) llenarPolitica(politicaGlobal.value)
}

function politicaEspecifica(): PrestamoCreate['politica_especifica'] {
  if (!condPersonalizada.value) return null
  return {
    pagos: {
      comportamiento: politicaForm.comportamiento as PoliticaPagoInteres['comportamiento'],
      prioridad: politicaForm.prioridad as PoliticaPagoInteres['prioridad'],
      base_mora: politicaForm.base_mora as PoliticaPagoInteres['base_mora'],
      nueva_cuota_interes: politicaForm.nueva_cuota_interes as PoliticaPagoInteres['nueva_cuota_interes'],
      extension_periodos: Number(politicaForm.extension_periodos) || 1
    }
  }
}

const clientesFiltrados = computed(() => {
  const t = busquedaCliente.value.trim().toLowerCase()
  if (!t) return todosClientes.value
  return todosClientes.value.filter(c =>
    c.nombre.toLowerCase().includes(t) || c.cedula.toLowerCase().includes(t)
  )
})

const listTiposPrestamo = computed(() =>
  todosTipos.value
    .filter(t => t.estado === 'activo')
    .map(t => ({ label: t.nombre, value: t.id }))
)

const capitalInsuficiente = computed(() =>
  (form.capital_prestado ?? 0) > props.capitalDisponible
)

const calculo = computed(() => {
  if (!form.capital_prestado || !form.porcentaje_interes || !form.numero_cuotas) return null
  if (form.capital_prestado <= 0 || form.porcentaje_interes <= 0 || form.numero_cuotas < 1) return null
  return calcularPrestamo({
    capital_prestado: form.capital_prestado,
    porcentaje_interes: form.porcentaje_interes,
    numero_cuotas: form.numero_cuotas,
    aplicacion: form.aplicacion,
    dias_entre_cuotas: form.dias_entre_cuotas
  })
})

const cuotasPreview = computed(() => {
  if (!calculo.value || !form.fecha_prestamo) return []
  const tipo = tipoSeleccionado.value
  return calcularCuotas({
    capital_prestado: form.capital_prestado as number,
    interes_total: calculo.value.interes_total,
    numero_cuotas: form.numero_cuotas as number,
    fecha_prestamo: form.fecha_prestamo,
    intervalo_pago: tipo?.intervalo_pago,
    intervalo_dias: tipo?.intervalo_dias != null ? Number(tipo.intervalo_dias) : null,
    dias_cobro: tipo?.dias_cobro ?? null
  })
})

const capitalInput = computed({
  get: () => form.capital_prestado != null ? String(form.capital_prestado) : '',
  set: (v) => {
    form.capital_prestado = v === '' ? null : Number(v)
  }
})

const interesInput = computed({
  get: () => form.porcentaje_interes != null ? String(form.porcentaje_interes) : '',
  set: (v) => {
    form.porcentaje_interes = v === '' ? null : Number(v)
  }
})

const cuotasInput = computed({
  get: () => form.numero_cuotas != null ? String(form.numero_cuotas) : '',
  set: (v) => {
    form.numero_cuotas = v === '' ? null : Number(v)
  }
})

watch(() => form.tipo_prestamo_id, (id) => {
  const tipo = todosTipos.value.find(t => t.id === id)
  if (tipo?.interes_mensual != null) {
    form.porcentaje_interes = tipo.interes_mensual
    form.aplicacion = tipo.aplicacion_interes
    form.dias_entre_cuotas = promedioDiasCobro(
      tipo.intervalo_pago,
      tipo.intervalo_dias != null ? Number(tipo.intervalo_dias) : null,
      tipo.dias_cobro
    )
  }
  if (tipo?.max_cuotas != null) {
    form.numero_cuotas = tipo.max_cuotas
  }
})

function seleccionarCliente(cliente: Cliente) {
  form.cliente_id = cliente.id
  busquedaCliente.value = cliente.nombre
  clienteDropdownAbierto.value = false
}

// --- Crear cliente desde el propio formulario ---
const modalClienteAbierto = ref(false)
const guardandoCliente = ref(false)
const erroresCliente = ref<Record<string, string>>({})
const clienteFormRef = ref<{ submit: () => void } | null>(null)

function abrirModalCliente() {
  clienteDropdownAbierto.value = false
  erroresCliente.value = {}
  modalClienteAbierto.value = true
}

async function guardarClienteNuevo(data: ClienteCreate) {
  guardandoCliente.value = true
  try {
    const cliente = await createCliente(data)
    clientesNuevos.value = [...clientesNuevos.value, cliente]
    seleccionarCliente(cliente)
    modalClienteAbierto.value = false
    toast.add({ title: `Cliente "${cliente.nombre}" creado`, color: 'success' })
  } catch (e) {
    const err = e as { detail?: string, field?: string }
    const detalle = err.detail ?? 'No se pudo crear el cliente'
    if (err.field) {
      erroresCliente.value = { [err.field]: detalle }
    }
    toast.add({ title: detalle, color: 'error' })
  } finally {
    guardandoCliente.value = false
  }
}

// --- Crear tipo de préstamo desde el propio formulario ---
const modalTipoAbierto = ref(false)
const guardandoTipo = ref(false)
const tipoFormRef = ref<{ submit: () => void } | null>(null)

function abrirModalTipo() {
  modalTipoAbierto.value = true
}

async function guardarTipoNuevo(data: TipoPrestamoCreate) {
  guardandoTipo.value = true
  try {
    const tipo = await createTipoPrestamo(data)
    tiposNuevos.value = [...tiposNuevos.value, tipo]
    form.tipo_prestamo_id = tipo.id
    modalTipoAbierto.value = false
    toast.add({ title: `Tipo de préstamo "${tipo.nombre}" creado`, color: 'success' })
  } catch (e) {
    const detalle = (e as { detail?: string }).detail ?? 'No se pudo crear el tipo de préstamo'
    toast.add({ title: detalle, color: 'error' })
  } finally {
    guardandoTipo.value = false
  }
}

function validar() {
  const resultado = schema.safeParse({
    ...form,
    capital_prestado: form.capital_prestado ?? undefined,
    porcentaje_interes: form.porcentaje_interes ?? undefined,
    numero_cuotas: form.numero_cuotas ?? undefined
  })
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

function submit() {
  if (!validar() || capitalInsuficiente.value) return
  emit('guardar', {
    cliente_id: form.cliente_id,
    tipo_prestamo_id: form.tipo_prestamo_id,
    fecha_prestamo: form.fecha_prestamo,
    capital_prestado: Number(form.capital_prestado),
    porcentaje_interes: Number(form.porcentaje_interes),
    numero_cuotas: Number(form.numero_cuotas),
    observaciones: form.observaciones || null,
    politica_especifica: politicaEspecifica()
  })
}

defineExpose({ submit, validar, form })
</script>

<template>
  <form class="space-y-6" @submit.prevent="submit">
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <UFormField label="Cliente *" :error="errores.cliente_id" class="sm:col-span-2">
        <div class="relative">
          <UInput :model-value="busquedaCliente" placeholder="Buscar por nombre o cédula" icon="i-lucide-user-search"
            class="w-full"
            @update:model-value="(v) => { busquedaCliente = v; form.cliente_id = 0; clienteDropdownAbierto = true }"
            @focus="clienteDropdownAbierto = true" />
          <div v-if="clienteDropdownAbierto"
            class="absolute z-10 w-full mt-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-60 overflow-y-auto">
            <button type="button"
              class="w-full text-left px-3 py-2 text-sm hover:bg-purple-50 dark:hover:bg-purple-950/30 flex items-center"
              @click="abrirModalCliente">
              <span class="text-xs text-gray-400">
                <UIcon name="i-lucide-plus" />
              </span>
              <span class="font-medium ml-2">Crear Nuevo</span>
            </button>
            <button v-for="cliente in clientesFiltrados" :key="cliente.id" type="button"
              class="w-full text-left px-3 py-2 text-sm hover:bg-purple-50 dark:hover:bg-purple-950/30"
              @click="seleccionarCliente(cliente)">
              <span class="font-medium">{{ cliente.nombre }}</span>
              <span class="text-xs text-gray-400 ml-2">{{ cliente.cedula }}</span>
            </button>
            <p v-if="!clientesFiltrados.length" class="px-3 py-2 text-sm text-gray-400">
              Sin resultados
            </p>
          </div>
        </div>
      </UFormField>

      <UFormField label="Tipo de préstamo *" :error="errores.tipo_prestamo_id">
        <div class="flex gap-2 w-full">
          <USelect v-model="form.tipo_prestamo_id" :items="listTiposPrestamo" placeholder="Selecciona un tipo"
            class="w-full" />
          <UButton type="button" color="neutral" variant="subtle" icon="i-lucide-plus" title="Crear tipo de préstamo"
            @click="abrirModalTipo" />
        </div>
      </UFormField>

      <UFormField label="Fecha del préstamo *">
        <UInput v-model="form.fecha_prestamo" type="date" class="w-full" />
      </UFormField>

      <UFormField label="Capital a prestar *"
        :error="errores.capital_prestado || (capitalInsuficiente ? 'El capital supera el disponible' : '')">
        <UInput v-model="capitalInput" type="number" min="0" step="0.01" placeholder="Ej: 1000000" class="w-full" />
      </UFormField>

      <UFormField label="Interés mensual (%) *" :error="errores.porcentaje_interes">
        <UInput v-model="interesInput" type="number" min="0" step="0.01" placeholder="Ej: 2.5" class="w-full" />
      </UFormField>

      <UFormField label="Número de cuotas *" :error="errores.numero_cuotas">
        <UInput v-model="cuotasInput" type="number" min="1" step="1" placeholder="Ej: 12" class="w-full" />
      </UFormField>

      <UFormField label="Observaciones">
        <UInput v-model="form.observaciones" placeholder="Opcional" class="w-full" />
      </UFormField>
    </div>

    <UAlert v-if="capitalInsuficiente" color="error" title="Capital insuficiente"
      :description="`El capital disponible es ${formatoMoneda(capitalDisponible)}. Reduce el monto del préstamo.`" />

    <div v-if="calculo" class="rounded-xl border border-primary-500/20 p-4 bg-primary-500/5">
      <h4 class="font-semibold text-sm mb-3 flex items-center gap-2">
        Resumen del préstamo
        <UBadge v-if="tipoSeleccionado" color="info" variant="subtle" size="sm">
          Cobro {{ etiquetaFrecuencia(tipoSeleccionado.intervalo_pago, tipoSeleccionado.intervalo_dias != null ? Number(tipoSeleccionado.intervalo_dias) : null, tipoSeleccionado.dias_cobro).toLowerCase() }}
        </UBadge>
      </h4>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
        <div>
          <p class="text-xs text-gray-500">
            Interés total
          </p>
          <p class="font-semibold">
            {{ formatoMoneda(calculo.interes_total) }}
          </p>
        </div>
        <div>
          <p class="text-xs text-gray-500">
            Monto total
          </p>
          <p class="font-semibold">
            {{ formatoMoneda(calculo.monto_total) }}
          </p>
        </div>
        <div>
          <p class="text-xs text-gray-500">
            Valor cuota
          </p>
          <p class="font-semibold">
            {{ formatoMoneda(calculo.valor_cuota) }}
          </p>
        </div>
        <div>
          <p class="text-xs text-gray-500">
            Saldo inicial
          </p>
          <p class="font-semibold">
            {{ formatoMoneda(calculo.saldo_pendiente) }}
          </p>
        </div>
      </div>

      <div v-if="cuotasPreview.length" class="mt-4">
        <p class="text-xs text-gray-500 mb-2">
          Primeras cuotas
        </p>
        <div class="space-y-1.5">
          <div v-for="cuota in cuotasPreview.slice(0, 5)" :key="cuota.numero_cuota"
            class="flex justify-between text-sm bg-white/50 dark:bg-white/5 rounded-md px-3 py-1.5">
            <span>Cuota {{ cuota.numero_cuota }} · vence {{ formatoFecha(cuota.fecha_vencimiento) }}</span>
            <span class="font-medium">{{ formatoMoneda(cuota.valor_cuota) }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Condiciones específicas (T2.4): excepciones de política congeladas -->
    <div v-if="calculo" class="rounded-xl border border-gray-200 dark:border-gray-700 p-4">
      <button type="button" class="w-full flex items-center justify-between gap-2" @click="condAbierta = !condAbierta">
        <span class="font-semibold text-sm flex items-center gap-2">
          <UIcon name="i-lucide-scroll-text" class="w-4 h-4 text-gray-500" />
          Condiciones específicas de este préstamo
        </span>
        <span class="flex items-center gap-2">
          <UBadge :color="condPersonalizada ? 'primary' : tipoConPolitica ? 'info' : 'neutral'" variant="subtle"
            size="xs">
            {{ condPersonalizada
              ? 'Personalizado en este préstamo'
              : tipoConPolitica
                ? 'Según el tipo de préstamo'
                : politicaGlobal
                  ? 'Usando tu configuración global'
                  : 'Valores recomendados' }}
          </UBadge>
          <UIcon :name="condAbierta ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'" class="w-4 h-4 text-gray-400" />
        </span>
      </button>

      <div v-if="condAbierta" class="mt-4 space-y-3">
        <UFormField label="Al pagar solo el interés" description="Qué ocurre con el capital pendiente de la cuota.">
          <USelect v-model="politicaForm.comportamiento" :items="OPCIONES_COMPORAMIENTO" option-value="value"
            option-label="label" class="w-full" />
        </UFormField>
        <p class="text-xs text-gray-500 -mt-1">
          {{ ETIQUETAS_COMPORAMIENTO[politicaForm.comportamiento] }}
        </p>

        <UFormField label="Prioridad del pago" description="Orden en el que el pago cubre mora, interés y capital.">
          <USelect v-model="politicaForm.prioridad" :items="OPCIONES_PRIORIDAD" option-value="value"
            option-label="label" class="w-full" />
        </UFormField>

        <UFormField label="Generación de mora" description="Base sobre la que se calcula la mora de cuotas vencidas.">
          <USelect v-model="politicaForm.base_mora" :items="OPCIONES_BASE_MORA" option-value="value"
            option-label="label" class="w-full" />
        </UFormField>

        <UFormField v-if="politicaForm.comportamiento === 'extender_plazo'" label="Períodos de prórroga">
          <UInput v-model.number="politicaForm.extension_periodos" type="number" :min="1" :max="120" :step="1"
            class="w-full" />
        </UFormField>

        <UFormField v-if="politicaForm.comportamiento === 'nueva_cuota'" label="Interés de la cuota nueva">
          <USelect v-model="politicaForm.nueva_cuota_interes" :items="OPCIONES_VARIANTE" option-value="value"
            option-label="label" class="w-full" />
        </UFormField>

        <UButton v-if="condPersonalizada" label="Restaurar valores globales" color="neutral" variant="ghost" size="xs"
          icon="i-lucide-undo-2" @click="restaurarGlobal" />
      </div>
    </div>
  </form>

  <UModal v-model:open="modalClienteAbierto" title="Crear cliente"
    description="Registra el cliente y selecciónalo en el préstamo.">
    <template #body>
      <ClientesClienteForm ref="clienteFormRef" :error-campo="erroresCliente" @guardar="guardarClienteNuevo" />
    </template>
    <template #footer>
      <div class="flex justify-end gap-2 w-full">
        <UButton color="neutral" variant="soft" label="Cancelar" @click="() => { modalClienteAbierto = false }" />
        <UButton color="primary" label="Guardar cliente" :loading="guardandoCliente"
          @click="clienteFormRef?.submit()" />
      </div>
    </template>
  </UModal>

  <UModal v-model:open="modalTipoAbierto" title="Crear tipo de préstamo"
    description="Define el plan y selecciónalo en el préstamo.">
    <template #body>
      <TiposTipoPrestamoForm ref="tipoFormRef" @guardar="guardarTipoNuevo" />
    </template>
    <template #footer>
      <div class="flex justify-end gap-2 w-full">
        <UButton color="neutral" variant="soft" label="Cancelar" @click="() => { modalTipoAbierto = false }" />
        <UButton color="primary" label="Guardar tipo" :loading="guardandoTipo" @click="tipoFormRef?.submit()" />
      </div>
    </template>
  </UModal>
</template>
