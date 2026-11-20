<script setup lang="ts">
import type { Configuracion } from '#shared/types/configuracion'
import { getConfiguraciones, actualizarConfiguracion } from '~/services/api/configuracion'

const toast = useToast()

type Metadato = {
  titulo: string
  descripcion: string
  sufijo: string
  icono: string
  tipo?: 'texto' | 'numero' | 'select'
  entero?: boolean
  opciones?: { label: string, value: string }[]
  visibleCuando?: { clave: string, valor: string }[]
}

const metadatos: Record<string, Metadato> = {
  nombre_empresa: {
    titulo: 'Nombre de la empresa',
    descripcion: 'Aparece en PDFs, comprobantes, contratos, reportes y mensajes.',
    sufijo: 'texto',
    icono: 'i-lucide-building-2',
    tipo: 'texto'
  },
  empresa_whatsapp: {
    titulo: 'Número de WhatsApp',
    descripcion: 'Número de contacto de la empresa para mensajes y documentos.',
    sufijo: 'texto',
    icono: 'i-lucide-message-circle',
    tipo: 'texto'
  },
  empresa_telefono: {
    titulo: 'Teléfono',
    descripcion: 'Teléfono de la empresa mostrado en mensajes y documentos.',
    sufijo: 'texto',
    icono: 'i-lucide-phone',
    tipo: 'texto'
  },
  dias_gracia_mora: {
    titulo: 'Días de gracia',
    descripcion: 'Días posteriores al vencimiento que se aplican sin generar mora.',
    sufijo: 'días',
    icono: 'i-lucide-calendar-clock',
    tipo: 'numero',
    entero: true
  },
  mora_tipo: {
    titulo: 'Tipo de cálculo',
    descripcion: 'Define si la mora diaria se calcula como porcentaje de la cuota o como valor fijo por día de atraso.',
    sufijo: 'tipo',
    icono: 'i-lucide-scale',
    tipo: 'select',
    opciones: [
      { label: 'Porcentual (% de la cuota)', value: 'porcentaje' },
      { label: 'Valor fijo por día', value: 'fijo' }
    ]
  },
  mora_tipo_calculo: {
    titulo: 'Acumulación',
    descripcion: 'Simple: cada día se calcula sobre el valor de la cuota. Compuesta: los días se acumulan sobre el total adeudado.',
    sufijo: 'tipo',
    icono: 'i-lucide-calculator',
    tipo: 'select',
    opciones: [
      { label: 'Simple (sobre la cuota)', value: 'simple' },
      { label: 'Compuesta (acumulativa)', value: 'compuesta' }
    ]
  },
  tasa_mora_diaria: {
    titulo: 'Valor de mora (porcentaje)',
    descripcion: 'Porcentaje diario que se aplica al valor de la cuota por cada día de atraso.',
    sufijo: '%',
    icono: 'i-lucide-percent',
    tipo: 'numero',
    visibleCuando: [{ clave: 'mora_tipo', valor: 'porcentaje' }]
  },
  mora_valor_fijo: {
    titulo: 'Valor de mora (fijo)',
    descripcion: 'Valor monetario cobrado por cada día de atraso (ej. 3000).',
    sufijo: 'COP',
    icono: 'i-lucide-banknote',
    tipo: 'numero',
    visibleCuando: [{ clave: 'mora_tipo', valor: 'fijo' }]
  },
  interes_minimo: {
    titulo: 'Interés mínimo',
    descripcion: 'Porcentaje mínimo de interés aceptado al crear un préstamo.',
    sufijo: '%',
    icono: 'i-lucide-trending-down',
    tipo: 'numero'
  }
}

type Tarjeta = {
  titulo: string
  descripcion: string
  icono: string
  claves: string[]
}

const tarjetas: Tarjeta[] = [
  {
    titulo: 'Datos de la empresa',
    descripcion: 'Identidad de tu negocio en documentos y comunicaciones.',
    icono: 'i-lucide-building-2',
    claves: ['nombre_empresa', 'empresa_whatsapp', 'empresa_telefono']
  },
  {
    titulo: 'Configuración de mora',
    descripcion: 'Reglas de cobro de mora aplicadas a cuotas vencidas.',
    icono: 'i-lucide-scale',
    claves: ['dias_gracia_mora', 'mora_tipo', 'tasa_mora_diaria', 'mora_valor_fijo', 'mora_tipo_calculo']
  },
  {
    titulo: 'Créditos',
    descripcion: 'Restricciones de negocio al crear préstamos.',
    icono: 'i-lucide-wallet',
    claves: ['interes_minimo']
  }
]

const configuraciones = ref<Configuracion[]>([])
const valores = ref<Record<string, string>>({})
const errores = ref<Record<string, string>>({})
const guardando = ref<string | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)

async function cargar() {
  loading.value = true
  error.value = null
  try {
    configuraciones.value = await getConfiguraciones()
    const inicial: Record<string, string> = {}
    for (const c of configuraciones.value) inicial[c.clave] = c.valor
    valores.value = inicial
  } catch {
    error.value = 'No se pudo cargar la configuración del sistema.'
  } finally {
    loading.value = false
  }
}
cargar()

function esVisible(meta: Metadato): boolean {
  if (!meta.visibleCuando) return true
  return meta.visibleCuando.some(
    cond => (valores.value[cond.clave] ?? '') === cond.valor
  )
}

function validar(clave: string, valor: string): string | null {
  const meta = metadatos[clave]
  if (valor === '') return 'El valor es obligatorio'
  if (meta?.opciones) {
    return meta.opciones.some(o => o.value === valor) ? null : 'Selecciona una opción válida'
  }
  if (meta?.tipo === 'texto') return null
  const numero = Number(valor)
  if (!Number.isFinite(numero)) return 'Debe ser un valor numérico'
  if (numero < 0) return 'No puede ser negativo'
  if (meta?.entero && !Number.isInteger(numero)) return 'Debe ser un número entero'
  return null
}

async function guardarTarjeta(tarjeta: Tarjeta) {
  const clavesValidas = tarjeta.claves.filter((clave) => {
    const meta = metadatos[clave]
    return meta && esVisible(meta) && configuraciones.value.some(c => c.clave === clave)
  })

  const nuevosErrores: Record<string, string> = {}
  for (const clave of clavesValidas) {
    const mensaje = validar(clave, valores.value[clave] ?? '')
    if (mensaje) nuevosErrores[clave] = mensaje
  }

  if (Object.keys(nuevosErrores).length > 0) {
    errores.value = { ...errores.value, ...nuevosErrores }
    toast.add({ title: 'Corrige los valores marcados antes de guardar', color: 'error' })
    return
  }
  for (const clave of clavesValidas) {
    errores.value = { ...errores.value, [clave]: '' }
  }

  guardando.value = tarjeta.titulo
  try {
    const actualizadas = await Promise.all(
      clavesValidas.map(clave => actualizarConfiguracion(clave, String(valores.value[clave] ?? '')))
    )
    configuraciones.value = configuraciones.value.map(
      item => actualizadas.find(a => a.clave === item.clave) ?? item
    )
    toast.add({ title: `'${tarjeta.titulo}' guardada correctamente`, color: 'success' })
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'No se pudieron guardar los parámetros', color: 'error' })
  } finally {
    guardando.value = null
  }
}
</script>

<template>
  <div class="space-y-4">
    <UAlert
      icon="i-lucide-info"
      color="info"
      title="Parámetros de tu negocio"
      description="Toda modificación queda registrada en la auditoría con usuario e IP. Los parámetros de plataforma (retención, sesiones y límites) se administran desde el Backoffice."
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
      class="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start"
    >
      <UCard
        v-for="tarjeta in tarjetas"
        :key="tarjeta.titulo"
      >
        <template #header>
          <div class="flex items-center gap-2">
            <UIcon
              :name="tarjeta.icono"
              class="text-primary size-5"
            />
            <div>
              <h3 class="font-bold">
                {{ tarjeta.titulo }}
              </h3>
              <p class="text-xs text-gray-500">
                {{ tarjeta.descripcion }}
              </p>
            </div>
          </div>
        </template>

        <div class="space-y-4">
          <template
            v-for="clave in tarjeta.claves"
            :key="clave"
          >
            <UFormField
              v-if="metadatos[clave] && esVisible(metadatos[clave]) && configuraciones.some(c => c.clave === clave)"
              :label="metadatos[clave].titulo"
              :description="metadatos[clave].descripcion"
              :error="errores[clave] || undefined"
            >
              <div class="flex gap-2 w-full">
                <USelect
                  v-if="metadatos[clave].tipo === 'select'"
                  v-model="valores[clave]"
                  :items="metadatos[clave].opciones"
                  class="w-full"
                />
                <UInput
                  v-else-if="metadatos[clave].tipo === 'texto'"
                  v-model="valores[clave]"
                  type="text"
                  class="w-full"
                />
                <UInput
                  v-else
                  v-model="valores[clave]"
                  type="number"
                  :min="0"
                  :step="metadatos[clave].entero ? 1 : 0.01"
                  class="w-full"
                />
                <UIcon
                  :name="metadatos[clave].icono"
                  class="self-center text-gray-400 size-4 shrink-0"
                />
              </div>
            </UFormField>
          </template>
        </div>

        <template #footer>
          <UButton
            block
            color="primary"
            icon="i-lucide-save"
            :loading="guardando === tarjeta.titulo"
            @click="guardarTarjeta(tarjeta)"
          >
            Guardar cambios
          </UButton>
        </template>
      </UCard>
    </div>
  </div>
</template>
