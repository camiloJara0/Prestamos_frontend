<script setup lang="ts">
import { z } from 'zod'
import type { RespuestaPaginada } from '#shared/types/paginacion'
import type { SesionInfo, UsuarioDetalle, UsuarioGlobal } from '#shared/types/backoffice'
import { getUsuarios, getUsuarioById, createUsuario, updateUsuario, deleteUsuario } from '~/services/api/usuarios'
import {
  getUsuarioGlobal,
  getUsuariosGlobales,
  reactivarUsuario,
  restablecerAcceso,
  revocarSesion,
  suspenderUsuario
} from '~/services/api/backoffice'

definePageMeta({
  layout: 'backoffice',
  middleware: 'backoffice'
})

const toast = useToast()
const auth = useAuthStore()

const lista = ref<RespuestaPaginada<UsuarioGlobal> | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
const paginaActual = ref(1)
const porPagina = ref(10)

const buscar = ref('')
const filtroRol = ref<string | undefined>(undefined)
const filtroEstado = ref<string | undefined>(undefined)

const detalle = ref<UsuarioDetalle | null>(null)
const detalleAbierto = ref(false)
const cargandoDetalle = ref(false)

const suspenderSel = ref<UsuarioGlobal | null>(null)
const motivoSuspension = ref('')
const enviando = ref(false)

async function cargar() {
  loading.value = true
  error.value = null
  try {
    lista.value = await getUsuariosGlobales({
      page: paginaActual.value,
      limit: porPagina.value,
      q: buscar.value || undefined,
      rol: filtroRol.value,
      estado: filtroEstado.value
    })
  } catch (e) {
    error.value = (e as { detail: string }).detail || 'No se pudieron cargar los usuarios'
  } finally {
    loading.value = false
  }
}

cargar()

const etiquetasRol: Record<string, string> = {
  admin: 'Administrador',
  prestamista: 'Prestamista',
  usuario: 'Usuario'
}

function formatearFecha(valor: string | null) {
  if (!valor) return '—'
  return new Date(valor).toLocaleString('es-CO', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
  })
}

async function abrirDetalle(usuario: UsuarioGlobal) {
  detalleAbierto.value = true
  cargandoDetalle.value = true
  detalle.value = null
  try {
    detalle.value = await getUsuarioGlobal(usuario.id)
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'Error al cargar detalle', color: 'error' })
    detalleAbierto.value = false
  } finally {
    cargandoDetalle.value = false
  }
}

async function confirmarSuspension() {
  if (!suspenderSel.value || motivoSuspension.value.trim().length < 3) return
  enviando.value = true
  try {
    await suspenderUsuario(suspenderSel.value.id, motivoSuspension.value.trim())
    toast.add({ title: 'Usuario suspendido y sesiones revocadas', color: 'success' })
    suspenderSel.value = null
    motivoSuspension.value = ''
    await cargar()
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'No se pudo suspender', color: 'error' })
  } finally {
    enviando.value = false
  }
}

async function reactivar(usuario: UsuarioGlobal) {
  enviando.value = true
  try {
    await reactivarUsuario(usuario.id)
    toast.add({ title: 'Usuario reactivado', color: 'success' })
    await cargar()
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'No se pudo reactivar', color: 'error' })
  } finally {
    enviando.value = false
  }
}

async function restablecer(usuario: UsuarioGlobal) {
  enviando.value = true
  try {
    const res = await restablecerAcceso(usuario.id)
    toast.add({
      title: 'Acceso restablecido',
      description: res.message,
      color: 'success'
    })
    if (detalle.value?.id === usuario.id) await abrirDetalle(usuario)
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'No se pudo restablecer', color: 'error' })
  } finally {
    enviando.value = false
  }
}

async function revocar(sesion: SesionInfo) {
  if (!detalle.value) return
  try {
    await revocarSesion(detalle.value.id, sesion.id)
    toast.add({ title: 'Sesión revocada', color: 'success' })
    await abrirDetalle(detalle.value)
    await cargar()
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'No se pudo revocar', color: 'error' })
  }
}

const modalAbierto = ref(false)
const usuarioEditando = ref<Usuario | null>(null)

const schema = z.object({
  nombre: z.string().min(1, 'El nombre es requerido').max(100, 'Máximo 100 caracteres'),
  email: z.string().email('Email inválido'),
  rol: z.enum(['admin', 'prestamista', 'usuario']),
  password: z.string().min(6, 'Mínimo 6 caracteres').optional().or(z.literal('')),
  estado: z.enum(['activo', 'inactivo']).default('activo')
})

const form = reactive({
  nombre: '',
  email: '',
  rol: 'usuario' as 'admin' | 'prestamista' | 'usuario',
  password: '',
  estado: 'activo' as 'activo' | 'inactivo'
})

const errores = ref<Record<string, string>>({})

function abrirNuevo() {
  usuarioEditando.value = null
  form.nombre = ''
  form.email = ''
  form.rol = 'usuario'
  form.password = ''
  form.estado = 'activo'
  errores.value = {}
  modalAbierto.value = true
}

function abrirEdicion(usuario: Usuario) {
  usuarioEditando.value = usuario
  form.nombre = usuario.nombre
  form.email = usuario.email
  form.rol = usuario.rol
  form.password = ''
  form.estado = usuario.estado
  errores.value = {}
  modalAbierto.value = true
}

function validar() {
  const resultado = schema.safeParse(form)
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

async function guardar() {
  if (!validar()) return
  enviando.value = true
  try {
    if (usuarioEditando.value) {
      const payload: Record<string, unknown> = {
        nombre: form.nombre,
        email: form.email,
        rol: form.rol,
        estado: form.estado
      }
      if (form.password) payload.password = form.password
      await updateUsuario(usuarioEditando.value.id, payload)
      toast.add({ title: 'Usuario actualizado', color: 'success' })
    } else {
      if (!form.password) {
        errores.value.password = 'La contraseña es requerida'
        enviando.value = false
        return
      }
      await createUsuario({
        nombre: form.nombre,
        email: form.email,
        rol: form.rol,
        password: form.password
      })
      toast.add({ title: 'Usuario creado', color: 'success' })
    }
    modalAbierto.value = false
    await cargar()
  } catch (e) {
    toast.add({ title: (e as { detail: string }).detail || 'No se pudo guardar', color: 'error' })
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <UiPageHeader titulo="Usuarios globales" descripcion="Visibilidad de plataforma: cuentas, sesiones y acceso."
      icono="i-lucide-users">
      <template #actions>
        <UButton label="Nuevo usuario" icon="i-lucide-plus" color="primary" @click="abrirNuevo" />
      </template>
    </UiPageHeader>

    <div class="flex flex-wrap gap-3">
      <UInput v-model="buscar" placeholder="Buscar nombre o email..." icon="i-lucide-search" class="w-64"
        @keydown.enter="paginaActual = 1; cargar()" />
      <USelect v-model="filtroRol" placeholder="Rol" class="w-44" :items="[
        { label: 'Administrador', value: 'admin' },
        { label: 'Prestamista', value: 'prestamista' },
        { label: 'Usuario', value: 'usuario' }
      ]" @update:model-value="paginaActual = 1; cargar()" />
      <USelect v-model="filtroEstado" placeholder="Estado" class="w-40" :items="[
        { label: 'Activo', value: 'activo' },
        { label: 'Inactivo', value: 'inactivo' }
      ]" @update:model-value="paginaActual = 1; cargar()" />
      <UButton label="Buscar" icon="i-lucide-search" color="primary" variant="outline"
        @click="paginaActual = 1; cargar()" />
    </div>

    <USkeleton v-if="loading" class="h-80 rounded-xl" />

    <UAlert v-else-if="error" color="error" title="Error" :description="error">
      <template #footer>
        <UButton label="Reintentar" color="error" variant="outline" size="xs" @click="cargar" />
      </template>
    </UAlert>

    <UCard v-else>
      <UiResponsiveTable sticky :data="lista?.items ?? []" :columns="[
        { accessorKey: 'id', header: 'ID' },
        { accessorKey: 'nombre', header: 'Nombre' },
        { accessorKey: 'email', header: 'Email' },
        { accessorKey: 'rol', header: 'Rol', cell: ({ row }) => etiquetasRol[String(row.original.rol)] ?? String(row.original.rol) },
        { accessorKey: 'estado', header: 'Estado', cell: ({ row }) => row.original.estado === 'activo' ? 'Activo' : 'Inactivo' },
        { accessorKey: 'sesiones_activas', header: 'Sesiones' },
        { accessorKey: 'ultima_actividad', header: 'Última actividad', cell: ({ row }) => formatearFecha((row.original as UsuarioGlobal).ultima_actividad) },
        { accessorKey: 'acciones', header: 'Acciones' }
      ]">
        <template #acciones-cell="{ row }">
          <div class="flex gap-1">
            <UButton icon="i-lucide-eye" color="neutral" variant="ghost" size="xs" title="Ver detalle"
              @click="abrirDetalle(row.original)" />
            <UButton v-if="row.original.estado === 'activo' && row.original.id !== auth.user?.id" icon="i-lucide-user-x"
              color="error" variant="ghost" size="xs" title="Suspender"
              @click="suspenderSel = row.original; motivoSuspension = ''" />
            <UButton v-if="row.original.estado === 'inactivo'" icon="i-lucide-user-check" color="success"
              variant="ghost" size="xs" title="Reactivar" :loading="enviando" @click="reactivar(row.original)" />
            <UButton icon="i-lucide-pencil" color="neutral" variant="ghost" size="xs"
              @click="abrirEdicion(row.original)" />
          </div>
        </template>
      </UiResponsiveTable>

      <div v-if="lista && lista.pages > 1" class="flex justify-center gap-2 mt-4">
        <UButton label="Anterior" color="neutral" variant="outline" :disabled="paginaActual <= 1"
          @click="paginaActual--; cargar()" />
        <span class="text-sm text-gray-500 py-2">
          Página {{ lista.page }} de {{ lista.pages }}
        </span>
        <UButton label="Siguiente" color="neutral" variant="outline" :disabled="paginaActual >= (lista?.pages ?? 1)"
          @click="paginaActual++; cargar()" />
      </div>

      <UiEmptyState v-if="!loading && !error && (lista?.items.length ?? 0) === 0" icono="i-lucide-users"
        titulo="Sin usuarios" descripcion="No hay usuarios que coincidan con los filtros." />
    </UCard>

    <!-- Detalle -->
    <UModal :open="detalleAbierto" :ui="{ content: 'max-w-3xl' }" @update:open="detalleAbierto = $event">
      <template #title>
        Detalle de usuario
      </template>
      <template #body>
        <USkeleton v-if="cargandoDetalle" class="h-48 rounded-lg" />
        <div v-else-if="detalle" class="space-y-4">
          <div class="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p class="text-gray-500">
                Nombre
              </p>
              <p class="font-medium">
                {{ detalle.nombre }}
              </p>
            </div>
            <div>
              <p class="text-gray-500">
                Email
              </p>
              <p class="font-medium">
                {{ detalle.email }}
              </p>
            </div>
            <div>
              <p class="text-gray-500">
                Rol
              </p>
              <p class="font-medium">
                {{ etiquetasRol[detalle.rol] ?? detalle.rol }}
              </p>
            </div>
            <div>
              <p class="text-gray-500">
                Estado
              </p>
              <UBadge :color="detalle.estado === 'activo' ? 'success' : 'neutral'" variant="subtle">
                {{ detalle.estado === 'activo' ? 'Activo' : 'Inactivo' }}
              </UBadge>
            </div>
            <div>
              <p class="text-gray-500">
                Clientes
              </p>
              <p class="font-medium">
                {{ detalle.clientes }}
              </p>
            </div>
            <div>
              <p class="text-gray-500">
                Última actividad
              </p>
              <p class="font-medium">
                {{ formatearFecha(detalle.ultima_actividad) }}
              </p>
            </div>
          </div>

          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
              Sesiones activas ({{detalle.accesos.filter(a => a.activo).length}})
            </p>
            <div v-if="detalle.accesos.filter(a => a.activo).length" class="space-y-2">
              <div v-for="sesion in detalle.accesos.filter(a => a.activo)" :key="sesion.id"
                class="flex items-center justify-between gap-3 rounded-lg border border-gray-200 dark:border-white/10 p-2.5 text-sm">
                <div class="min-w-0">
                  <p class="truncate">
                    {{ sesion.ip_address ?? 'IP desconocida' }} · {{ sesion.user_agent ?? 'sin agente' }}
                  </p>
                  <p class="text-xs text-gray-500">
                    creada {{ formatearFecha(sesion.created_at) }} ·
                    vence {{ formatearFecha(sesion.expires_at) }}
                  </p>
                </div>
                <UButton label="Revocar" color="error" variant="soft" size="xs" @click="revocar(sesion)" />
              </div>
            </div>
            <p v-else class="text-sm text-gray-500">
              Sin sesiones activas.
            </p>
          </div>

          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
              Permisos ({{ detalle.permisos.length }})
            </p>
            <div class="flex flex-wrap gap-1.5">
              <UBadge v-for="permiso in detalle.permisos" :key="permiso" color="neutral" variant="subtle">
                {{ permiso }}
              </UBadge>
            </div>
          </div>

          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
              Últimos eventos
            </p>
            <ul v-if="detalle.ultimos_eventos.length" class="space-y-1 text-sm">
              <li v-for="evento in detalle.ultimos_eventos" :key="evento.id" class="flex justify-between gap-3">
                <span class="truncate">{{ evento.tipo_operacion }} — {{ evento.descripcion }}</span>
                <span class="text-xs text-gray-500 whitespace-nowrap">
                  {{ formatearFecha(evento.fecha) }}
                </span>
              </li>
            </ul>
            <p v-else class="text-sm text-gray-500">
              Sin eventos registrados.
            </p>
          </div>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 w-full">
          <UButton v-if="detalle?.estado === 'activo'" label="Restablecer acceso" icon="i-lucide-key-round"
            color="warning" variant="outline" :loading="enviando" @click="restablecer(detalle)" />
          <UButton label="Cerrar" color="neutral" variant="outline" @click="() => { detalleAbierto = false }" />
        </div>
      </template>
    </UModal>

    <!-- Suspender -->
    <UModal :open="!!suspenderSel" @update:open="(v: boolean) => !v && (suspenderSel = null)">
      <template #title>
        Suspender usuario
      </template>
      <template #body>
        <p class="text-sm text-gray-500 mb-3">
          Se desactivará la cuenta de <strong>{{ suspenderSel?.email }}</strong>
          y se revocarán todas sus sesiones activas.
        </p>
        <UFormField label="Motivo *" help="Mínimo 3 caracteres (queda en auditoría).">
          <UTextarea v-model="motivoSuspension" class="w-full" :rows="3" placeholder="Motivo de la suspensión..." />
        </UFormField>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 w-full">
          <UButton label="Cancelar" color="neutral" variant="outline" @click="() => { suspenderSel = null }" />
          <UButton label="Suspender" color="error" icon="i-lucide-user-x" :loading="enviando"
            :disabled="motivoSuspension.trim().length < 3" @click="confirmarSuspension" />
        </div>
      </template>
    </UModal>

    <UModal :open="modalAbierto" @update:open="modalAbierto = $event">
      <template #title>
        {{ usuarioEditando ? 'Editar usuario' : 'Nuevo usuario' }}
      </template>
      <template #body>
        <form class="grid grid-cols-1 sm:grid-cols-2 gap-4" @submit.prevent="guardar">
          <UFormField label="Nombre *" :error="errores.nombre">
            <UInput v-model="form.nombre" class="w-full" placeholder="Nombre completo" />
          </UFormField>
          <UFormField label="Email *" :error="errores.email">
            <UInput v-model="form.email" class="w-full" type="email" placeholder="correo@ejemplo.com" />
          </UFormField>
          <UFormField label="Rol *">
            <USelect v-model="form.rol" class="w-full" :items="[
              { label: 'Administrador', value: 'admin' },
              { label: 'Prestamista', value: 'prestamista' },
              { label: 'Usuario', value: 'usuario' }
            ]" />
          </UFormField>
          <UFormField label="Estado">
            <USelect v-model="form.estado" class="w-full"
              :items="[{ label: 'Activo', value: 'activo' }, { label: 'Inactivo', value: 'inactivo' }]" />
          </UFormField>
          <UFormField :label="usuarioEditando ? 'Nueva contraseña (vacío = no cambiar)' : 'Contraseña *'"
            :error="errores.password" class="sm:col-span-2">
            <UInput v-model="form.password" class="w-full" type="password"
              :placeholder="usuarioEditando ? 'Dejar vacío para no cambiar' : 'Mínimo 6 caracteres'" />
          </UFormField>
        </form>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 pt-2">
          <UButton label="Cancelar" color="neutral" variant="outline" :disabled="enviando"
            @click="() => { modalAbierto = false }" />
          <UButton label="Guardar" color="primary" icon="i-lucide-save" :loading="enviando" @click="guardar" />
        </div>
      </template>
    </UModal>
  </div>
</template>
