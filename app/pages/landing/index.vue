<script setup lang="ts">
import Reveal from '~/components/landing/Reveal.vue'
import LandingHero from '~/components/landing/Hero.vue'
import LandingBeneficios from '~/components/landing/Beneficios.vue'
import LandingComoFunciona from '~/components/landing/ComoFunciona.vue'
import LandingModulos from '~/components/landing/Modulos.vue'
import LandingDemo from '~/components/landing/Demo.vue'
import LandingVideo from '~/components/landing/Video.vue'
import LandingConfianza from '~/components/landing/Confianza.vue'
import LandingFaq from '~/components/landing/Faq.vue'

definePageMeta({
  layout: 'marketing'
})

useSeoMeta({
  title: 'LoanSoft — Gestión de préstamos profesional',
  description:
    'Plataforma integral para prestamistas: originación, cartera, cobranza, mora en tiempo real y reportes. Solicita tu cotización o prueba el simulador.',
  ogTitle: 'LoanSoft — Gestión de préstamos profesional',
  ogDescription:
    'Otorga más préstamos, recupera a tiempo y decide con datos. Préstamos, clientes, cobranza y reportes en una sola plataforma.',
  ogType: 'website'
})
</script>

<template>
  <div>
    <LandingHero />
    <LandingBeneficios />
    <LandingComoFunciona />
    <LandingModulos />
    <LandingDemo />
    <LandingVideo />
    <LandingConfianza />
    <LandingFaq />

    <!-- CTA final -->
    <section class="relative pb-24 pt-4 sm:pb-32">
      <div class="mx-auto max-w-5xl px-4 sm:px-6">
        <Reveal>
          <div class="cta-panel relative overflow-hidden rounded-3xl border border-white/10 px-6 py-12 text-center sm:px-12 sm:py-16">
            <div class="pointer-events-none absolute inset-0 opacity-60">
              <div class="absolute -left-16 -top-16 size-56 rounded-full bg-violet-500/30 blur-3xl" />
              <div class="absolute -bottom-20 -right-10 size-64 rounded-full bg-sky-500/20 blur-3xl" />
            </div>
            <div class="relative">
              <h2 class="font-display mx-auto max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Empieza a operar tu cartera
                <span class="bg-gradient-to-r from-violet-300 to-sky-300 bg-clip-text text-transparent">
                  como un banco
                </span>
              </h2>
              <p class="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-white/60 sm:text-base">
                Solicita tu cotización sin compromiso o simula un crédito ahora
                mismo con nuestros planes.
              </p>
              <div class="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <NuxtLink
                  to="/solicitud"
                  class="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-7 py-3.5 text-base font-semibold text-[#12081f] shadow-xl transition hover:bg-violet-50 sm:w-auto"
                >
                  Solicitar cotización
                  <UIcon
                    name="i-lucide-arrow-right"
                    class="size-4 transition-transform group-hover:translate-x-1"
                  />
                </NuxtLink>
                <NuxtLink
                  to="/login"
                  class="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-7 py-3.5 text-base font-semibold text-white transition hover:border-white/40 hover:bg-white/10 sm:w-auto"
                >
                  Ingresar al sistema
                </NuxtLink>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  </div>
</template>

<style scoped>
.cta-panel {
  background:
    radial-gradient(80% 100% at 15% 0%, rgba(124, 58, 237, 0.35), transparent 55%),
    radial-gradient(70% 90% at 90% 100%, rgba(56, 189, 248, 0.22), transparent 55%),
    linear-gradient(140deg, #12102a 0%, #1e1b4b 50%, #312e81 100%);
}
</style>
