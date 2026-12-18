<script setup lang="ts">
import type { ConversacionDetalle, ConversacionMensaje, ConversacionResumen, PlantillaMeta } from '#shared/types/whatsapp'
import {
  enviarPlantillaMeta,
  enviarWhatsappCliente,
  getConversacion,
  getConversacionPorCliente,
  getConversaciones,
  getPlantillasMeta,
  marcarConversacionLeida
} from '~/services/api/whatsapp'
import EmptyState from '~/components/ui/EmptyState.vue'

const toast = useToast()
const auth = useAuthStore()
const route = useRoute()

const hilos = ref<ConversacionResumen[]>([])
const cargandoHilos = ref(false)
const errorHilos = ref(false)
const busqueda = ref('')

const telefonoSeleccionado = ref<string | null>(null)
const usuarioSeleccionado = ref<number | null>(null)
const sinUsuarioSeleccionado = ref(false)
const hilo = ref<ConversacionDetalle | null>(null)
const cargandoHilo = ref(false)
const errorHilo = ref(false)
const contenedorMensajes = ref<HTMLElement | null>(null)

const plantillasMeta = ref<PlantillaMeta[]>([])
const cargandoPlantillas = ref(false)
const plantillaSeleccionada = ref<string | undefined>(undefined)
const mensajeTexto = ref('')
const enviandoMensaje = ref(false)
const deadlineVentana = ref<number | null>(null)
const ahoraMs = ref(Date.now())

let solicitudHilo = 0
let temporizador: ReturnType<typeof setInterval> | null = null
let temporizadorReloj: ReturnType<typeof setInterval> | null = null

// ---------------------------------------------------------------------------
// Utilidades de formato
// ---------------------------------------------------------------------------
function detalleError(e: unknown, defecto: string): string {
  const detalle = (e as { detail?: string } | null)?.detail
  return typeof detalle === 'string' && detalle.trim() ? detalle : defecto
}

function normalizar(texto?: string | null): string {
  return (texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

/** El backend serializa datetimes UTC sin zona; se interpretan como UTC. */
function parsearFechaUtc(fecha?: string | null): Date | null {
  if (!fecha) return null
  const texto = String(fecha).trim()
  const sinZona = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(texto)
    && !/(?:z|[+-]\d{2}:?\d{2})$/i.test(texto)
  const fechaObj = new Date(sinZona ? `${texto.replace(' ', 'T')}Z` : texto)
  return Number.isNaN(fechaObj.getTime()) ? null : fechaObj
}

function claveDia(fecha: Date): string {
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`
}

function fechaLocalCorta(fecha: Date): string {
  return `${String(fecha.getDate()).padStart(2, '0')}/${String(fecha.getMonth() + 1).padStart(2, '0')}/${fecha.getFullYear()}`
}

function horaCorta(fecha?: string | null): string {
  const f = parsearFechaUtc(fecha)
  if (!f) return ''
  return `${String(f.getHours()).padStart(2, '0')}:${String(f.getMinutes()).padStart(2, '0')}`
}

function diasDeDiferencia(fecha: Date, referencia: Date): number {
  const a = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate())
  const b = new Date(referencia.getFullYear(), referencia.getMonth(), referencia.getDate())
  return Math.round((b.getTime() - a.getTime()) / 86400000)
}

function etiquetaDia(fecha?: string | null): string {
  const f = parsearFechaUtc(fecha)
  if (!f) return ''
  const dif = diasDeDiferencia(f, new Date())
  if (dif === 0) return 'Hoy'
  if (dif === 1) return 'Ayer'
  return fechaLocalCorta(f)
}

function etiquetaFechaHilo(fecha?: string | null): string {
  const f = parsearFechaUtc(fecha)
  if (!f) return ''
  const hoy = new Date()
  const dif = diasDeDiferencia(f, hoy)
  if (dif === 0) return horaCorta(fecha)
  if (dif === 1) return 'Ayer'
  const dia = String(f.getDate()).padStart(2, '0')
  const mes = String(f.getMonth() + 1).padStart(2, '0')
  return f.getFullYear() === hoy.getFullYear()
    ? `${dia}/${mes}`
    : `${dia}/${mes}/${String(f.getFullYear()).slice(-2)}`
}

function formatearTelefono(telefono?: string | null): string {
  const digitos = (telefono ?? '').replace(/\D/g, '')
  if (digitos.length >= 12 && digitos.startsWith('57')) {
    const nacional = digitos.slice(-10)
    return `+57 ${nacional.slice(0, 3)} ${nacional.slice(3, 6)} ${nacional.slice(6)}`
  }
  if (digitos.length === 10) {
    return `${digitos.slice(0, 3)} ${digitos.slice(3, 6)} ${digitos.slice(6)}`
  }
  return telefono || '—'
}

function nombreHilo(h: ConversacionResumen): string {
  return h.cliente_nombre || formatearTelefono(h.telefono)
}

function iniciales(nombre?: string | null): string {
  const palabras = (nombre ?? '').trim().split(/\s+/).filter(Boolean)
  if (!palabras.length) return '?'
  const primera = palabras[0] ?? ''
  const segunda = palabras[1] ?? ''
  return `${primera.charAt(0)}${segunda.charAt(0)}`.toUpperCase()
}

function vistaPrevia(h: ConversacionResumen): string {
  const texto = (h.ultimo_mensaje || '').replace(/\s+/g, ' ').trim()
  if (texto) return h.ultima_direccion === 'entrante' ? texto : `Tú: ${texto}`
  return h.ultima_direccion === 'entrante' ? 'Mensaje recibido' : 'Mensaje enviado'
}

function esEntrante(mensaje: ConversacionMensaje): boolean {
  return mensaje.direccion === 'entrante'
}

function etiquetaEstado(estado: string): string {
  return {
    enviado: 'Enviado',
    entregado: 'Entregado',
    leido: 'Leído',
    fallido: 'Fallido',
    omitido: 'Omitido',
    pendiente: 'Pendiente'
  }[estado] ?? estado
}

function iconoEstado(estado: string): string {
  if (estado === 'entregado' || estado === 'leido') return 'i-lucide-check-check'
  if (estado === 'fallido') return 'i-lucide-circle-alert'
  if (estado === 'omitido') return 'i-lucide-circle-minus'
  if (estado === 'pendiente') return 'i-lucide-clock'
  return 'i-lucide-check'
}

function claveHilo(usuarioId: number | null | undefined, telefono: string): string {
  return `${usuarioId ?? 'sin'}:${telefono}`
}

function esSeleccionado(h: ConversacionResumen): boolean {
  return h.telefono === telefonoSeleccionado.value
    && (h.usuario_id ?? null) === (usuarioSeleccionado.value ?? null)
}

function paramsDueno(usuarioId: number | null, sinUsuario: boolean) {
  if (sinUsuario || usuarioId === null) return { sin_usuario: true }
  return { usuario_id: usuarioId }
}

function formatearRestante(segundos: number): string {
  const total = Math.max(0, segundos)
  const horas = Math.floor(total / 3600)
  const minutos = Math.floor((total % 3600) / 60)
  if (horas > 0) return `${horas} h ${minutos} min`
  if (minutos > 0) return `${minutos} min`
  return `${total} s`
}

// ---------------------------------------------------------------------------
// Datos derivados
// ---------------------------------------------------------------------------
const totalRespuestas = computed(() =>
  hilos.value.reduce((total, h) => total + (h.recibidos ?? 0), 0)
)

const totalNoLeidos = computed(() =>
  hilos.value.reduce((total, h) => total + (h.no_leidos ?? 0), 0)
)

const hilosFiltrados = computed(() => {
  const consulta = normalizar(busqueda.value)
  if (!consulta) return hilos.value
  const digitos = busqueda.value.replace(/\D/g, '')
  const consultaDigitos = digitos.length > 10 ? digitos.slice(-10) : digitos
  return hilos.value.filter((h) => {
    const texto = normalizar(`${h.cliente_nombre ?? ''} ${h.usuario_nombre ?? ''} ${h.ultimo_mensaje ?? ''}`)
    if (texto.includes(consulta)) return true
    if (!consultaDigitos) return false
    const digitosTelefono = (h.telefono ?? '').replace(/\D/g, '')
    return digitosTelefono.includes(consultaDigitos)
  })
})

const gruposDia = computed(() => {
  const grupos: { clave: string, etiqueta: string, mensajes: ConversacionMensaje[] }[] = []
  for (const mensaje of hilo.value?.mensajes ?? []) {
    const fecha = parsearFechaUtc(mensaje.fecha)
    const dia = fecha ? claveDia(fecha) : 'sin-fecha'
    const ultimo = grupos[grupos.length - 1]
    if (ultimo && ultimo.clave === dia) {
      ultimo.mensajes.push(mensaje)
    } else {
      grupos.push({ clave: dia, etiqueta: etiquetaDia(mensaje.fecha), mensajes: [mensaje] })
    }
  }
  return grupos
})

const hiloResumen = computed(() =>
  hilos.value.find(h => h.telefono === telefonoSeleccionado.value
    && (h.usuario_id ?? null) === (usuarioSeleccionado.value ?? null)) ?? null
)

const nombreConversacion = computed(() =>
  hilo.value?.cliente?.nombre
  || hiloResumen.value?.cliente_nombre
  || formatearTelefono(telefonoSeleccionado.value)
)

const clienteHilo = computed(() => hilo.value?.cliente ?? null)

const esPropietarioHilo = computed(() => {
  if (!auth.isAdmin) return true
  return hilo.value?.usuario_id != null && hilo.value.usuario_id === auth.user?.id
})

const ventanaAbierta = computed(() => {
  if (!hilo.value?.ventana_24h?.abierta) return false
  if (deadlineVentana.value === null) return false
  return ahoraMs.value < deadlineVentana.value
})

const restanteTexto = computed(() => {
  if (deadlineVentana.value === null) return ''
  return formatearRestante(Math.ceil((deadlineVentana.value - ahoraMs.value) / 1000))
})

const plantillasAprobadas = computed(() =>
  plantillasMeta.value.filter(p =>
    !!p.meta_template_id && String(p.status ?? '').toUpperCase() === 'APPROVED'
  )
)

const opcionesPlantilla = computed(() =>
  plantillasAprobadas.value.map(p => ({
    label: `${p.name} (${p.language})`,
    value: p.meta_template_id as string
  }))
)

// ---------------------------------------------------------------------------
// Carga de datos
// ---------------------------------------------------------------------------
function desplazarAlFinal(forzar = true) {
  nextTick(() => {
    const contenedor = contenedorMensajes.value
    if (!contenedor) return
    const cercaDelFinal = contenedor.scrollHeight - contenedor.scrollTop - contenedor.clientHeight < 120
    if (forzar || cercaDelFinal) contenedor.scrollTop = contenedor.scrollHeight
  })
}

function establecerVentana(detalle: ConversacionDetalle) {
  if (!detalle.ventana_24h?.abierta) {
    deadlineVentana.value = null
    return
  }
  const restante = Number(detalle.ventana_24h.restante_segundos ?? 0)
  if (restante > 0) {
    deadlineVentana.value = Date.now() + restante * 1000
    return
  }
  const expira = parsearFechaUtc(detalle.ventana_24h.expira_en)
  deadlineVentana.value = expira ? expira.getTime() : null
}

async function marcarLeido(
  telefono: string,
  usuarioId: number | null,
  sinUsuario: boolean,
  claveAlCargar: string
) {
  try {
    const res = await marcarConversacionLeida(telefono, paramsDueno(usuarioId, sinUsuario))
    if (claveSeleccionada.value !== claveAlCargar) return
    if (res.actualizados > 0 && hilo.value) {
      hilo.value = {
        ...hilo.value,
        no_leidos: 0,
        mensajes: hilo.value.mensajes.map(m => esEntrante(m) ? { ...m, revisado: true } : m)
      }
    }
    const resumen = hilos.value.find(h => h.telefono === telefono
      && (h.usuario_id ?? null) === (usuarioId ?? null))
    if (resumen && res.actualizados > 0) resumen.no_leidos = 0
  } catch {
    // Marcar leído es best-effort; no debe romper la conversación.
  }
}

const claveSeleccionada = computed(() =>
  telefonoSeleccionado.value
    ? claveHilo(usuarioSeleccionado.value, telefonoSeleccionado.value)
    : null
)

async function cargarHilo(telefono: string, silencioso = false) {
  const token = ++solicitudHilo
  const claveAlCargar = claveHilo(usuarioSeleccionado.value, telefono)
  const esNuevoHilo = hilo.value?.telefono !== telefono
    || (hilo.value?.usuario_id ?? null) !== (usuarioSeleccionado.value ?? null)
  if (esNuevoHilo) hilo.value = null
  if (!silencioso) {
    cargandoHilo.value = true
    errorHilo.value = false
  }
  try {
    const params = {
      limit: 200,
      ...paramsDueno(usuarioSeleccionado.value, sinUsuarioSeleccionado.value)
    }
    const detalle = await getConversacion(telefono, params)
    if (token !== solicitudHilo || claveSeleccionada.value !== claveAlCargar) return
    hilo.value = detalle
    establecerVentana(detalle)
    errorHilo.value = false
    desplazarAlFinal(!silencioso || esNuevoHilo)
    if (detalle.no_leidos > 0 || detalle.mensajes.some(m => esEntrante(m) && !m.revisado)) {
      void marcarLeido(telefono, usuarioSeleccionado.value, sinUsuarioSeleccionado.value, claveAlCargar)
    }
  } catch (e) {
    if (token !== solicitudHilo) return
    errorHilo.value = true
    if (!silencioso) {
      toast.add({
        title: 'No se pudo cargar la conversación',
        description: detalleError(e, 'Intenta de nuevo en unos momentos.'),
        color: 'error'
      })
    }
  } finally {
    if (token === solicitudHilo) cargandoHilo.value = false
  }
}

async function cargarHilos(silencioso = false) {
  if (!silencioso) {
    cargandoHilos.value = true
    errorHilos.value = false
  }
  try {
    hilos.value = await getConversaciones({ limit: 100 })
    errorHilos.value = false
    if (telefonoSeleccionado.value) {
      await cargarHilo(telefonoSeleccionado.value, silencioso)
    }
  } catch (e) {
    if (!silencioso) {
      errorHilos.value = true
      toast.add({
        title: 'No se pudieron cargar las conversaciones',
        description: detalleError(e, 'Intenta de nuevo en unos momentos.'),
        color: 'error'
      })
    }
  } finally {
    if (!silencioso) cargandoHilos.value = false
  }
}

async function cargarPlantillasMeta() {
  cargandoPlantillas.value = true
  try {
    plantillasMeta.value = await getPlantillasMeta()
  } catch {
    plantillasMeta.value = []
  } finally {
    cargandoPlantillas.value = false
  }
}

function seleccionar(h: ConversacionResumen) {
  if (esSeleccionado(h) && hilo.value) return
  telefonoSeleccionado.value = h.telefono
  usuarioSeleccionado.value = h.usuario_id ?? null
  sinUsuarioSeleccionado.value = h.usuario_id === null
  plantillaSeleccionada.value = undefined
  mensajeTexto.value = ''
  errorHilo.value = false
  cargarHilo(h.telefono)
}

function volver() {
  solicitudHilo++
  telefonoSeleccionado.value = null
  usuarioSeleccionado.value = null
  sinUsuarioSeleccionado.value = false
  hilo.value = null
  deadlineVentana.value = null
  plantillaSeleccionada.value = undefined
  mensajeTexto.value = ''
  errorHilo.value = false
  cargandoHilo.value = false
}

function refrescarHilo() {
  if (telefonoSeleccionado.value) cargarHilo(telefonoSeleccionado.value)
}

async function abrirClienteDesdeQuery() {
  const raw = route.query.cliente
  if (typeof raw !== 'string' || !raw.trim()) return false
  const clienteId = Number(raw)
  if (!Number.isInteger(clienteId) || clienteId <= 0) return false
  try {
    const detalle = await getConversacionPorCliente(clienteId, { limit: 200 })
    if (!detalle.telefono) {
      toast.add({
        title: 'El cliente no tiene teléfono registrado',
        description: 'Agrega un número al cliente para abrir una conversación de WhatsApp.',
        color: 'warning'
      })
      return true
    }
    const resumen = hilos.value.find(h => h.telefono === detalle.telefono
      && (h.usuario_id ?? null) === (detalle.usuario_id ?? null))
    if (resumen) {
      seleccionar(resumen)
      return true
    }
    solicitudHilo++
    telefonoSeleccionado.value = detalle.telefono
    usuarioSeleccionado.value = detalle.usuario_id
    sinUsuarioSeleccionado.value = detalle.usuario_id === null
    hilo.value = detalle
    establecerVentana(detalle)
    errorHilo.value = false
    desplazarAlFinal(true)
    if (detalle.no_leidos > 0 || detalle.mensajes.some(m => esEntrante(m) && !m.revisado)) {
      const clave = claveHilo(detalle.usuario_id, detalle.telefono)
      void marcarLeido(detalle.telefono, detalle.usuario_id, detalle.usuario_id === null, clave)
    }
    return true
  } catch (e) {
    toast.add({
      title: 'No se pudo abrir la conversación',
      description: detalleError(e, 'Intenta de nuevo en unos momentos.'),
      color: 'error'
    })
    return true
  }
}

async function cargarInicial() {
  await Promise.all([cargarHilos(), cargarPlantillasMeta()])
  if (await abrirClienteDesdeQuery()) return
  if (telefonoSeleccionado.value || !hilos.value.length) return
  if (window.matchMedia('(min-width: 1024px)').matches) {
    const primero = hilos.value.find(h => (h.no_leidos ?? 0) > 0)
      ?? hilos.value.find(h => h.ultimo_estado === 'recibido')
      ?? hilos.value[0]
    if (primero) seleccionar(primero)
  }
}

function refrescarEnSegundoPlano() {
  if (document.visibilityState !== 'visible') return
  cargarHilos(true)
}

async function recargarTrasEnviar() {
  await cargarHilos(true)
}

async function enviarTexto() {
  const texto = mensajeTexto.value.trim()
  const clienteId = clienteHilo.value?.id
  if (!texto || !clienteId || enviandoMensaje.value || !ventanaAbierta.value) return
  enviandoMensaje.value = true
  try {
    const res = await enviarWhatsappCliente(clienteId, texto)
    if (res.estado === 'enviado') {
      mensajeTexto.value = ''
      toast.add({ title: 'Mensaje enviado por WhatsApp', color: 'success' })
      await recargarTrasEnviar()
    } else {
      toast.add({
        title: res.estado === 'omitido' ? 'Mensaje omitido' : 'No se pudo enviar',
        description: res.motivo ?? undefined,
        color: res.estado === 'omitido' ? 'warning' : 'error'
      })
    }
  } catch (e) {
    toast.add({
      title: 'No se pudo enviar por WhatsApp',
      description: detalleError(e, 'Intenta de nuevo en unos momentos.'),
      color: 'error'
    })
  } finally {
    enviandoMensaje.value = false
  }
}

async function enviarPlantilla() {
  const metaId = plantillaSeleccionada.value
  const clienteId = clienteHilo.value?.id
  if (!metaId || !clienteId || enviandoMensaje.value) return
  enviandoMensaje.value = true
  try {
    const res = await enviarPlantillaMeta(metaId, { cliente_id: clienteId })
    if (res.estado === 'enviado') {
      plantillaSeleccionada.value = undefined
      toast.add({ title: 'Plantilla enviada por WhatsApp', color: 'success' })
      await recargarTrasEnviar()
    } else {
      toast.add({
        title: res.estado === 'omitido' ? 'Envío omitido' : 'No se pudo enviar la plantilla',
        description: res.motivo ?? undefined,
        color: res.estado === 'omitido' ? 'warning' : 'error'
      })
    }
  } catch (e) {
    toast.add({
      title: 'No se pudo enviar la plantilla',
      description: detalleError(e, 'Intenta de nuevo en unos momentos.'),
      color: 'error'
    })
  } finally {
    enviandoMensaje.value = false
  }
}

function actualizarReloj() {
  ahoraMs.value = Date.now()
}

onMounted(() => {
  cargarInicial()
  temporizador = setInterval(refrescarEnSegundoPlano, 30000)
  temporizadorReloj = setInterval(actualizarReloj, 1000)
})

onUnmounted(() => {
  if (temporizador) clearInterval(temporizador)
  if (temporizadorReloj) clearInterval(temporizadorReloj)
  temporizador = null
  temporizadorReloj = null
  solicitudHilo++
})
</script>

<template>
  <div class="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(300px,360px)_1fr]">
    <!-- Lista de hilos -->
    <UCard
      :class="telefonoSeleccionado ? 'hidden lg:block' : ''"
      :ui="{ body: 'p-0 sm:p-0' }"
    >
      <template #header>
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <h3 class="font-bold">
              Conversaciones
            </h3>
            <p class="text-xs text-gray-500 dark:text-gray-400">
              Respuestas de tus clientes por WhatsApp
            </p>
          </div>
          <div class="flex shrink-0 items-center gap-1">
            <UBadge
              v-if="totalNoLeidos > 0"
              color="primary"
              variant="subtle"
            >
              {{ totalNoLeidos }} sin leer
            </UBadge>
            <UBadge
              v-else-if="totalRespuestas > 0"
              color="success"
              variant="subtle"
            >
              {{ totalRespuestas }} {{ totalRespuestas === 1 ? 'respuesta' : 'respuestas' }}
            </UBadge>
            <UButton
              icon="i-lucide-refresh-cw"
              color="neutral"
              variant="ghost"
              size="sm"
              :loading="cargandoHilos"
              aria-label="Actualizar conversaciones"
              @click="() => cargarHilos()"
            />
          </div>
        </div>
      </template>

      <div class="border-b border-gray-100 p-3 dark:border-gray-800">
        <UInput
          v-model="busqueda"
          icon="i-lucide-search"
          placeholder="Buscar cliente o número..."
          class="w-full"
        />
      </div>

      <div
        v-if="cargandoHilos && !hilos.length"
        class="space-y-2 p-3"
      >
        <USkeleton
          v-for="i in 5"
          :key="i"
          class="h-16 rounded-xl"
        />
      </div>

      <div
        v-else-if="errorHilos && !hilos.length"
        class="flex flex-col items-center gap-3 p-6 text-center"
      >
        <UIcon
          name="i-lucide-circle-alert"
          class="size-8 text-red-500"
        />
        <p class="text-sm text-gray-600 dark:text-gray-300">
          No se pudieron cargar las conversaciones.
        </p>
        <UButton
          label="Reintentar"
          icon="i-lucide-refresh-cw"
          color="neutral"
          variant="outline"
          @click="() => cargarHilos()"
        />
      </div>

      <EmptyState
        v-else-if="!hilos.length"
        icono="i-lucide-message-square-text"
        titulo="Sin conversaciones"
        descripcion="Cuando tus clientes respondan a un mensaje de WhatsApp, el hilo aparecerá aquí."
      />

      <EmptyState
        v-else-if="!hilosFiltrados.length"
        icono="i-lucide-search-x"
        titulo="Sin resultados"
        descripcion="Ningún cliente o número coincide con la búsqueda."
      />

      <div
        v-else
        class="max-h-[62vh] divide-y divide-gray-100 overflow-y-auto dark:divide-gray-800 lg:max-h-[calc(100vh-350px)]"
      >
        <button
          v-for="h in hilosFiltrados"
          :key="claveHilo(h.usuario_id, h.telefono)"
          type="button"
          class="flex w-full items-start gap-3 px-3 py-3 text-left transition-colors hover:bg-gray-50 focus-visible:bg-gray-50 dark:hover:bg-gray-800/60 dark:focus-visible:bg-gray-800/60"
          :class="esSeleccionado(h)
            ? 'bg-primary/5 ring-1 ring-inset ring-primary/20 dark:bg-primary/10'
            : ''"
          :aria-current="esSeleccionado(h) ? 'true' : undefined"
          @click="seleccionar(h)"
        >
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
            :class="h.ultima_direccion === 'entrante'
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
              : 'bg-primary/10 text-primary'"
            aria-hidden="true"
          >
            <span v-if="h.cliente_nombre">{{ iniciales(h.cliente_nombre) }}</span>
            <UIcon
              v-else
              name="i-lucide-user-round"
              class="size-5"
            />
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <p
                class="truncate text-sm"
                :class="(h.no_leidos ?? 0) > 0 || h.ultimo_estado === 'recibido'
                  ? 'font-semibold text-gray-900 dark:text-white'
                  : 'font-medium text-gray-700 dark:text-gray-300'"
              >
                {{ nombreHilo(h) }}
              </p>
              <span class="ml-auto shrink-0 text-[11px] text-gray-400 dark:text-gray-500">
                {{ etiquetaFechaHilo(h.ultima_fecha) }}
              </span>
            </div>

            <div class="mt-0.5 flex items-center gap-1.5">
              <UIcon
                :name="h.ultimo_estado === 'recibido' ? 'i-lucide-reply' : 'i-lucide-send'"
                class="size-3.5 shrink-0"
                :class="h.ultimo_estado === 'recibido' ? 'text-emerald-500' : 'text-gray-400 dark:text-gray-500'"
              />
              <p
                class="truncate text-xs"
                :class="(h.no_leidos ?? 0) > 0
                  ? 'font-semibold text-gray-800 dark:text-gray-100'
                  : h.ultimo_estado === 'recibido'
                    ? 'font-medium text-gray-700 dark:text-gray-200'
                    : 'text-gray-500 dark:text-gray-400'"
              >
                {{ vistaPrevia(h) }}
              </p>
            </div>

            <div class="mt-1 flex flex-wrap items-center gap-1.5">
              <span class="truncate text-[11px] text-gray-400 dark:text-gray-500">
                {{ h.cliente_nombre ? formatearTelefono(h.telefono) : 'Sin cliente asociado' }}
              </span>
              <UBadge
                v-if="(h.no_leidos ?? 0) > 0"
                color="primary"
                variant="subtle"
                size="sm"
              >
                {{ h.no_leidos }} sin leer
              </UBadge>
              <UBadge
                v-if="h.usuario_id === null && auth.isAdmin"
                color="warning"
                variant="subtle"
                size="sm"
              >
                Sin asignar
              </UBadge>
              <UBadge
                v-else-if="auth.isAdmin && h.usuario_nombre"
                color="neutral"
                variant="subtle"
                size="sm"
              >
                {{ h.usuario_nombre }}
              </UBadge>
            </div>
          </div>
        </button>
      </div>
    </UCard>

    <!-- Hilo seleccionado -->
    <UCard
      v-if="telefonoSeleccionado"
      :ui="{ body: 'p-0 sm:p-0 max-h-[30vh]' }"
    >
      <template #header>
        <div class="flex min-w-0 items-center gap-3">
          <UButton
            icon="i-lucide-arrow-left"
            color="neutral"
            variant="ghost"
            size="sm"
            class="-ml-2 shrink-0 lg:hidden"
            aria-label="Volver a conversaciones"
            @click="volver"
          />
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary"
            aria-hidden="true"
          >
            <span v-if="hilo?.cliente?.nombre || hiloResumen?.cliente_nombre">
              {{ iniciales(hilo?.cliente?.nombre ?? hiloResumen?.cliente_nombre) }}
            </span>
            <UIcon
              v-else
              name="i-lucide-user-round"
              class="size-5"
            />
          </div>
          <div class="min-w-0 flex-1">
            <p class="truncate font-semibold">
              {{ nombreConversacion }}
            </p>
            <p class="flex items-center gap-1.5 truncate text-xs text-gray-500 dark:text-gray-400">
              <UIcon
                name="i-simple-icons:whatsapp"
                class="size-3.5 shrink-0"
              />
              {{ formatearTelefono(telefonoSeleccionado) }}
              <template v-if="auth.isAdmin && hilo?.usuario_id">
                · Prestamista #{{ hilo.usuario_id }}
              </template>
              <template v-else-if="auth.isAdmin && hilo?.usuario_id === null">
                · Sin asignar
              </template>
            </p>
          </div>
          <UButton
            v-if="hilo?.cliente?.id"
            :to="`/clientes/${hilo.cliente.id}`"
            icon="i-lucide-user-round"
            label="Ver ficha"
            color="neutral"
            variant="outline"
            size="xs"
            class="shrink-0"
          />
          <UButton
            icon="i-lucide-refresh-cw"
            color="neutral"
            variant="ghost"
            size="sm"
            class="shrink-0"
            :loading="cargandoHilo"
            aria-label="Actualizar conversación"
            @click="refrescarHilo"
          />
        </div>
      </template>

      <div
        v-if="cargandoHilo && !hilo"
        class="h-[55vh] max-h-160 min-h-[300px] space-y-4 overflow-hidden p-4 lg:h-[calc(100vh-360px)]"
      >
        <div class="flex justify-start">
          <USkeleton class="h-14 w-2/3 rounded-2xl" />
        </div>
        <div class="flex justify-end">
          <USkeleton class="h-16 w-1/2 rounded-2xl" />
        </div>
        <div class="flex justify-start">
          <USkeleton class="h-12 w-3/5 rounded-2xl" />
        </div>
        <div class="flex justify-end">
          <USkeleton class="h-20 w-3/5 rounded-2xl" />
        </div>
      </div>

      <div
        v-else-if="errorHilo && !hilo"
        class="flex min-h-75 flex-col items-center justify-center gap-3 p-6 text-center"
      >
        <UIcon
          name="i-lucide-circle-alert"
          class="size-8 text-red-500"
        />
        <p class="text-sm text-gray-600 dark:text-gray-300">
          No se pudo cargar la conversación.
        </p>
        <UButton
          label="Reintentar"
          icon="i-lucide-refresh-cw"
          color="neutral"
          variant="outline"
          @click="refrescarHilo"
        />
      </div>

      <div v-else-if="hilo">
        <div
          ref="contenedorMensajes"
          class="h-[50vh] max-h-150 min-h-70 overflow-y-auto bg-gray-50/70 p-4 dark:bg-gray-950/30 lg:h-[calc(100vh-450px)]"
        >
          <EmptyState
            v-if="!gruposDia.length"
            icono="i-lucide-message-circle"
            titulo="Sin mensajes"
            descripcion="No hay mensajes registrados en este hilo."
          />

          <div
            v-for="grupo in gruposDia"
            :key="grupo.clave"
            class="space-y-2 max-h-full overflow-y-hidden"
          >
            <div
              v-if="grupo.etiqueta"
              class="flex justify-center py-2"
            >
              <span
                class="rounded-full border border-gray-200 bg-white px-3 py-0.5 text-[11px] font-medium text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400"
              >
                {{ grupo.etiqueta }}
              </span>
            </div>

            <div
              v-for="mensaje in grupo.mensajes"
              :key="mensaje.id"
              class="flex"
              :class="esEntrante(mensaje) ? 'justify-start' : 'justify-end'"
            >
              <div class="max-w-[88%] space-y-1 sm:max-w-[78%]">
                <p
                  v-if="!esEntrante(mensaje) && mensaje.asunto"
                  class="truncate px-1 text-right text-[11px] text-gray-400 dark:text-gray-500"
                >
                  {{ mensaje.asunto }}
                </p>

                <div
                  class="rounded-2xl px-3.5 py-2.5 text-sm shadow-xs"
                  :class="esEntrante(mensaje)
                    ? 'rounded-bl-sm border border-gray-200 bg-white text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100'
                    : 'rounded-br-sm bg-primary text-white'"
                >
                  <p
                    v-if="mensaje.cuerpo"
                    class="whitespace-pre-wrap break-words leading-relaxed"
                  >
                    {{ mensaje.cuerpo }}
                  </p>
                  <p
                    v-else
                    class="italic opacity-70"
                  >
                    Mensaje sin texto
                  </p>

                  <div
                    class="mt-1 flex items-center justify-end gap-1.5 text-[10px] leading-none"
                    :class="esEntrante(mensaje) ? 'text-gray-400 dark:text-gray-500' : 'text-white/75'"
                  >
                    <span>{{ horaCorta(mensaje.fecha) }}</span>
                    <span
                      v-if="!esEntrante(mensaje)"
                      class="inline-flex items-center gap-1"
                      :title="etiquetaEstado(mensaje.estado)"
                    >
                      <UIcon
                        :name="iconoEstado(mensaje.estado)"
                        class="size-3.5"
                      />
                      <span class="sr-only">{{ etiquetaEstado(mensaje.estado) }}</span>
                    </span>
                  </div>
                </div>

                <p
                  v-if="!esEntrante(mensaje) && mensaje.estado === 'fallido' && mensaje.error_detalle"
                  class="truncate px-1 text-right text-[11px] text-red-500 dark:text-red-400"
                  :title="mensaje.error_detalle"
                >
                  {{ mensaje.error_detalle }}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div class="border-t border-gray-100 p-3 dark:border-gray-800">
          <div
            v-if="!clienteHilo?.id"
            class="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200"
          >
            <UIcon
              name="i-lucide-info"
              class="mt-0.5 size-4 shrink-0"
            />
            <span>
              Este número no está vinculado a un cliente registrado. Puedes leer el historial,
              pero para escribir primero asocia el número a una ficha de cliente.
            </span>
          </div>

          <div
            v-else-if="!esPropietarioHilo"
            class="flex items-start gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-600 dark:border-gray-700 dark:bg-gray-800/60 dark:text-gray-300"
          >
            <UIcon
              name="i-lucide-lock"
              class="mt-0.5 size-4 shrink-0"
            />
            <span>
              Solo el prestamista dueño de esta conversación puede responder por WhatsApp.
            </span>
          </div>

          <template v-else-if="ventanaAbierta">
            <UTextarea
              v-model="mensajeTexto"
              :rows="2"
              autoresize
              :disabled="enviandoMensaje"
              placeholder="Escribe un mensaje..."
              class="w-full"
              @keydown.enter.exact.prevent="enviarTexto"
            />
            <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p class="text-[11px] text-emerald-600 dark:text-emerald-400">
                Ventana de 24 h abierta · quedan {{ restanteTexto }}
              </p>
              <UButton
                label="Enviar"
                icon="i-lucide-send"
                color="success"
                size="sm"
                :loading="enviandoMensaje"
                :disabled="!mensajeTexto.trim() || enviandoMensaje"
                @click="enviarTexto"
              />
            </div>
          </template>

          <template v-else>
            <div
              class="mb-2 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200"
            >
              <UIcon
                name="i-lucide-clock"
                class="mt-0.5 size-4 shrink-0"
              />
              <span>
                La ventana de 24 h está cerrada. Solo puedes iniciar la conversación
                con una plantilla aprobada por Meta.
              </span>
            </div>
            <div class="flex flex-col gap-2 sm:flex-row">
              <USelect
                v-model="plantillaSeleccionada"
                :items="opcionesPlantilla"
                :disabled="cargandoPlantillas || !opcionesPlantilla.length || enviandoMensaje"
                placeholder="Selecciona una plantilla aprobada"
                class="flex-1"
              />
              <UButton
                label="Enviar plantilla"
                icon="i-lucide-layout-template"
                color="primary"
                :loading="enviandoMensaje"
                :disabled="!plantillaSeleccionada || enviandoMensaje"
                @click="enviarPlantilla"
              />
            </div>
            <p
              v-if="!cargandoPlantillas && !opcionesPlantilla.length"
              class="mt-2 text-[11px] text-gray-500 dark:text-gray-400"
            >
              No hay plantillas aprobadas disponibles. Sincroniza el catálogo de Meta
              o espera la aprobación de las plantillas pendientes.
            </p>
          </template>
        </div>

        <div
          class="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 px-4 py-2.5 text-[11px] text-gray-500 dark:border-gray-800 dark:text-gray-400"
        >
          <span>
            {{ hilo.mensajes.length }} {{ hilo.mensajes.length === 1 ? 'mensaje' : 'mensajes' }}
          </span>
          <span
            v-if="hilo.cliente"
            class="inline-flex items-center gap-1"
          >
            <UIcon
              name="i-lucide-user-round"
              class="size-3.5"
            />
            Cliente registrado
          </span>
          <span
            v-else
            class="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400"
          >
            <UIcon
              name="i-lucide-info"
              class="size-3.5"
            />
            Sin cliente asociado
          </span>
        </div>
      </div>
    </UCard>

    <!-- Placeholder de escritorio sin selección -->
    <UCard
      v-else
      class="hidden lg:block"
    >
      <div class="py-10">
        <EmptyState
          :icono="hilos.length ? 'i-lucide-message-square-text' : 'i-lucide-inbox'"
          :titulo="hilos.length ? 'Selecciona una conversación' : 'Aún no hay conversaciones'"
          :descripcion="hilos.length
            ? 'Elige un cliente de la lista para ver los mensajes enviados y sus respuestas.'
            : 'Los mensajes que envíes y las respuestas de tus clientes por WhatsApp aparecerán aquí.'"
        />
      </div>
    </UCard>
  </div>
</template>
