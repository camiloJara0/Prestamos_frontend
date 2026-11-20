<script setup lang="ts">
import { z } from 'zod'

definePageMeta({
  layout: 'auth',
  middleware: 'guest'
})

const auth = useAuthStore()
const toast = useToast()

const email = ref('')
const password = ref('')
const mostrarPassword = ref(false)
const enviando = ref(false)
const errorForm = ref<string | null>(null)
const errores = ref<Record<string, string>>({})

const schema = z.object({
  email: z.string().email('Ingresa un email válido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres')
})

function validar() {
  const resultado = schema.safeParse({ email: email.value, password: password.value })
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

async function ingresar() {
  errorForm.value = null
  if (!validar()) return
  enviando.value = true
  try {
    await auth.login(email.value, password.value)
    toast.add({ title: 'Bienvenido', color: 'success' })
    if (auth.isAdmin) {
      await navigateTo('/backoffice')
    } else {
      await navigateTo('/')
    }
  } catch (e) {
    const err = e as { status: number, detail: string }
    if (err.status === 401) {
      errorForm.value = 'Email o contraseña incorrectos'
    } else {
      errorForm.value = err.detail || 'No se pudo iniciar sesión. Intenta nuevamente.'
    }
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div class="w-full max-w-md mx-auto">
    <!-- Encabezado (mobile: muestra la marca) -->
    <div class="lg:hidden flex items-center gap-3 mb-6 justify-center">
      <div class="w-11 h-11 rounded-2xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center">
        <AppLogo />
      </div>
      <div class="text-left">
        <p class="font-display font-bold text-lg leading-tight">
          LoanSoft
        </p>
        <p class="text-[11px] uppercase tracking-widest text-gray-500">
          Gestión de préstamos
        </p>
      </div>
    </div>

    <div class="rounded-3xl border border-black/5 dark:border-white/10 bg-white dark:bg-gray-900 shadow-xl shadow-black/5 dark:shadow-black/30 p-6 sm:p-8">
      <div class="mb-6">
        <span class="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-primary-600 dark:text-primary-400 bg-primary-500/10 border border-primary-500/20 rounded-full px-3 py-1">
          <UIcon
            name="i-lucide-shield-check"
            class="w-3.5 h-3.5"
          />
          Acceso seguro
        </span>
        <h1 class="font-display text-2xl font-bold mt-4">
          Bienvenido de nuevo
        </h1>
        <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Ingresa a tu panel de préstamos y cobranza.
        </p>
      </div>

      <UAlert
        v-if="errorForm"
        class="mb-5"
        color="error"
        icon="i-lucide-circle-alert"
        :title="errorForm"
      />

      <form
        class="space-y-4"
        @submit.prevent="ingresar"
      >
        <UFormField
          label="Email"
          :error="errores.email"
        >
          <UInput
            v-model="email"
            type="email"
            placeholder="tu@email.com"
            icon="i-lucide-mail"
            autocomplete="email"
            size="lg"
            class="w-full"
            :ui="{ root: 'w-full' }"
          />
        </UFormField>

        <UFormField
          label="Contraseña"
          :error="errores.password"
        >
          <UInput
            v-model="password"
            :type="mostrarPassword ? 'text' : 'password'"
            placeholder="••••••••"
            icon="i-lucide-lock"
            autocomplete="current-password"
            size="lg"
            class="w-full"
            :ui="{ root: 'w-full', trailing: 'pe-1.5' }"
          >
            <template #trailing>
              <UButton
                :color="mostrarPassword ? 'primary' : 'neutral'"
                variant="ghost"
                :icon="mostrarPassword ? 'i-lucide-eye-off' : 'i-lucide-eye'"
                size="xs"
                square
                :aria-label="mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                @click="() => {mostrarPassword = !mostrarPassword}"
              />
            </template>
          </UInput>
        </UFormField>

        <div class="flex items-center justify-end -mt-1">
          <NuxtLink
            to="/recuperar"
            class="text-xs font-medium text-gray-500 hover:text-primary-600 dark:text-gray-400 dark:hover:text-primary-400"
          >
            ¿Olvidaste tu contraseña?
          </NuxtLink>
        </div>

        <UButton
          type="submit"
          block
          color="primary"
          size="lg"
          icon="i-lucide-arrow-right"
          :loading="enviando"
          class="font-semibold"
        >
          Ingresar al panel
        </UButton>

        <div class="relative flex items-center gap-3 py-1">
          <span class="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
          <span class="text-[11px] uppercase tracking-wider text-gray-400 dark:text-gray-500">
            o
          </span>
          <span class="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
        </div>

        <NuxtLink
          to="/solicitud"
          class="block w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 px-4 py-3 text-center text-sm font-semibold text-gray-700 dark:text-gray-200 hover:border-primary-500/40 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
        >
          Simula tu préstamo sin cuenta →
        </NuxtLink>
      </form>
    </div>

    <p class="mt-5 text-center text-[11px] text-gray-400 dark:text-gray-500 flex items-center justify-center gap-1.5">
      <UIcon
        name="i-lucide-lock-keyhole"
        class="w-3.5 h-3.5"
      />
      Conexión cifrada · Tu información está protegida
    </p>

    <p class="mt-4 text-center">
      <NuxtLink
        to="/landing"
        class="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline"
      >
        <UIcon
          name="i-lucide-sparkles"
          class="w-3.5 h-3.5"
        />
        Conocer el sistema
      </NuxtLink>
    </p>
  </div>
</template>
