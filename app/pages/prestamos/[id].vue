<script setup lang="ts">
import type { PrestamoCuota } from '#shared/types/prestamo_cuota'
import { usePrestamos } from '~/composables/domain/usePrestamos'
import StatCard from '~/components/ui/StatCard.vue'
import EstadoBadge from '~/components/ui/EstadoBadge.vue'
import PrestamoTabs from '~/components/prestamos/PrestamoTabs.vue'
import PrestamoPagoModal from '~/components/prestamos/PrestamoPagoModal.vue'
import PrestamoPagoOnlineModal from '~/components/prestamos/PrestamoPagoOnlineModal.vue'
import RenovarModal from '~/components/prestamos/RenovarModal.vue'
import MarcarPerdidoModal from '~/components/prestamos/MarcarPerdidoModal.vue'
import AjustarCapitalModal from '~/components/prestamos/AjustarCapitalModal.vue'
import ReestructurarModal from '~/components/prestamos/ReestructurarModal.vue'
import AbonoModal from '~/components/prestamos/AbonoModal.vue'
import { enviarWhatsappCliente } from '~/services/api/whatsapp'

definePageMeta({
  middleware: 'auth'
})

const route = useRoute()
const router = useRouter()
const toast = useToast()
const auth = useAuthStore()
const formateo = useFormatters()

const prestamoId = computed(() => Number(route.params.id))

const { detalle, loading, error, byId, renovar, marcarPerdido, ajustarCapital, reestructurar } = usePrestamos()

const renovarAbierto = ref(false)
const perdidoAbierto = ref(false)
const pagoAbierto = ref(false)
const ajustarAbierto = ref(false)
const reestructurarAbierto = ref(false)
const abonoAbierto = ref(false)
const pagoOnlineAbierto = ref(false)
const cuotaSeleccionada = ref<PrestamoCuota | null>(null)

async function inicializar() {
  await byId(prestamoId.value)
}
inicializar()

const prestamo = computed(() => detalle.value)
const esActivo = computed(() => prestamo.value?.estado === 'activo')

// Envío manual por WhatsApp desde la ficha del préstamo (al cliente asociado)
const waAbierto = ref(false)
const waCuerpo = ref('')
const waEnviando = ref(false)
const waTelefonoOk = computed(() => (prestamo.value?.cliente?.telefono ?? '').trim().length >= 7)

function abrirWa() {
  waCuerpo.value = ''
  waAbierto.value = true
}

async function enviarWa() {
  const clienteId = prestamo.value?.cliente?.id
  if (!clienteId || !waCuerpo.value.trim()) return
  waEnviando.value = true
  try {
    const res = await enviarWhatsappCliente(clienteId, waCuerpo.value.trim())
    if (res.estado === 'enviado') {
      toast.add({ title: 'Mensaje enviado por WhatsApp', description: `Destinatario: ${res.destinatario}`, color: 'success' })
      waAbierto.value = false
    } else {
      toast.add({ title: 'No se pudo enviar', description: res.motivo ?? undefined, color: 'error' })
    }
  } catch (e) {
    toast.add({ title: (e as { detail?: string }).detail ?? 'No se pudo enviar por WhatsApp', color: 'error' })
  } finally {
    waEnviando.value = false
  }
}

function abrirPagoCuota(cuota: PrestamoCuota) {
  cuotaSeleccionada.value = cuota
  pagoAbierto.value = true
}

function abrirPagoGeneral() {
  cuotaSeleccionada.value = null
  pagoAbierto.value = true
}

function abrirPagoOnline(cuota: PrestamoCuota) {
  cuotaSeleccionada.value = cuota
  pagoOnlineAbierto.value = true
}

async function confirmarRenovar(data: { porcentaje_interes: number, numero_cuotas: number, abono: number, fecha_renovacion: string, monto_nuevo: number, observaciones?: string | null }) {
  try {
    const nuevo = await renovar(prestamoId.value, {
      porcentaje_interes: data.porcentaje_interes,
      numero_cuotas: data.numero_cuotas,
      abono: data.abono,
      fecha_renovacion: data.fecha_renovacion,
      monto_nuevo: data.monto_nuevo,
      observaciones: data.observaciones
    })
    toast.add({ title: `Préstamo renovado · nuevo préstamo #${nuevo.id}`, color: 'success' })
    renovarAbierto.value = false
    await router.push(`/prestamos/${nuevo.id}`)
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'No se pudo renovar el préstamo', color: 'error' })
    renovarAbierto.value = false
  }
}

async function confirmarPerdido(data: { motivo?: string | null, fecha: string }) {
  try {
    await marcarPerdido(prestamoId.value, data)
    toast.add({ title: 'Préstamo marcado como perdido', color: 'success' })
    perdidoAbierto.value = false
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'No se pudo marcar el préstamo', color: 'error' })
  }
}

async function despuesDePago() {
  cuotaSeleccionada.value = null
  await byId(prestamoId.value)
}

async function confirmarAjustar(nuevoCapital: number) {
  try {
    await ajustarCapital(prestamoId.value, nuevoCapital)
    toast.add({ title: 'Capital ajustado y cuotas recalculadas', color: 'success' })
    ajustarAbierto.value = false
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'No se pudo ajustar el capital', color: 'error' })
    ajustarAbierto.value = false
  }
}

async function confirmarReestructurar(data: { numero_cuotas: number, porcentaje_interes: number, fecha_inicio: string, motivo: string }) {
  try {
    const reest = await reestructurar(prestamoId.value, data)
    toast.add({ title: `Plan reestructurado: ${reest.numero_cuotas} cuotas de ${formateo.formatoMoneda(reest.valor_cuota)}`, color: 'success' })
    reestructurarAbierto.value = false
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'No se pudo reestructurar el préstamo', color: 'error' })
    reestructurarAbierto.value = false
  }
}
</script>

<template>
  <div class="p-4 sm:p-6 space-y-6">
    <div v-if="loading">
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <USkeleton
          v-for="i in 8"
          :key="i"
          class="h-24 w-full"
        />
      </div>
    </div>

    <div
      v-else-if="error"
      class="flex flex-col items-center gap-3 py-10"
    >
      <UIcon
        name="i-lucide-alert-triangle"
        class="text-3xl text-error"
      />
      <p class="text-sm text-gray-500">
        {{ error }}
      </p>
      <UButton
        color="primary"
        variant="outline"
        size="sm"
        icon="i-lucide-refresh-cw"
        @click="inicializar"
      >
        Reintentar
      </UButton>
    </div>

    <template v-else-if="prestamo">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <UButton
            icon="i-lucide-arrow-left"
            color="neutral"
            variant="ghost"
            @click="() => { router.push('/prestamos') }"
          />
          <div>
            <h1 class="text-2xl font-bold">
              Préstamo #{{ prestamo.id }}
            </h1>
            <p class="text-sm text-gray-500">
              {{ prestamo.cliente?.nombre }} · C.C {{ prestamo.cliente?.cedula }}
            </p>
          </div>
          <EstadoBadge
            entidad="prestamo"
            :estado="prestamo.estado"
          />
          <UButton
            v-if="prestamo.cliente?.id"
            label="Conversación"
            icon="i-lucide-messages-square"
            color="neutral"
            variant="outline"
            size="sm"
            :to="`/notificaciones?tab=conversaciones&cliente=${prestamo.cliente.id}`"
            :disabled="!waTelefonoOk"
            :title="waTelefonoOk ? 'Abrir conversación de WhatsApp' : 'El cliente no tiene teléfono registrado'"
          />
        </div>
        <div
          v-if="esActivo"
          class="flex gap-2"
        >
          <UButton
            color="primary"
            icon="i-lucide-credit-card"
            @click="abrirPagoGeneral"
          >
            <p class="md:block hidden">
              Registrar pago
            </p>
          </UButton>
          <UButton
            color="primary"
            variant="outline"
            icon="i-lucide-hand-coins"
            :title="'Abono extraordinario (reduce el plazo)'"
            @click="() => { abonoAbierto = true }"
          >
            <p class="md:block hidden">
              Abono
            </p>
          </UButton>
          <UButton
            color="success"
            variant="outline"
            icon="i-lucide-message-circle"
            :disabled="!waTelefonoOk"
            :title="waTelefonoOk ? 'Enviar mensaje al cliente' : 'El cliente no tiene teléfono registrado'"
            @click="abrirWa"
          >
            <p class="md:block hidden">
              WhatsApp
            </p>
          </UButton>
          <UButton
            color="primary"
            icon="i-lucide-refresh-cw"
            variant="outline"
            @click="() => { renovarAbierto = true }"
          >
            Renovar
          </UButton>
          <UButton
            color="error"
            variant="outline"
            icon="i-lucide-flag"
            @click="() => { perdidoAbierto = true }"
          >
            <p class="md:block hidden">
              Perdido
            </p>
          </UButton>
          <UButton
            v-if="auth.esGestion"
            color="neutral"
            variant="outline"
            icon="i-lucide-coins"
            @click="() => { ajustarAbierto = true }"
          >
            <p class="md:block hidden">
              Ajustar capital
            </p>
          </UButton>
          <UButton
            v-if="auth.esGestion"
            color="warning"
            variant="outline"
            icon="i-lucide-refresh-ccw"
            @click="() => { reestructurarAbierto = true }"
          >
            Reestructurar
          </UButton>
        </div>
      </div>

      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          titulo="Capital prestado"
          :valor="formateo.formatoMoneda(prestamo.capital_prestado)"
          icono="i-lucide-coins"
        />
        <StatCard
          titulo="Interés total"
          :valor="formateo.formatoMoneda(prestamo.interes_total)"
          icono="i-lucide-percent"
        />
        <StatCard
          titulo="Monto total"
          :valor="formateo.formatoMoneda(prestamo.monto_total)"
          icono="i-lucide-banknote"
        />
        <StatCard
          titulo="Saldo pendiente"
          :valor="formateo.formatoMoneda(prestamo.saldo_pendiente)"
          icono="i-lucide-wallet"
          color="warning"
        />
        <StatCard
          titulo="Valor cuota"
          :valor="formateo.formatoMoneda(prestamo.valor_cuota)"
          icono="i-lucide-calendar"
        />
        <StatCard
          titulo="N° cuotas"
          :valor="String(prestamo.numero_cuotas)"
          icono="i-lucide-hash"
        />
        <StatCard
          titulo="Fecha préstamo"
          :valor="formateo.formatoFecha(prestamo.fecha_prestamo)"
          icono="i-lucide-calendar-check"
        />
        <StatCard
          titulo="Interés mensual"
          :valor="formateo.formatoPorcentaje(prestamo.porcentaje_interes)"
          icono="i-lucide-percent"
        />
        <StatCard
          v-if="(prestamo.mora_vigente ?? 0) > 0"
          titulo="Mora vigente"
          :valor="formateo.formatoMoneda(prestamo.mora_vigente)"
          icono="i-lucide-alert-triangle"
          color="error"
          footer="Acumulada al día de hoy"
        />
      </div>

      <PrestamoTabs
        :prestamo="prestamo"
        @pagar="abrirPagoCuota"
        @pago-online="abrirPagoOnline"
      />
    </template>

    <!-- Modal de envío manual por WhatsApp al cliente del préstamo -->
    <UModal
      :open="waAbierto"
      @update:open="waAbierto = $event"
    >
      <template #title>
        Enviar WhatsApp a {{ prestamo?.cliente?.nombre }}
      </template>
      <template #body>
        <UFormField
          label="Mensaje"
          hint="Admite variables {{cliente_nombre}}, {{prestamo_monto}}, {{empresa_nombre}}, etc."
        >
          <UTextarea
            v-model="waCuerpo"
            :rows="5"
            class="w-full"
            placeholder="Hola {{cliente_nombre}}, ..."
          />
        </UFormField>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 w-full">
          <UButton
            label="Cancelar"
            color="neutral"
            variant="outline"
            @click="waAbierto = false"
          />
          <UButton
            label="Enviar"
            icon="i-lucide-send"
            color="success"
            :loading="waEnviando"
            :disabled="!waCuerpo.trim()"
            @click="enviarWa"
          />
        </div>
      </template>
    </UModal>

    <PrestamoPagoModal
      v-model:open="pagoAbierto"
      :prestamo="prestamo"
      :cuota="cuotaSeleccionada"
      @pagado="despuesDePago"
    />
    <AbonoModal
      v-model:open="abonoAbierto"
      :prestamo="prestamo"
      @abonado="despuesDePago"
    />

    <PrestamoPagoOnlineModal
      :open="pagoOnlineAbierto"
      :cuota="cuotaSeleccionada"
      @update:open="pagoOnlineAbierto = $event"
      @pagado="despuesDePago"
    />

    <RenovarModal
      :open="renovarAbierto"
      :prestamo="prestamo"
      @update:open="renovarAbierto = $event"
      @confirmar="confirmarRenovar"
    />

    <MarcarPerdidoModal
      :open="perdidoAbierto"
      :prestamo="prestamo"
      @update:open="perdidoAbierto = $event"
      @confirmar="confirmarPerdido"
    />

    <AjustarCapitalModal
      :open="ajustarAbierto"
      :prestamo="prestamo"
      @update:open="ajustarAbierto = $event"
      @confirmar="confirmarAjustar"
    />

    <ReestructurarModal
      :open="reestructurarAbierto"
      :prestamo="prestamo"
      @update:open="reestructurarAbierto = $event"
      @confirmar="confirmarReestructurar"
    />
  </div>
</template>
