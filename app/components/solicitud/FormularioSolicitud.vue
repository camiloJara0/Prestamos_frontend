<script setup lang="ts">
import { z } from 'zod'

export interface DatosSolicitudPublica {
  nombre: string
  cedula: string
  telefono: string
  email?: string
  motivo: string
}

defineProps<{
  enviando?: boolean
  error?: string | null
  resumen: { monto: number, cuotas: number, plan: string }
}>()

const emit = defineEmits<{ enviar: [datos: DatosSolicitudPublica] }>()

const schema = z.object({
  nombre: z.string().min(3, 'Ingresa tu nombre completo').max(100),
  cedula: z.string().min(5, 'Cédula inválida').max(20),
  telefono: z.string().min(7, 'Teléfono inválido').max(20),
  email: z
    .string()
    .trim()
    .refine(v => v === '' || z.string().email().safeParse(v).success, 'Correo electrónico inválido'),
  motivo: z.string().min(5, 'Cuéntanos brevemente el motivo').max(500)
})

const form = reactive<DatosSolicitudPublica & { email: string }>({
  nombre: '',
  cedula: '',
  telefono: '',
  email: '',
  motivo: ''
})

const errores = ref<Record<string, string>>({})

function enviar() {
  const resultado = schema.safeParse(form)
  errores.value = {}
  if (!resultado.success) {
    for (const issue of resultado.error.issues) {
      const campo = String(issue.path[0] ?? '')
      if (campo && !errores.value[campo]) errores.value[campo] = issue.message
    }
    return
  }
  emit('enviar', {
    nombre: form.nombre.trim(),
    cedula: form.cedula.trim(),
    telefono: form.telefono.trim(),
    email: form.email.trim() || undefined,
    motivo: form.motivo.trim()
  })
}
</script>

<template>
  <form
    class="rounded-2xl border border-white/10 bg-white/3 p-5 space-y-4 sm:p-6"
    @submit.prevent="enviar"
  >
    <div class="rounded-xl border border-violet-400/20 bg-violet-500/10 p-4 text-sm leading-relaxed text-white/75">
      Solicitarás
      <span class="font-bold text-white">{{ resumen.monto.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }) }}</span>
      a <span class="font-bold text-white">{{ resumen.cuotas }}</span> cuota(s) en el plan
      <span class="font-bold text-white">{{ resumen.plan }}</span>.
    </div>

    <div class="grid gap-4 sm:grid-cols-2">
      <UFormField
        class="dark"
        label="Nombre completo"
        required
        :error="errores.nombre"
      >
        <UInput
          v-model="form.nombre"
          placeholder="Juan Pérez"
          class="w-full dark"
          size="lg"
        />
      </UFormField>
      <UFormField
        class="dark"
        label="Cédula"
        required
        :error="errores.cedula"
      >
        <UInput
          v-model="form.cedula"
          placeholder="1234567890"
          class="w-full dark"
          size="lg"
        />
      </UFormField>
      <UFormField
        class="dark"
        label="Teléfono"
        required
        :error="errores.telefono"
      >
        <UInput
          v-model="form.telefono"
          placeholder="3001234567"
          class="w-full dark"
          size="lg"
        />
      </UFormField>
      <UFormField
        class="dark"
        label="Correo electrónico"
        :error="errores.email"
      >
        <UInput
          v-model="form.email"
          type="email"
          placeholder="tu@correo.com"
          class="w-full dark"
          size="lg"
        />
      </UFormField>
    </div>

    <UFormField
      class="dark"
      label="¿Para qué necesitas el préstamo?"
      required
      :error="errores.motivo"
    >
      <UTextarea
        v-model="form.motivo"
        :rows="3"
        placeholder="Ej: Capital de trabajo para mi negocio..."
        class="w-full dark"
      />
    </UFormField>

    <UAlert
      v-if="error"
      icon="i-lucide-alert-triangle"
      color="error"
      :title="error"
    />

    <p class="text-xs leading-relaxed text-white/40">
      Al enviar este formulario autorizas el tratamiento de tus datos personales
      (nombre, cédula y contacto) únicamente para evaluar tu solicitud de préstamo
      y contactarte. No se comparten con terceros y puedes solicitar su eliminación
      respondiendo a nuestro canal de contacto.
    </p>

    <UButton
      type="submit"
      block
      size="lg"
      color="success"
      icon="i-lucide-send"
      :loading="enviando"
      class="justify-center"
    >
      Enviar solicitud
    </UButton>
  </form>
</template>
