<script setup lang="ts">
import type { ApiError } from '#shared/types/api'
import type { PlanPublico } from '#shared/types/solicitud'
import { crearSolicitudPublica, getPlanesPublicos } from '~/services/api/solicitud_publica'
import PlanesPrestamo from '~/components/solicitud/PlanesPrestamo.vue'
import SimuladorCredito from '~/components/solicitud/SimuladorCredito.vue'
import FormularioSolicitud from '~/components/solicitud/FormularioSolicitud.vue'
import type { DatosSolicitudPublica } from '~/components/solicitud/FormularioSolicitud.vue'

definePageMeta({
  layout: 'auth'
  // Sin middleware: página pública accesible sin sesión (CA-R6-1).
})

const toast = useToast()

const planes = ref<PlanPublico[]>([])
const cargandoPlanes = ref(true)
const planSeleccionado = ref<number | null>(null)
const capital = ref(1_000_000)
const cuotas = ref(6)
const enviando = ref(false)
const errorEnvio = ref<string | null>(null)

const planActual = computed(() => planes.value.find(p => p.id === planSeleccionado.value) ?? null)

async function cargarPlanes() {
  cargandoPlanes.value = true
  try {
    planes.value = await getPlanesPublicos()
    if (planes.value.length) planSeleccionado.value = planes.value[0]?.id ?? null
  } catch {
    toast.add({ title: 'No se pudieron cargar los planes', color: 'error' })
  } finally {
    cargandoPlanes.value = false
  }
}
cargarPlanes()

watch(planSeleccionado, () => {
  if (planActual.value && cuotas.value > planActual.value.max_cuotas) {
    cuotas.value = planActual.value.max_cuotas
  }
})

async function enviarSolicitud(datos: DatosSolicitudPublica) {
  if (!planActual.value) return
  enviando.value = true
  errorEnvio.value = null
  try {
    const respuesta = await crearSolicitudPublica({
      ...datos,
      tipo_prestamo_id: planActual.value.id,
      monto_solicitado: capital.value,
      plazo_cuotas: cuotas.value
    })
    await navigateTo({
      path: '/solicitud/exito',
      query: {
        id: String(respuesta.solicitud_id),
        monto: String(respuesta.resumen.monto_solicitado),
        cuotas: String(respuesta.resumen.plazo_cuotas),
        tipo: respuesta.resumen.tipo_nombre
      }
    })
  } catch (e) {
    errorEnvio.value = (e as ApiError).detail
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div class="w-full max-w-5xl py-10 space-y-10 overflow-y-auto">
    <header class="text-center space-y-3">
      <UBadge
        color="warning"
        variant="subtle"
        class="text-sm"
      >
        Simulador de préstamos
      </UBadge>
      <h1 class="text-3xl sm:text-4xl font-bold text-white">
        Simula tu préstamo y solicítalo en línea
      </h1>
      <p class="text-purple-100/85 max-w-2xl mx-auto">
        Explora nuestros planes, calcula tu cuota al instante y envía tu solicitud
        sin registro. Te contactamos para evaluar tu caso.
      </p>
      <div class="flex items-center justify-center gap-4 text-sm">
        <NuxtLink
          to="/login"
          class="text-purple-100/80 hover:text-white underline"
        >
          ¿Ya tienes sesión? Ingresar
        </NuxtLink>
      </div>
    </header>

    <section class="space-y-4">
      <h2 class="text-xl font-semibold text-white inline-flex items-center gap-2">
        <UIcon
          name="i-lucide-layout-grid"
          class="size-5"
        />
        Elige tu plan
      </h2>
      <PlanesPrestamo
        v-model="planSeleccionado"
        :planes="planes"
        :cargando="cargandoPlanes"
      />
    </section>

    <section class="space-y-4">
      <h2 class="text-xl font-semibold text-white inline-flex items-center gap-2">
        <UIcon
          name="i-lucide-calculator"
          class="size-5"
        />
        Simula tu crédito
      </h2>
      <SimuladorCredito
        v-model:capital="capital"
        v-model:cuotas="cuotas"
        :plan="planActual"
      />
    </section>

    <section class="space-y-4">
      <h2 class="text-xl font-semibold text-white inline-flex items-center gap-2">
        <UIcon
          name="i-lucide-file-pen-line"
          class="size-5"
        />
        Envía tu solicitud
      </h2>
      <FormularioSolicitud
        :enviando="enviando"
        :error="errorEnvio"
        :resumen="{
          monto: capital,
          cuotas,
          plan: planActual?.nombre ?? '—'
        }"
        @enviar="enviarSolicitud"
      />
    </section>
  </div>
</template>
