<script setup lang="ts">
import { z } from 'zod'
import type { CredencialesEstado } from '~/services/api/whatsapp'
import ConfirmDialog from '~/components/ui/ConfirmDialog.vue'
import {
  getCredencialesWhatsapp,
  guardarCredencialesWhatsapp,
  eliminarCredencialesWhatsapp,
  probarConexionWhatsapp
} from '~/services/api/whatsapp'

const toast = useToast()

const schema = z.object({
  access_token: z.string().min(5, 'El token de acceso es obligatorio'),
  phone_number_id: z.string().min(3, 'El número de WhatsApp Business es obligatorio'),
  business_account_id: z.string().optional().transform(v => v || null)
})

type Formulario = z.input<typeof schema>

const estado = ref<CredencialesEstado | null>(null)
const loading = ref(false)
const guardando = ref(false)
const probando = ref(false)
const eliminando = ref(false)
const confirmarEliminar = ref(false)
const errores = ref<Record<string, string>>({})

const formulario = ref<Formulario>({
  access_token: '',
  phone_number_id: '',
  business_account_id: ''
})

const configurado = computed(() => estado.value?.configurado ?? false)
const credenciales = computed(() => estado.value?.credenciales ?? null)
const webhookUrl = computed(() => estado.value?.webhook_url ?? '')

const ESTADOS_CONEXION = {
  conectado: { label: 'Conectado', color: 'success' as const },
  invalidas: { label: 'Credenciales inválidas', color: 'error' as const },
  sin_probar: { label: 'Sin verificar', color: 'warning' as const }
}

const estadoConexion = computed(() => {
  const clave = credenciales.value?.estado_conexion ?? 'sin_probar'
  return ESTADOS_CONEXION[clave as keyof typeof ESTADOS_CONEXION] ?? ESTADOS_CONEXION.sin_probar
})

function fechaValidacion(valor: string | null): string {
  if (!valor) return 'Nunca'
  const fecha = valor.split('T')[0]?.split(' ')[0] ?? valor
  const partes = fecha.split('-')
  return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : fecha
}

async function cargar() {
  loading.value = true
  try {
    estado.value = await getCredencialesWhatsapp()
    formulario.value = {
      access_token: '',
      phone_number_id: credenciales.value?.phone_number_id ?? '',
      business_account_id: credenciales.value?.business_account_id ?? ''
    }
  } catch {
    toast.add({ title: 'No se pudo cargar la configuración de WhatsApp', color: 'error' })
  } finally {
    loading.value = false
  }
}
cargar()

async function guardar() {
  const resultado = schema.safeParse(formulario.value)
  if (!resultado.success) {
    errores.value = {}
    for (const issue of resultado.error.issues) {
      const campo = String(issue.path[0] ?? '')
      errores.value[campo] = issue.message
    }
    return
  }
  errores.value = {}
  guardando.value = true
  try {
    estado.value = await guardarCredencialesWhatsapp({
      proveedor: 'meta_cloud',
      ...resultado.data
    }) as CredencialesEstado
    toast.add({ title: 'Credenciales de WhatsApp guardadas', color: 'success' })
    formulario.value.access_token = ''
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'No se pudieron guardar las credenciales', color: 'error' })
  } finally {
    guardando.value = false
  }
}

async function probarConexion() {
  probando.value = true
  try {
    const resultado = await probarConexionWhatsapp()
    if (resultado.ok) {
      toast.add({ title: 'Conexión exitosa con Meta WhatsApp', color: 'success' })
    } else {
      toast.add({ title: `Conexión fallida: ${resultado.detalle || resultado.estado}`, color: 'error' })
    }
    await cargar()
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'No se pudo probar la conexión', color: 'error' })
  } finally {
    probando.value = false
  }
}

async function eliminar() {
  eliminando.value = true
  try {
    await eliminarCredencialesWhatsapp()
    toast.add({ title: 'Credenciales eliminadas', color: 'success' })
    await cargar()
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'No se pudieron eliminar las credenciales', color: 'error' })
  } finally {
    eliminando.value = false
    confirmarEliminar.value = false
  }
}
</script>

<template>
  <div class="space-y-4 max-w-2xl">
    <UAlert
      icon="i-lucide-info"
      color="info"
      title="WhatsApp Business API (Meta)"
      description="Ingresa las credenciales de tu aplicación de Meta for Developers. El token nunca se muestra completo: solo se guarda de forma segura."
    />

    <USkeleton
      v-if="loading"
      class="h-72 rounded-xl"
    />

    <UCard v-else>
      <template #header>
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <UIcon
              name="i-simple-icons:whatsapp"
              class="text-primary size-5"
            />
            <h3 class="font-bold">
              Credenciales de WhatsApp
            </h3>
          </div>
          <UBadge
            :color="estadoConexion.color"
            variant="subtle"
          >
            {{ estadoConexion.label }}
          </UBadge>
        </div>
      </template>

      <div class="space-y-4">
        <UFormField
          label="Token de acceso"
          description="Token de acceso de la app de Meta (WhatsApp Cloud API)."
          :error="errores.access_token || undefined"
        >
          <UInput
            v-model="formulario.access_token"
            type="password"
            class="w-full"
            :placeholder="configurado ? credenciales?.access_token_mascara : 'EAAblh...'"
          />
        </UFormField>

        <UFormField
          label="Número de WhatsApp Business"
          description="Phone Number ID del número de WhatsApp Business (Meta)."
          :error="errores.phone_number_id || undefined"
        >
          <UInput
            v-model="formulario.phone_number_id"
            type="text"
            class="w-full"
            placeholder="1481484458376964"
          />
        </UFormField>

        <UFormField
          label="ID de cuenta de negocio"
          description="WhatsApp Business Account ID (opcional)."
          :error="errores.business_account_id || undefined"
        >
          <UInput
            v-model="formulario.business_account_id"
            type="text"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="URL de Webhook"
          description="Registra esta URL en Meta → WhatsApp → Configuration → Webhook."
        >
          <UInput
            :model-value="webhookUrl"
            type="text"
            class="w-full font-mono text-xs"
            disabled
          />
        </UFormField>

        <UAlert
          v-if="credenciales?.detalle_validacion"
          :color="credenciales.estado_conexion === 'conectado' ? 'success' : 'error'"
          icon="i-lucide-shield-check"
        >
          <template #description>
            Última verificación: {{ fechaValidacion(credenciales.ultima_validacion) }} — {{ credenciales.detalle_validacion }}
          </template>
        </UAlert>
      </div>

      <template #footer>
        <div class="flex flex-wrap gap-2">
          <UButton
            label="Guardar credenciales"
            color="primary"
            icon="i-lucide-save"
            :loading="guardando"
            @click="guardar"
          />
          <UButton
            label="Probar conexión"
            color="neutral"
            variant="outline"
            icon="i-lucide-plug-zap"
            :loading="probando"
            :disabled="!configurado"
            @click="probarConexion"
          />
          <UButton
            v-if="configurado"
            label="Eliminar"
            color="error"
            variant="ghost"
            icon="i-lucide-trash-2"
            :loading="eliminando"
            @click="() => {confirmarEliminar = true}"
          />
        </div>
      </template>
    </UCard>

    <ConfirmDialog
      :open="confirmarEliminar"
      titulo="Eliminar credenciales de WhatsApp"
      mensaje="¿Eliminar las credenciales guardadas? Los envíos automáticos dejarán de funcionar hasta que las vuelvas a configurar."
      :loading="eliminando"
      @update:open="(v: boolean) => !v && (confirmarEliminar = false)"
      @confirmar="eliminar"
    />
  </div>
</template>
