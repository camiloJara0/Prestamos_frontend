<script setup lang="ts">
import { permisosDe, type PermisoBackoffice } from '#shared/config/permisos'

interface ItemNav {
  label: string
  icon: string
  to: string
  permiso: string
}

const auth = useAuthStore()
const route = useRoute()

const items: ItemNav[] = [
  { label: 'Dashboard', icon: 'i-lucide-layout-dashboard', to: '/backoffice', permiso: 'backoffice.dashboard.ver' },
  { label: 'Usuarios', icon: 'i-lucide-users', to: '/backoffice/usuarios', permiso: 'backoffice.usuarios.ver' },
  { label: 'Errores', icon: 'i-lucide-bug', to: '/backoffice/errores', permiso: 'backoffice.errores.ver' },
  { label: 'Procesos', icon: 'i-lucide-cog', to: '/backoffice/procesos', permiso: 'backoffice.procesos.ver' },
  { label: 'Seguridad', icon: 'i-lucide-shield-check', to: '/backoffice/seguridad', permiso: 'backoffice.seguridad.ver' },
  { label: 'Respaldos', icon: 'i-lucide-database-backup', to: '/backoffice/respaldos', permiso: 'backoffice.respaldos.ver' },
  { label: 'Configuración', icon: 'i-lucide-sliders-horizontal', to: '/backoffice/config', permiso: 'backoffice.config.ver' }
]

const permisos = computed(() => new Set<PermisoBackoffice>(permisosDe(auth.user?.rol)))
const visibles = computed(() => items.filter(i => permisos.value.has(i.permiso as PermisoBackoffice)))

const activo = (item: ItemNav) =>
  item.to === '/backoffice'
    ? route.path === '/backoffice'
    : route.path.startsWith(item.to)

async function salir() {
  await auth.logout()
  await navigateTo('/')
}
</script>

<template>
  <div class="bo-root">
    <aside class="bo-aside">
      <div class="bo-brand">
        <div class="bo-brand__icon">
          <UIcon name="i-lucide-terminal" />
        </div>
        <div class="bo-brand__text">
          <span class="bo-brand__title">LoanSoft</span>
          <span class="bo-brand__sub">Backoffice</span>
        </div>
      </div>

      <nav class="bo-nav">
        <NuxtLink
          v-for="item in visibles"
          :key="item.to"
          :to="item.to"
          class="bo-nav__item"
          :class="{ active: activo(item) }"
        >
          <UIcon
            :name="item.icon"
            class="bo-nav__icon"
          />
          <span>{{ item.label }}</span>
        </NuxtLink>
      </nav>

      <div class="bo-footer">
        <NuxtLink
          to="/"
          class="bo-footer__link"
        >
          <UIcon name="i-lucide-arrow-left" />
          <span>Volver a la app</span>
        </NuxtLink>
        <button
          type="button"
          class="bo-footer__link"
          @click="salir"
        >
          <UIcon name="i-lucide-log-out" />
          <span>Cerrar sesión</span>
        </button>
      </div>
    </aside>

    <div class="bo-main">
      <main class="bo-content">
        <slot />
      </main>
    </div>
  </div>
</template>

<style scoped>
.bo-root {
  display: flex;
  height: 100vh;
  width: 100vw;
  overflow: hidden;
}

.dark .bo-root {
  background: #0c0a14;
}

.bo-aside {
  width: 232px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  border-right: 1px solid rgba(124, 58, 237, 0.15);
  background: #100d1b;
}

.bo-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 18px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.bo-brand__icon {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(124, 58, 237, 0.22);
  color: #a78bf4;
  font-size: 17px;
}

.bo-brand__text {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.bo-brand__title {
  font-weight: 700;
  color: #fff;
  font-size: 15px;
  letter-spacing: 0.02em;
}

.bo-brand__sub {
  font-size: 10.5px;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: #a78bf4;
}

.bo-nav {
  flex: 1;
  overflow-y: auto;
  padding: 12px 10px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.bo-nav__item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 10px;
  color: #9792a8;
  font-size: 13.5px;
  text-decoration: none;
  transition: background 0.15s ease, color 0.15s ease;
}

.bo-nav__item:hover {
  background: rgba(255, 255, 255, 0.05);
  color: #d4d0e8;
}

.bo-nav__item.active {
  background: rgba(124, 58, 237, 0.16);
  color: #c4b5fd;
}

.bo-nav__icon {
  font-size: 16px;
}

.bo-footer {
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.bo-footer__link {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border-radius: 10px;
  color: #9792a8;
  font-size: 13px;
  text-decoration: none;
  background: none;
  border: none;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}

.bo-footer__link:hover {
  background: rgba(255, 255, 255, 0.05);
  color: #d4d0e8;
}

.bo-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.bo-content {
  flex: 1;
  overflow-y: auto;
  padding: 1.5rem 2rem;
  color: #d4d0e8;
}

@media (max-width: 767px) {
  .bo-root {
    flex-direction: column;
  }

  .bo-aside {
    width: 100%;
    flex-direction: row;
    align-items: center;
    border-right: none;
    border-bottom: 1px solid rgba(124, 58, 237, 0.15);
    overflow-x: auto;
  }

  .bo-brand {
    border-bottom: none;
    padding: 10px 12px;
  }

  .bo-brand__text {
    display: none;
  }

  .bo-nav {
    flex-direction: row;
    overflow-x: auto;
    overflow-y: hidden;
    padding: 8px;
  }

  .bo-nav__item {
    white-space: nowrap;
    padding: 8px 10px;
  }

  .bo-footer {
    border-top: none;
    flex-direction: row;
    margin-left: auto;
  }

  .bo-footer__link span {
    display: none;
  }

  .bo-content {
    padding: 1rem;
  }
}
</style>
