<script setup lang="ts">
import type {
  ColumnasOut,
  EntidadImportacion,
  ImportacionResultado,
  MapeoCatalogos,
  MapeoColumnas
} from '#shared/types/importacion'
import type { TipoPrestamo } from '#shared/types/tipo_prestamo'
import type { TipoPago } from '#shared/types/tipo_pago'
import type { Prestamo } from '#shared/types/prestamo'
import ConfirmDialog from '~/components/ui/ConfirmDialog.vue'
import {
  getColumnasImportacion,
  previsualizarImportacion,
  ejecutarImportacion
} from '~/services/api/importacion'
import { getTiposPrestamo, getTiposPago } from '~/services/api/tipo'
import { getPrestamos } from '~/services/api/prestamo'

const props = defineProps<{
  open: boolean
  entidad: EntidadImportacion
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  'importado': []
}>()

const toast = useToast()

type Paso = 1 | 2 | 3 | 4
const paso = ref<Paso>(1)
const archivo = ref<File | null>(null)
const columnasInfo = ref<ColumnasOut | null>(null)
const cargando = ref(false)
const previsualizando = ref(false)
const ejecutando = ref(false)
const resultado = ref<ImportacionResultado | null>(null)

const CAMPOS: Record<EntidadImportacion, { campo: string, etiqueta: string, requerido: boolean, catalogo?: boolean }[]> = {
  clientes: [
    { campo: 'documento', etiqueta: 'Documento', requerido: true },
    { campo: 'nombre', etiqueta: 'Nombre', requerido: true },
    { campo: 'telefono', etiqueta: 'Teléfono', requerido: false },
    { campo: 'direccion', etiqueta: 'Dirección', requerido: false },
    { campo: 'correo', etiqueta: 'Correo', requerido: false }
  ],
  prestamos: [
    { campo: 'cliente', etiqueta: 'Cliente (documento)', requerido: true },
    { campo: 'valor_desembolsado', etiqueta: 'Valor desembolsado', requerido: true },
    { campo: 'fecha_desembolso', etiqueta: 'Fecha desembolso (dd/mm/aaaa)', requerido: true },
    { campo: 'tasa', etiqueta: 'Tasa (%)', requerido: true },
    { campo: 'plazo', etiqueta: 'Plazo (n° cuotas)', requerido: true },
    { campo: 'tipo_prestamo', etiqueta: 'Tipo de préstamo', requerido: true, catalogo: true }
  ],
  pagos: [
    { campo: 'prestamo', etiqueta: 'Número de préstamo', requerido: true, catalogo: true },
    { campo: 'fecha_pago', etiqueta: 'Fecha de pago (dd/mm/aaaa)', requerido: true },
    { campo: 'valor', etiqueta: 'Valor', requerido: true },
    { campo: 'medio_pago', etiqueta: 'Medio de pago', requerido: true, catalogo: true }
  ],
  cuotas: [
    { campo: 'prestamo', etiqueta: 'Número de préstamo', requerido: true, catalogo: true },
    { campo: 'numero_cuota', etiqueta: 'Número de cuota', requerido: true },
    { campo: 'fecha_vencimiento', etiqueta: 'Fecha vencimiento (dd/mm/aaaa)', requerido: true },
    { campo: 'valor', etiqueta: 'Valor', requerido: true }
  ]
}

const mapeo = ref<MapeoColumnas>({})
const homologaciones = ref<MapeoCatalogos>({})

const opcionesColumnas = computed(() =>
  (columnasInfo.value?.columnas ?? []).map(c => ({ label: c.nombre, value: c.nombre }))
)

const camposCatalogo = computed(() =>
  CAMPOS[props.entidad].filter(c => c.catalogo)
)

// Valores únicos de la columna mapeada a cada campo de catálogo
const valoresPorCampo = computed(() => {
  const salida: Record<string, string[]> = {}
  for (const campo of camposCatalogo.value) {
    const columna = mapeo.value[campo.campo]
    const col = columnasInfo.value?.columnas.find(c => c.nombre === columna)
    salida[campo.campo] = col?.valores_unicos ?? []
  }
  return salida
})

const TIPOS_PRESTAMO = ref<TipoPrestamo[]>([])
const TIPOS_PAGO = ref<TipoPago[]>([])
const PRESTAMOS = ref<Prestamo[]>([])

const opcionesCatalogo = computed<Record<string, { label: string, value: number }[]>>(() => ({
  tipo_prestamo: TIPOS_PRESTAMO.value.map(t => ({ label: t.nombre, value: t.id })),
  medio_pago: TIPOS_PAGO.value.map(t => ({ label: t.nombre, value: t.id })),
  prestamo: PRESTAMOS.value.map(p => ({
    label: `#${p.id} — ${p.estado} (${String(p.saldo_pendiente)})`,
    value: p.id
  }))
}))

const mapeoCompleto = computed(() =>
  CAMPOS[props.entidad].filter(c => c.requerido).every(c => !!mapeo.value[c.campo])
)

const homologacionCompleta = computed(() =>
  camposCatalogo.value.every(c =>
    (valoresPorCampo.value[c.campo] ?? []).every(v => !!homologaciones.value[c.campo]?.[v])
  )
)

function reset() {
  paso.value = 1
  archivo.value = null
  columnasInfo.value = null
  mapeo.value = {}
  homologaciones.value = {}
  resultado.value = null
}

watch(() => props.open, (val) => {
  if (val) reset()
})

async function seleccionarArchivo(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  if (file.size > 10 * 1024 * 1024) {
    toast.add({ title: 'El archivo supera 10 MB', color: 'error' })
    return
  }
  cargando.value = true
  try {
    archivo.value = file
    columnasInfo.value = await getColumnasImportacion(file)
    mapeo.value = {}
    // Auto-mapeo ingenuo: nombre de columna contiene el campo del sistema
    for (const campo of CAMPOS[props.entidad]) {
      const coincidencia = columnasInfo.value.columnas.find(c =>
        c.nombre.toLowerCase().includes(campo.campo.split('_')[0].toLowerCase())
      )
      if (coincidencia) mapeo.value[campo.campo] = coincidencia.nombre
    }
    paso.value = 2
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo leer el archivo', color: 'error' })
  } finally {
    cargando.value = false
  }
}

async function cargarCatalogos() {
  try {
    if (props.entidad === 'prestamos') {
      TIPOS_PRESTAMO.value = (await getTiposPrestamo({ page: 1, limit: 100 })).items
    } else if (props.entidad === 'pagos' || props.entidad === 'cuotas') {
      const [tipos, prestamos] = await Promise.all([
        getTiposPago({ page: 1, limit: 100 }),
        getPrestamos({ page: 1, limit: 500 })
      ])
      TIPOS_PAGO.value = tipos.items
      PRESTAMOS.value = prestamos.items
    }
  } catch {
    toast.add({ title: 'No se pudieron cargar los catálogos para homologar', color: 'error' })
  }
}

function irAPaso3() {
  if (!mapeoCompleto.value) return
  paso.value = 3
  cargarCatalogos()
}

function irAPaso4() {
  if (!homologacionCompleta.value) return
  paso.value = 4
  previsualizar()
}

async function previsualizar() {
  if (!archivo.value) return
  previsualizando.value = true
  try {
    resultado.value = await previsualizarImportacion(
      archivo.value, props.entidad, mapeo.value, homologaciones.value
    )
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo validar el archivo', color: 'error' })
  } finally {
    previsualizando.value = false
  }
}

const confirmarImportacion = ref(false)

async function importar() {
  if (!archivo.value) return
  ejecutando.value = true
  try {
    const res = await ejecutarImportacion(
      archivo.value, props.entidad, mapeo.value, homologaciones.value
    )
    resultado.value = res
    toast.add({
      title: 'Importación finalizada',
      description: res.mensaje ?? `${res.validas} importadas, ${res.con_error} con error`,
      color: res.validas > 0 ? 'success' : 'warning'
    })
    confirmarImportacion.value = false
    emit('importado')
    emit('update:open', false)
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo completar la importación', color: 'error' })
  } finally {
    ejecutando.value = false
  }
}
</script>

<template>
  <UModal
    :open="open"
    :title="`Importar ${entidad}`"
    :ui="{ content: 'max-w-3xl' }"
    @update:open="emit('update:open', $event)"
  >
    <template #body>
      <div class="space-y-4">
        <div class="flex items-center gap-2 text-xs text-gray-500">
          <span
            v-for="n in 4"
            :key="n"
            class="flex items-center gap-1"
          >
            <UBadge
              :color="paso >= n ? 'primary' : 'neutral'"
              variant="subtle"
              class="rounded-full"
            >
              {{ n }}
            </UBadge>
            {{ n === 1 ? 'Archivo' : n === 2 ? 'Columnas' : n === 3 ? 'Catálogos' : 'Validación' }}
            <UIcon
              v-if="n < 4"
              name="i-lucide-chevron-right"
              class="text-gray-300"
            />
          </span>
        </div>

        <!-- Paso 1: archivo -->
        <div v-if="paso === 1">
          <UAlert
            class="mb-3"
            icon="i-lucide-file-spreadsheet"
            color="info"
            variant="subtle"
            title="Selecciona el archivo a importar"
            description="Formatos: .csv, .xlsx, .xls (máx. 10 MB, 5.000 filas). La primera fila debe contener los encabezados."
          />
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            class="block w-full text-sm text-gray-600 dark:text-gray-300 file:mr-3 file:px-4 file:py-2 file:rounded-lg file:border-0 file:bg-primary/10 file:text-primary file:font-medium"
            @change="seleccionarArchivo"
          >
          <div
            v-if="cargando"
            class="mt-4"
          >
            <USkeleton class="h-10" />
          </div>
        </div>

        <!-- Paso 2: mapeo de columnas -->
        <div
          v-else-if="paso === 2"
          class="space-y-3"
        >
          <UAlert
            icon="i-lucide-columns-3"
            color="info"
            variant="subtle"
            title="Mapeo de columnas"
            :description="`${columnasInfo?.total_filas ?? 0} filas detectadas en '${archivo?.name}'. Asigna la columna del archivo a cada campo del sistema.`"
          />
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <UFormField
              v-for="campo in CAMPOS[entidad]"
              :key="campo.campo"
              :label="campo.etiqueta"
              :hint="campo.requerido ? 'Requerido' : 'Opcional'"
              :error="campo.requerido && !mapeo[campo.campo] ? 'Selecciona una columna' : undefined"
            >
              <USelect
                v-model="mapeo[campo.campo]"
                :items="opcionesColumnas"
                placeholder="— Columna del archivo —"
                class="w-full"
              />
            </UFormField>
          </div>
          <div class="flex justify-end gap-2">
            <UButton
              label="Volver"
              color="neutral"
              variant="outline"
              @click="paso = 1"
            />
            <UButton
              label="Continuar"
              color="primary"
              :disabled="!mapeoCompleto"
              @click="irAPaso3"
            />
          </div>
        </div>

        <!-- Paso 3: homologación de catálogos -->
        <div
          v-else-if="paso === 3"
          class="space-y-3"
        >
          <UAlert
            v-if="!camposCatalogo.length"
            icon="i-lucide-check-circle-2"
            color="success"
            variant="subtle"
            title="Esta entidad no requiere homologación de catálogos"
          />
          <template v-else>
            <UAlert
              icon="i-lucide-arrow-right-left"
              color="info"
              variant="subtle"
              title="Homologación de catálogos"
              description="Asocia cada valor del archivo con el registro del sistema (SEMANAL → Tipo semanal, etc.)."
            />
            <UCard
              v-for="campo in camposCatalogo"
              :key="campo.campo"
            >
              <template #header>
                <h4 class="font-bold text-sm">
                  {{ campo.etiqueta }}
                </h4>
              </template>
              <div
                v-if="!valoresPorCampo[campo.campo].length"
                class="text-sm text-gray-500"
              >
                La columna mapeada no tiene valores únicos detectados.
              </div>
              <div
                v-else
                class="space-y-2 max-h-64 overflow-y-auto"
              >
                <div
                  v-for="valor in valoresPorCampo[campo.campo]"
                  :key="valor"
                  class="flex items-center gap-2"
                >
                  <span class="text-sm font-medium w-40 truncate">{{ valor }}</span>
                  <UIcon
                    name="i-lucide-arrow-right"
                    class="text-gray-400 size-4 shrink-0"
                  />
                  <USelect
                    :model-value="homologaciones[campo.campo]?.[valor]"
                    :items="opcionesCatalogo[campo.campo] ?? []"
                    placeholder="— Registro del sistema —"
                    class="flex-1"
                    @update:model-value="(id: number) => { homologaciones[campo.campo] = { ...(homologaciones[campo.campo] ?? {}), [valor]: id } }"
                  />
                </div>
              </div>
            </UCard>
          </template>
          <div class="flex justify-end gap-2">
            <UButton
              label="Volver"
              color="neutral"
              variant="outline"
              @click="paso = 2"
            />
            <UButton
              label="Validar archivo"
              color="primary"
              icon="i-lucide-check-check"
              :disabled="!homologacionCompleta"
              @click="irAPaso4"
            />
          </div>
        </div>

        <!-- Paso 4: validación + ejecución -->
        <div
          v-else-if="paso === 4"
          class="space-y-3"
        >
          <div
            v-if="previsualizando"
            class="space-y-2"
          >
            <USkeleton class="h-16" />
            <USkeleton class="h-40" />
          </div>
          <template v-else-if="resultado">
            <div class="grid grid-cols-3 gap-3">
              <UiStatCard
                titulo="Filas"
                :valor="String(resultado.total_filas)"
                icono="i-lucide-rows-3"
                color="info"
              />
              <UiStatCard
                titulo="Válidas"
                :valor="String(resultado.validas)"
                icono="i-lucide-check-circle-2"
                color="success"
              />
              <UiStatCard
                titulo="Con error"
                :valor="String(resultado.con_error)"
                icono="i-lucide-x-circle"
                color="error"
              />
            </div>

            <UAlert
              icon="i-lucide-partial"
              color="warning"
              variant="subtle"
              title="Importación parcial"
              description="Solo se importarán las filas válidas. Los préstamos se crean con el flujo real del sistema (cuotas, interés y capital); las filas que violen reglas de negocio quedará en el reporte de errores."
            />

            <UCard
              v-if="resultado.errores.length"
              class="max-h-64 overflow-y-auto"
            >
              <template #header>
                <h4 class="font-bold text-sm text-error">
                  Reporte de errores ({{ resultado.errores.length }})
                </h4>
              </template>
              <ul class="space-y-1 text-xs">
                <li
                  v-for="(e, i) in resultado.errores"
                  :key="i"
                  class="flex gap-2"
                >
                  <span class="font-medium text-error shrink-0">Fila {{ e.fila }}</span>
                  <span class="text-gray-600 dark:text-gray-400">{{ e.mensaje }}</span>
                </li>
              </ul>
            </UCard>

            <UiResponsiveTable
              :data="resultado.vista_previa.map(v => ({ fila: v.fila, valido: v.valido, ...v.datos }))"
              :columns="[
                { accessorKey: 'fila', header: 'Fila' },
                ...CAMPOS[entidad].map(c => ({ accessorKey: c.campo, header: c.etiqueta }))
              ]"
            />

            <div class="flex justify-end gap-2">
              <UButton
                label="Volver"
                color="neutral"
                variant="outline"
                @click="paso = 3"
              />
              <UButton
                :label="`Importar ${resultado.validas} filas válidas`"
                color="primary"
                icon="i-lucide-database-zap"
                :disabled="resultado.validas === 0"
                :loading="ejecutando"
                @click="() => { confirmarImportacion = true }"
              />
            </div>
          </template>
        </div>
      </div>
    </template>
  </UModal>

  <ConfirmDialog
    :open="confirmarImportacion"
    titulo="Confirmar importación"
    :mensaje="`Se importarán las filas válidas de '${entidad}' al sistema. Esta acción se registra en la bitácora y no se puede deshacer. ¿Continuar?`"
    confirmar-texto="Importar"
    :loading="ejecutando"
    @update:open="(v: boolean) => !v && (confirmarImportacion = false)"
    @confirmar="importar"
  />
</template>
