<script setup lang="ts">
definePageMeta({
  layout: 'marketing'
})

const ruta = useRoute()
const formateo = useFormatters()

const solicitudId = computed(() => String(ruta.query.id ?? ''))
const monto = computed(() => Number(ruta.query.monto ?? 0))
const cuotas = computed(() => Number(ruta.query.cuotas ?? 0))
const tipo = computed(() => String(ruta.query.tipo ?? ''))

useSeoMeta({
  title: 'Solicitud enviada — LoanSoft'
})
</script>

<template>
  <div class="relative overflow-hidden">
    <div
      class="pointer-events-none absolute inset-x-0 top-0 h-[22rem]"
      aria-hidden="true"
    >
      <div class="absolute left-1/2 top-0 h-80 w-[40rem] -translate-x-1/2 rounded-full bg-emerald-500/10 blur-[110px]" />
      <div class="absolute inset-0 bg-gradient-to-b from-transparent to-[#07040f]" />
    </div>

    <div class="relative mx-auto max-w-xl px-4 pb-24 pt-32 sm:px-6 sm:pt-36">
      <div class="rounded-3xl border border-white/10 bg-white/[0.04] p-7 text-center shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-9">
        <span class="mx-auto flex size-16 animate-[pop_0.5s_ease-out] items-center justify-center rounded-full bg-emerald-500/15 ring-4 ring-emerald-500/10">
          <UIcon
            name="i-lucide-check-circle-2"
            class="size-9 text-emerald-400"
          />
        </span>

        <h1 class="font-display mt-5 text-2xl font-bold text-white sm:text-3xl">
          ¡Solicitud enviada!
        </h1>
        <p class="mt-3 text-sm leading-relaxed text-white/55">
          Recibimos tu solicitud
          <span
            v-if="solicitudId !== 'undefined' && solicitudId"
            class="font-semibold text-white"
          >#{{ solicitudId }}</span>.
          Nuestro equipo la revisará y te contactará pronto al teléfono o correo
          que nos diste.
        </p>

        <div
          v-if="monto > 0"
          class="mt-6 grid grid-cols-3 gap-3"
        >
          <div class="rounded-xl border border-white/8 bg-white/[0.04] p-3">
            <p class="text-[11px] uppercase tracking-wide text-white/40">
              Plan
            </p>
            <p class="mt-1 truncate text-sm font-semibold text-white">
              {{ tipo }}
            </p>
          </div>
          <div class="rounded-xl border border-white/8 bg-white/[0.04] p-3">
            <p class="text-[11px] uppercase tracking-wide text-white/40">
              Monto
            </p>
            <p class="mt-1 text-sm font-semibold text-white">
              {{ formateo.formatoMoneda(monto) }}
            </p>
          </div>
          <div class="rounded-xl border border-white/8 bg-white/[0.04] p-3">
            <p class="text-[11px] uppercase tracking-wide text-white/40">
              Cuotas
            </p>
            <p class="mt-1 text-sm font-semibold text-white">
              {{ cuotas }}
            </p>
          </div>
        </div>

        <p class="mt-5 text-xs text-white/40">
          Mientras tanto puedes volver a la presentación o simular otro plan.
        </p>

        <div class="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <NuxtLink
            to="/solicitud"
            class="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:border-white/30 hover:bg-white/10"
          >
            <UIcon
              name="i-lucide-arrow-left"
              class="size-4"
            />
            Simular otra vez
          </NuxtLink>
          <NuxtLink
            to="/landing"
            class="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:from-violet-500 hover:to-indigo-400"
          >
            <UIcon
              name="i-lucide-home"
              class="size-4"
            />
            Volver al inicio
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@keyframes pop {
  0% {
    transform: scale(0.6);
    opacity: 0;
  }
  70% {
    transform: scale(1.08);
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}
</style>
