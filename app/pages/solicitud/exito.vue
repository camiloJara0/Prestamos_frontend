<script setup lang="ts">
definePageMeta({
  layout: 'auth'
  // Página pública de confirmación (CA-R6-7), sin middleware.
})

const ruta = useRoute()
const formateo = useFormatters()

const solicitudId = computed(() => String(ruta.query.id ?? ''))
const monto = computed(() => Number(ruta.query.monto ?? 0))
const cuotas = computed(() => Number(ruta.query.cuotas ?? 0))
const tipo = computed(() => String(ruta.query.tipo ?? ''))
</script>

<template>
  <div class="w-full max-w-xl py-10">
    <UCard class="glass border border-white/20">
      <div class="text-center space-y-4 py-4">
        <div class="mx-auto size-16 rounded-full bg-green-500/20 flex items-center justify-center">
          <UIcon
            name="i-lucide-check-circle-2"
            class="size-9 text-green-300"
          />
        </div>
        <h1 class="text-2xl font-bold text-white">
          ¡Solicitud enviada!
        </h1>
        <p class="text-purple-100/85">
          Recibimos tu solicitud
          <span
            v-if="solicitudId !== 'undefined' && solicitudId"
            class="font-semibold text-white"
          >#{{ solicitudId }}</span>
          . Nuestro equipo la revisará y te contactará pronto al teléfono o correo
          que nos diste.
        </p>
      </div>

      <div
        v-if="monto > 0"
        class="grid grid-cols-3 gap-3 text-center"
      >
        <div class="rounded-lg bg-white/10 p-3">
          <p class="text-xs text-purple-100/80">
            Plan
          </p>
          <p class="font-semibold text-white text-sm">
            {{ tipo }}
          </p>
        </div>
        <div class="rounded-lg bg-white/10 p-3">
          <p class="text-xs text-purple-100/80">
            Monto
          </p>
          <p class="font-semibold text-white text-sm">
            {{ formateo.formatoMoneda(monto) }}
          </p>
        </div>
        <div class="rounded-lg bg-white/10 p-3">
          <p class="text-xs text-purple-100/80">
            Cuotas
          </p>
          <p class="font-semibold text-white text-sm">
            {{ cuotas }}
          </p>
        </div>
      </div>

      <p class="text-xs text-purple-100/70 mt-4">
        Mientras tanto puedes volver al inicio o simular otro plan.
      </p>

      <template #footer>
        <div class="flex justify-center gap-3">
          <UButton
            to="/solicitud"
            color="neutral"
            variant="outline"
            icon="i-lucide-arrow-left"
          >
            Simular otra vez
          </UButton>
          <UButton
            to="/"
            color="primary"
            icon="i-lucide-home"
          >
            Volver al inicio
          </UButton>
        </div>
      </template>
    </UCard>
  </div>
</template>
