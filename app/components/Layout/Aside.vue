<script setup lang="ts">
import { useNotificaciones } from '~/composables/domain/useNotificaciones'

interface NavItem {
  label: string
  icon: string
  to: string
  tab?: string
  badge?: number
  admin?: boolean
}

const varView = useVarView()
const auth = useAuthStore()
const esMovil = useEsMovil()

const route = useRoute()
const { noLeidas, refrescarNoLeidas } = useNotificaciones()

const expandido = computed(() => esMovil.value ? varView.drawerMovil : varView.showAside)

watch(() => route.fullPath, () => {
  if (esMovil.value) varView.cerrarDrawer()
})

onMounted(() => {
  refrescarNoLeidas()
  const timer = setInterval(() => refrescarNoLeidas(), 60_000)
  onUnmounted(() => clearInterval(timer))
})

const navSections = computed<{ label: string, items: NavItem[] }[]>(() => [
  {
    label: 'Principal',
    items: [
      { label: 'Dashboard', icon: 'i-lucide-layout-dashboard', to: '/' }
    ]
  },
  {
    label: 'Gestión',
    items: [
      { label: 'Préstamos', icon: 'i-lucide-hand-coins', to: '/prestamos' },
      { label: 'Solicitudes', icon: 'i-lucide-clipboard-list', to: '/solicitudes' },
      { label: 'Clientes', icon: 'i-lucide-users', to: '/clientes' },
      { label: 'Cobranza', icon: 'i-lucide-trending-up', to: '/cobranza' },
      { label: 'Agenda', icon: 'i-lucide-calendar', to: '/agenda' },
      { label: 'Reportes', icon: 'i-lucide-bar-chart-2', to: '/reportes' }
    ]
  },
  {
    label: 'Notificaciones',
    items: [
      { label: 'Notificaciones', icon: 'i-lucide-bell', to: '/notificaciones', badge: noLeidas.value },
      ...(auth.isAdmin
        ? [
            { label: 'Plantillas', icon: 'i-lucide-layout-template', to: '/notificaciones', tab: 'plantillas' },
            { label: 'Recordatorios', icon: 'i-lucide-alarm-clock', to: '/notificaciones', tab: 'recordatorios' }
          ]
        : [])
    ]
  },
  ...(auth.isAdmin
    ? [{
        label: 'Configuración',
        items: [
          { label: 'Parámetros', icon: 'i-lucide-settings', to: '/configuracion', admin: true },
          { label: 'Tipos de préstamo', icon: 'i-lucide-tags', to: '/configuracion', tab: 'tipos-prestamo', admin: true },
          { label: 'Tipos de pago', icon: 'i-lucide-list', to: '/configuracion', tab: 'tipos-pago', admin: true },
          { label: 'Capital', icon: 'i-lucide-wallet', to: '/capital', admin: true },
          { label: 'Moras', icon: 'i-lucide-alert-triangle', to: '/moras', admin: true }
        ]
      }]
    : []),
  {
    label: 'Cuenta',
    items: [
      { label: 'Perfil', icon: 'i-lucide-user', to: '/perfil' },
      ...(auth.isAdmin
        ? [{ label: 'Auditoría', icon: 'i-lucide-shield-check', to: '/perfil', tab: 'auditoria', admin: true }]
        : [])
    ]
  }
])

const tabActual = () => typeof route.query.tab === 'string' ? route.query.tab : undefined

const isActive = (item: NavItem) => route.path === item.to && item.tab === tabActual()

const iniciales = computed(() => {
  const nombre = auth.user?.nombre ?? 'Usuario'
  return nombre.split(' ').map((p: string) => p[0]).filter(Boolean).slice(0, 2).join('').toUpperCase()
})

async function cerrarSesion() {
  await auth.logout()
  await navigateTo('/login')
}
</script>

<template>
  <aside
    class="aside-root relative h-screen w-55 bg-(--aside-bg) flex flex-col overflow-hidden"
    :class="{ 'collapsed': !expandido && !esMovil, 'drawer-movil': esMovil, 'drawer-abierto': esMovil && varView.drawerMovil }"
    :inert="esMovil && !varView.drawerMovil"
  >
    <!-- Logo / Marca -->
    <div class="border-b border-gray-700 flex items-center gap-2.5 p-[20px_14px_16px] min-h-17">
      <div class="shrink-0 w-7.5 h-7.5 rounded-lg flex items-center justify-center bg-[rgba(124,58,237,0.22)]">
        <UIcon
          name="i-lucide-landmark"
          class="text-lg text-[#a78bf4]"
        />
      </div>
      <Transition name="fade-text">
        <div
          v-if="expandido"
          class="flex flex-col gap-0.5 overflow-hidden text-nowrap"
        >
          <span class=" text-lg font-bold text-white tracking-wide">LoanSoft</span>
          <span class=" text-xs text-gray-400 uppercase">Gestión de Crédito</span>
        </div>
      </Transition>
    </div>

    <!-- Toggle (escritorio) / Cerrar (móvil) -->
    <button
      v-if="!esMovil"
      class="toggle-btn absolute top-5 right-2.5 w-6 h-6 rounded-xs border-none bg-transparent text-(--text-label) flex items-center justify-center cursor-pointer"
      :title="expandido ? 'Contraer menú' : 'Expandir menú'"
      @click="varView.toggleAside()"
    >
      <UIcon
        :name="expandido ? 'i-lucide-panel-left-close' : 'i-lucide-panel-left-open'"
        class="toggle-icon"
      />
    </button>
    <button
      v-else-if="varView.drawerMovil"
      class="toggle-btn absolute top-5 right-2.5 w-6 h-6 rounded-xs border-none bg-transparent text-(--text-label) flex items-center justify-center cursor-pointer"
      title="Cerrar menú"
      @click="varView.cerrarDrawer()"
    >
      <UIcon
        name="i-lucide-x"
        class="toggle-icon"
      />
    </button>

    <!-- Navegación -->
    <nav class="aside-nav">
      <div
        v-for="section in navSections"
        :key="section.label"
        class="nav-section"
      >
        <Transition name="fade-text">
          <p
            v-if="expandido"
            class="section-label"
          >
            {{ section.label }}
          </p>
        </Transition>
        <div
          v-if="!expandido"
          class="section-divider"
        />

        <NuxtLink
          v-for="item in section.items"
          :key="`${item.to}-${item.tab ?? ''}`"
          :to="item.tab ? { path: item.to, query: { tab: item.tab } } : item.to"
          class="nav-item"
          :class="{ active: isActive(item) }"
        >
          <UIcon
            :name="item.icon"
            class="nav-icon"
          />
          <Transition name="fade-text">
            <span
              v-if="expandido"
              class="nav-label"
            >{{ item.label }}</span>
          </Transition>
          <span
            v-if="expandido && item.badge"
            class="nav-badge"
          >{{ item.badge > 99 ? '99+' : item.badge }}</span>
          <Transition name="fade-text">
            <span
              v-if="expandido && isActive(item)"
              class="active-dot"
            />
          </Transition>
        </NuxtLink>
      </div>
    </nav>

    <!-- Footer usuario -->
    <div class="aside-footer">
      <div class="user-avatar">
        {{ iniciales }}
      </div>
      <Transition name="fade-text">
        <div
          v-if="expandido"
          class="user-info"
        >
          <span class="user-name">{{ auth.user?.nombre ?? 'Usuario' }}</span>
          <span class="user-role">{{ auth.user?.rol === 'admin' ? 'Administrador' : 'Usuario' }}</span>
        </div>
      </Transition>
      <Transition name="fade-text">
        <UButton
          v-if="expandido"
          icon="i-lucide-log-out"
          color="neutral"
          variant="ghost"
          size="xs"
          class="logout-btn"
          title="Cerrar sesión"
          @click="cerrarSesion"
        />
      </Transition>
    </div>
  </aside>
</template>

<style scoped>
/* -- Aside root -- */
.aside-root {
  border-right: 1px solid rgba(124, 58, 237, 0.08);
  transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  will-change: width;
}

.aside-root.collapsed {
  width: 56px;
}

/* -- Toggle -- */
.toggle-btn {
  transition: color 0.2s, background 0.2s;
}

.toggle-btn:hover {
  color: #a78bfa;
  background: rgba(124, 58, 237, 0.08);
}

.toggle-icon {
  font-size: 15px;
}

/* -- Navigation -- */
.aside-nav {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 8px 8px 12px;
  scrollbar-width: none;
}

.aside-nav::-webkit-scrollbar {
  display: none;
}

.nav-section {
  margin-bottom: 6px;
}

.section-label {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #5a5570;
  padding: 12px 8px 6px;
  white-space: nowrap;
  overflow: hidden;
}

.section-divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.04);
  margin: 6px 4px;
}

/* -- Nav item -- */
.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 10px;
  text-decoration: none;
  color: #9792a8;
  font-size: 13.5px;
  font-weight: 450;
  white-space: nowrap;
  overflow: hidden;
  position: relative;
  transition: background 0.18s ease, color 0.18s ease;
  margin-bottom: 2px;
}

.nav-item:hover {
  background: rgba(255, 255, 255, 0.04);
  color: #d4d0e8;
}

.nav-item.active {
  background: rgba(124, 58, 237, 0.12);
  color: #c4b5fd;
  border-left: 2px solid #7c3aed;
}

.nav-icon {
  font-size: 16px;
  flex-shrink: 0;
  transition: color 0.18s;
}

.nav-item.active .nav-icon {
  color: #a78bfa;
}

.nav-label {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
}

.nav-badge {
  background: #7c3aed;
  color: #fff;
  font-size: 10px;
  font-weight: 600;
  line-height: 1;
  padding: 3px 6px;
  border-radius: 999px;
  flex-shrink: 0;
}

.active-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #7c3aed;
  flex-shrink: 0;
}

/* -- Footer -- */
.aside-footer {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px;
  border-top: 1px solid rgba(255, 255, 255, 0.04);
  min-height: 64px;
  overflow: hidden;
}

.user-avatar {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(124, 58, 237, 0.3), rgba(124, 58, 237, 0.15));
  border: 1px solid rgba(124, 58, 237, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 600;
  color: #c4b5fd;
  letter-spacing: 0.03em;
}

.user-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow: hidden;
  white-space: nowrap;
}

.user-name {
  font-size: 12.5px;
  font-weight: 500;
  color: #d4d0e8;
}

.user-role {
  font-size: 10.5px;
  color: #5a5570;
}

.logout-btn {
  flex-shrink: 0;
  color: #5a5570 !important;
}

.logout-btn:hover {
  color: #f87171 !important;
}

/* -- Text fade transition -- */
.fade-text-enter-active {
  transition: opacity 0.2s ease 0.1s, transform 0.2s ease 0.1s;
}

.fade-text-leave-active {
  transition: opacity 0.12s ease, transform 0.12s ease;
}

.fade-text-enter-from,
.fade-text-leave-to {
  opacity: 0;
  transform: translateX(-6px);
}

/* -- Drawer móvil (fuera de lienzo) -- */
@media (max-width: 767px) {
  .aside-root.drawer-movil {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    z-index: 50;
    width: 16rem;
    transform: translateX(-100%);
    transition: transform 0.25s ease;
    box-shadow: 8px 0 32px rgba(0, 0, 0, 0.35);
  }

  .aside-root.drawer-movil.drawer-abierto {
    transform: translateX(0);
  }
}
</style>
