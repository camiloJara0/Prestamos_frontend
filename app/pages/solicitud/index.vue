<script setup lang="ts">
import type { ApiError } from '#shared/types/api'
import type { PlanPublico } from '#shared/types/solicitud'
import type { PrestamistaPublico } from '#shared/types/landing'
import { crearSolicitudPublica, getPlanesPublicos } from '~/services/api/solicitud_publica'
import { getPrestamistaPublico } from '~/services/api/landing'
import PlanesPrestamo from '~/components/solicitud/PlanesPrestamo.vue'
import SimuladorCredito from '~/components/solicitud/SimuladorCredito.vue'
import FormularioSolicitud from '~/components/solicitud/FormularioSolicitud.vue'
import type { DatosSolicitudPublica } from '~/components/solicitud/FormularioSolicitud.vue'
import Reveal from '~/components/landing/Reveal.vue'

definePageMeta({
  layout: 'marketing'
})

const route = useRoute()
const toast = useToast()

const planes = ref<PlanPublico[]>([])
const cargandoPlanes = ref(true)
const planSeleccionado = ref<number | null>(null)
const capital = ref(1_000_000)
const cuotas = ref(6)
const enviando = ref(false)
const errorEnvio = ref<string | null>(null)

const prestamista = ref<PrestamistaPublico | null>(null)
const prestamistaInvalido = ref(false)

const idPrestamista = computed(() => {
  const crudo = Array.isArray(route.query.prestamista)
    ? route.query.prestamista[0]
    : route.query.prestamista
  if (!crudo) return null
  const numero = Number(crudo)
  return Number.isInteger(numero) && numero > 0 ? numero : Number.NaN
})

const planActual = computed(() => planes.value.find(p => p.id === planSeleccionado.value) ?? null)

async function cargarPlanes() {
  cargandoPlanes.value = true
  prestamistaInvalido.value = false
  prestamista.value = null

  const id = idPrestamista.value
  try {
    if (id !== null && Number.isNaN(id)) {
      prestamistaInvalido.value = true
      planes.value = []
      return
    }

    if (id !== null) {
      try {
        prestamista.value = await getPrestamistaPublico(id)
      } catch (e) {
        if ((e as ApiError).status === 404) {
          prestamistaInvalido.value = true
          planes.value = []
          return
        }
        throw e
      }
    }

    planes.value = await getPlanesPublicos(id)
    planSeleccionado.value = planes.value[0]?.id ?? null
  } catch {
    toast.add({ title: 'No se pudieron cargar los planes', color: 'error' })
  } finally {
    cargandoPlanes.value = false
  }
}

watch(() => route.query.prestamista, cargarPlanes)
cargarPlanes()

watch(planSeleccionado, () => {
  if (planActual.value && cuotas.value > planActual.value.max_cuotas) {
    cuotas.value = planActual.value.max_cuotas
  }
})

function verTodosLosPlanes() {
  navigateTo({ path: '/solicitud', query: {} })
}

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
  <div class="relative">
    <!-- Fondo del hero de la página -->
    <div
      class="pointer-events-none absolute inset-x-0 top-0 h-[26rem] overflow-hidden"
      aria-hidden="true"
    >
      <div class="absolute left-1/2 top-0 h-96 w-[46rem] -translate-x-1/2 rounded-full bg-violet-600/18 blur-[110px]" />
      <div class="absolute inset-0 bg-gradient-to-b from-transparent to-[#07040f]" />
    </div>

    <div class="relative mx-auto max-w-6xl px-4 pb-20 pt-28 sm:px-6 sm:pt-32">
      <!-- Header contextual -->
      <Reveal class="text-center">
        <template v-if="prestamista">
          <span class="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-violet-200">
            <UIcon
              name="i-lucide-store"
              class="size-3.5"
            />
            Planes de {{ prestamista.nombre }}
          </span>
          <h1 class="font-display mt-5 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
            Simula tu crédito con
            <span class="bg-gradient-to-r from-violet-300 to-sky-300 bg-clip-text text-transparent">
              {{ prestamista.nombre }}
            </span>
          </h1>
          <p class="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-white/55 sm:text-base">
            Elige un plan, calcula tu cuota al instante y envía tu solicitud
            sin registro. Te contactaremos para evaluar tu caso.
          </p>
        </template>

        <template v-else>
          <span class="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-violet-200">
            <UIcon
              name="i-lucide-sparkles"
              class="size-3.5"
            />
            Simulador de préstamos
          </span>
          <h1 class="font-display mt-5 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
            Simula tu préstamo y
            <span class="bg-gradient-to-r from-violet-300 to-sky-300 bg-clip-text text-transparent">
              solicítalo en línea
            </span>
          </h1>
          <p class="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-white/55 sm:text-base">
            Explora nuestros planes, calcula tu cuota al instante y envía tu
            solicitud sin registro. Te contactamos para evaluar tu caso.
          </p>
        </template>

        <div class="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm">
          <NuxtLink
            to="/landing"
            class="inline-flex items-center gap-1.5 text-white/50 transition hover:text-white"
          >
            <UIcon
              name="i-lucide-arrow-left"
              class="size-4"
            />
            Volver a la presentación
          </NuxtLink>
          <span class="hidden text-white/20 sm:inline">·</span>
          <NuxtLink
            to="/login"
            class="text-white/50 underline-offset-4 transition hover:text-white hover:underline"
          >
            ¿Ya tienes sesión? Ingresar
          </NuxtLink>
        </div>
      </Reveal>

      <!-- Estado: prestamista no encontrado -->
      <Reveal
        v-if="prestamistaInvalido && !cargandoPlanes"
        class="mx-auto mt-14 max-w-lg"
      >
        <div class="rounded-3xl border border-rose-400/25 bg-rose-500/[0.06] p-8 text-center">
          <span class="mx-auto flex size-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-300">
            <UIcon
              name="i-lucide-store-off"
              class="size-7"
            />
          </span>
          <h2 class="font-display mt-4 text-xl font-bold text-white">
            Prestamista no encontrado
          </h2>
          <p class="mt-2 text-sm leading-relaxed text-white/55">
            El enlace puede estar incompleto o el prestamista ya no ofrece
            planes. Puedes ver todos los planes disponibles.
          </p>
          <button
            type="button"
            class="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:from-violet-500 hover:to-indigo-400"
            @click="verTodosLosPlanes"
          >
            Ver todos los planes
            <UIcon
              name="i-lucide-arrow-right"
              class="size-4"
            />
          </button>
        </div>
      </Reveal>

      <template v-else>
        <!-- Paso 1 -->
        <section class="mx-auto mt-14 max-w-5xl space-y-4">
          <Reveal class="flex items-center gap-3">
            <span class="flex size-9 items-center justify-center rounded-xl bg-violet-500/15 text-sm font-bold text-violet-300">
              1
            </span>
            <h2 class="font-display text-xl font-semibold text-white">
              Elige tu plan
            </h2>
          </Reveal>
          <Reveal :delay="0.08">
            <PlanesPrestamo
              v-model="planSeleccionado"
              :planes="planes"
              :cargando="cargandoPlanes"
            />
          </Reveal>
        </section>

        <!-- Paso 2 -->
        <section class="mx-auto mt-12 max-w-5xl space-y-4">
          <Reveal class="flex items-center gap-3">
            <span class="flex size-9 items-center justify-center rounded-xl bg-violet-500/15 text-sm font-bold text-violet-300">
              2
            </span>
            <h2 class="font-display text-xl font-semibold text-white">
              Simula tu crédito
            </h2>
          </Reveal>
          <Reveal :delay="0.08">
            <SimuladorCredito
              v-model:capital="capital"
              v-model:cuotas="cuotas"
              :plan="planActual"
            />
          </Reveal>
        </section>

        <!-- Paso 3 -->
        <section class="mx-auto mt-12 max-w-5xl space-y-4">
          <Reveal class="flex items-center gap-3">
            <span class="flex size-9 items-center justify-center rounded-xl bg-violet-500/15 text-sm font-bold text-violet-300">
              3
            </span>
            <h2 class="font-display text-xl font-semibold text-white">
              Envía tu solicitud
            </h2>
          </Reveal>
          <Reveal :delay="0.08">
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
          </Reveal>
        </section>
      </template>
    </div>
  </div>
</template>
