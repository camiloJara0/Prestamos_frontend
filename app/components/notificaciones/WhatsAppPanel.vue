<script setup lang="ts">
interface CredencialesOut {
  proveedor: string
  phone_number_id: string
  business_account_id: string | null
  access_token_mascara: string
  api_key_definida: boolean
  estado_conexion: string
  ultima_validacion: string | null
  detalle_validacion: string | null
}

const toast = useToast()

const configurado = ref(false)
const modo = ref<'corporativo' | 'propio'>('corporativo')
const credenciales = ref<CredencialesOut | null>(null)
const cargando = ref(true)
const guardando = ref(false)
const probando = ref(false)
const resultadoPrueba = ref<{ ok: boolean, estado: string, detalle: string } | null>(null)

const form = reactive({
  proveedor: 'meta_cloud',
  access_token: '',
  phone_number_id: '',
  business_account_id: '',
  api_key: ''
})

async function cargar() {
  cargando.value = true
  try {
    const res = await useApi().apiGet<{ configurado: boolean, modo: string, credenciales: CredencialesOut | null }>('/whatsapp/credenciales')
    configurado.value = res.configurado
    modo.value = res.modo as 'corporativo' | 'propio'
    credenciales.value = res.credenciales
    if (res.credenciales) {
      form.proveedor = res.credenciales.proveedor
      form.phone_number_id = res.credenciales.phone_number_id
      form.business_account_id = res.credenciales.business_account_id ?? ''
    }
  } catch {
    toast.add({ title: 'No se pudo cargar la configuración de WhatsApp', color: 'error' })
  } finally {
    cargando.value = false
  }
}
cargar()

async function guardar() {
  if (form.access_token.trim().length < 5 || form.phone_number_id.trim().length < 3) {
    toast.add({ title: 'Access Token y Phone Number ID son obligatorios', color: 'warning' })
    return
  }
  guardando.value = true
  try {
    const res = await useApi().apiPut<{ credenciales: CredencialesOut }>('/whatsapp/credenciales', {
      proveedor: form.proveedor,
      access_token: form.access_token.trim(),
      phone_number_id: form.phone_number_id.trim(),
      business_account_id: form.business_account_id.trim() || null,
      api_key: form.api_key.trim() || null
    })
    credenciales.value = res.credenciales
    configurado.value = true
    modo.value = 'propio'
    form.access_token = ''
    form.api_key = ''
    toast.add({ title: 'Credenciales guardadas (sin probar)', color: 'success' })
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudieron guardar las credenciales', color: 'error' })
  } finally {
    guardando.value = false
  }
}

async function probarConexion() {
  probando.value = true
  resultadoPrueba.value = null
  try {
    const res = await useApi().apiPost<{ ok: boolean, estado: string, detalle: string }>('/whatsapp/probar-conexion', {
      access_token: form.access_token.trim() || null,
      phone_number_id: form.phone_number_id.trim() || null
    })
    resultadoPrueba.value = res
    toast.add({
      title: res.ok ? 'Conexión exitosa' : 'Conexión fallida',
      description: res.detalle,
      color: res.ok ? 'success' : 'error'
    })
    await cargar()
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo probar la conexión', color: 'error' })
  } finally {
    probando.value = false
  }
}

async function eliminar() {
  try {
    await useApi().apiDelete<{ message: string }>('/whatsapp/credenciales')
    toast.add({ title: 'Credenciales eliminadas', color: 'success' })
    configurado.value = false
    modo.value = 'corporativo'
    credenciales.value = null
  } catch {
    toast.add({ title: 'No se pudieron eliminar', color: 'error' })
  }
}

const colorEstado: Record<string, string> = {
  conectado: 'success',
  invalidas: 'error',
  sin_probar: 'warning'
}
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex items-center justify-between gap-3">
        <div>
          <h3 class="font-bold flex items-center gap-2">
            <UIcon
              name="i-lucide-message-circle"
              class="text-success"
            />
            WhatsApp Business
          </h3>
          <p class="text-xs text-gray-500 dark:text-gray-400">
            Modo actual: {{ modo === 'propio' ? 'cuenta propia' : 'cuenta corporativa de la empresa' }}
          </p>
        </div>
        <UBadge
          v-if="credenciales"
          :color="(colorEstado[credenciales.estado_conexion] ?? 'neutral') as never"
          variant="subtle"
        >
          {{ credenciales.estado_conexion }}
        </UBadge>
      </div>
    </template>

    <USkeleton
      v-if="cargando"
      class="h-40 rounded-lg"
    />

    <div
      v-else
      class="space-y-4 text-sm"
    >
      <UAlert
        color="info"
        variant="subtle"
        icon="i-lucide-info"
        title="Dos modos disponibles"
        description="Cuenta corporativa: la empresa administra las credenciales y tú solo consumes el servicio. Cuenta propia: configura tus credenciales de WhatsApp Business Cloud API (Meta) y valida la conexión."
      />

      <div
        v-if="credenciales"
        class="rounded-lg border border-gray-200 dark:border-gray-700 p-3 space-y-1"
      >
        <p><span class="font-medium">Token:</span> {{ credenciales.access_token_mascara }}</p>
        <p><span class="font-medium">Phone Number ID:</span> {{ credenciales.phone_number_id }}</p>
        <p v-if="credenciales.business_account_id">
          <span class="font-medium">Business Account ID:</span> {{ credenciales.business_account_id }}
        </p>
        <p v-if="credenciales.ultima_validacion">
          <span class="font-medium">Última validación:</span>
          {{ new Date(credenciales.ultima_validacion).toLocaleString('es-CO') }}
          — {{ credenciales.detalle_validacion }}
        </p>
        <div class="flex gap-2 pt-2">
          <UButton
            label="Probar conexión"
            icon="i-lucide-plug"
            color="primary"
            variant="outline"
            size="sm"
            :loading="probando"
            @click="probarConexion"
          />
          <UButton
            label="Eliminar"
            icon="i-lucide-trash-2"
            color="error"
            variant="ghost"
            size="sm"
            @click="eliminar"
          />
        </div>
      </div>

      <div class="space-y-3">
        <p class="text-xs font-semibold uppercase tracking-wider text-gray-500">
          {{ configurado ? 'Actualizar credenciales' : 'Configurar cuenta propia' }}
        </p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <UFormField label="Access Token *">
            <UInput
              v-model="form.access_token"
              class="w-full"
              type="password"
              :placeholder="configurado ? credenciales?.access_token_mascara : 'EAAG...'"
            />
          </UFormField>
          <UFormField label="Phone Number ID *">
            <UInput
              v-model="form.phone_number_id"
              class="w-full"
              placeholder="1234567890"
            />
          </UFormField>
          <UFormField label="Business Account ID (opcional)">
            <UInput
              v-model="form.business_account_id"
              class="w-full"
              placeholder="102293..."
            />
          </UFormField>
          <UFormField label="API Key (si el proveedor la requiere)">
            <UInput
              v-model="form.api_key"
              class="w-full"
              type="password"
              placeholder="Opcional"
            />
          </UFormField>
        </div>
        <div class="flex flex-wrap gap-2">
          <UButton
            label="Guardar credenciales"
            icon="i-lucide-save"
            color="primary"
            :loading="guardando"
            @click="guardar"
          />
          <UButton
            label="Probar conexión"
            icon="i-lucide-plug"
            color="neutral"
            variant="outline"
            :loading="probando"
            @click="probarConexion"
          />
        </div>
      </div>

      <UAlert
        v-if="resultadoPrueba && !resultadoPrueba.ok"
        color="error"
        variant="subtle"
        icon="i-lucide-alert-circle"
        title="Error de conexión"
        :description="resultadoPrueba.detalle"
      />
    </div>
  </UCard>
</template>
