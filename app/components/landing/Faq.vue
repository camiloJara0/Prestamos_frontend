<script setup lang="ts">
import Reveal from '~/components/landing/Reveal.vue'

const preguntas = [
  {
    categoria: 'Solicitudes',
    pregunta: '¿Cómo envío una solicitud de préstamo?',
    respuesta:
      'Desde la página de solicitud elige tu plan, simula la cuota al instante y completa el formulario con tus datos. No necesitas registrarte: la solicitud llega directo al panel del prestamista y te contactamos para evaluar tu caso.'
  },
  {
    categoria: 'Aprobación',
    pregunta: '¿Cuánto tarda la aprobación?',
    respuesta:
      'Depende del prestamista. El sistema muestra el puntaje de scoring y el historial del solicitante para que la decisión se tome en minutos; una vez aprobada, el contrato se firma y el préstamo queda generado automáticamente.'
  },
  {
    categoria: 'Solicitudes',
    pregunta: '¿Qué documentación se requiere?',
    respuesta:
      'Normalmente cédula de identidad, comprobante de ingresos y un tercero de referencia. La lista exacta la define cada prestamista; el sistema adjunta los documentos a la solicitud para que nada se pierda.'
  },
  {
    categoria: 'Tipos de préstamo',
    pregunta: '¿Qué tipos de préstamo están disponibles?',
    respuesta:
      'Cada prestamista configura sus propios planes: personal, empresarial, de emergencia o los que necesites, con su tasa, intervalo de pago (mensual, quincenal, bimestral, personalizado o días fijos del mes) y número máximo de cuotas.'
  },
  {
    categoria: 'Pagos',
    pregunta: '¿Cómo se registran y consultan los pagos?',
    respuesta:
      'Los pagos se registran por cuota o como abono a capital, con recibo y referencia únicos. El cliente ve su saldo y calendario actualizado al instante, y recibe recordatorios antes del vencimiento.'
  },
  {
    categoria: 'Pagos',
    pregunta: '¿Qué pasa si un pago se atrasa?',
    respuesta:
      'La mora se calcula en tiempo real con los parámetros del prestamista (tasa diaria, días de gracia y tope máximo). Tú y tu cliente ven el valor exacto en todo momento, sin sorpresas.'
  }
]

const abierta = ref<number | null>(0)

function alternar(i: number) {
  abierta.value = abierta.value === i ? null : i
}
</script>

<template>
  <section
    id="faq"
    class="relative scroll-mt-24 py-20 sm:py-28"
  >
    <div class="mx-auto max-w-3xl px-4 sm:px-6">
      <Reveal class="text-center">
        <p class="text-xs font-semibold uppercase tracking-[0.2em] text-violet-300">
          Preguntas frecuentes
        </p>
        <h2 class="font-display mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Resolvemos tus
          <span class="bg-gradient-to-r from-violet-300 to-sky-300 bg-clip-text text-transparent">
            dudas
          </span>
        </h2>
      </Reveal>

      <div class="mt-10 space-y-3">
        <Reveal
          v-for="(item, i) in preguntas"
          :key="item.pregunta"
          :delay="i * 0.05"
        >
          <div
            class="overflow-hidden rounded-2xl border transition"
            :class="abierta === i
              ? 'border-violet-400/35 bg-violet-500/[0.06]'
              : 'border-white/8 bg-white/[0.03] hover:border-white/15'"
          >
            <button
              type="button"
              class="flex w-full items-center gap-4 px-5 py-4 text-left"
              :aria-expanded="abierta === i"
              @click="alternar(i)"
            >
              <span
                class="hidden shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide sm:inline-block"
                :class="abierta === i ? 'bg-violet-500/25 text-violet-200' : 'bg-white/5 text-white/45'"
              >
                {{ item.categoria }}
              </span>
              <span class="font-display flex-1 text-[15px] font-semibold text-white">
                {{ item.pregunta }}
              </span>
              <span
                class="flex size-8 shrink-0 items-center justify-center rounded-lg border transition-all duration-300"
                :class="abierta === i
                  ? 'rotate-45 border-violet-400/40 bg-violet-500/20 text-violet-200'
                  : 'border-white/10 bg-white/5 text-white/55'"
              >
                <UIcon
                  name="i-lucide-plus"
                  class="size-4"
                />
              </span>
            </button>

            <div
              class="grid transition-all duration-300 ease-out"
              :class="abierta === i ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'"
            >
              <div class="overflow-hidden">
                <p class="px-5 pb-5 text-sm leading-relaxed text-white/55 sm:pl-5">
                  {{ item.respuesta }}
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  </section>
</template>
