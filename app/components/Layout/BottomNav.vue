<script setup lang="ts">
const route = useRoute()
const varView = useVarView()

const items = [
  { label: 'Inicio', icon: 'i-lucide-layout-dashboard', to: '/' },
  { label: 'Préstamos', icon: 'i-lucide-hand-coins', to: '/prestamos' },
  { label: 'Cobranza', icon: 'i-lucide-trending-up', to: '/cobranza' },
  { label: 'Agenda', icon: 'i-lucide-calendar', to: '/agenda' }
]

const isActive = (to: string) => to === '/' ? route.path === '/' : (route.path === to || route.path.startsWith(`${to}/`))
</script>

<template>
  <nav
    class="bottom-nav md:hidden"
    aria-label="Navegación principal"
  >
    <NuxtLink
      v-for="item in items"
      :key="item.to"
      :to="item.to"
      class="bottom-item"
      :class="{ active: isActive(item.to) }"
    >
      <UIcon
        :name="item.icon"
        class="bottom-icon"
      />
      <span class="bottom-label">{{ item.label }}</span>
    </NuxtLink>
    <button
      class="bottom-item"
      type="button"
      @click="varView.abrirDrawer()"
    >
      <UIcon
        name="i-lucide-menu"
        class="bottom-icon"
      />
      <span class="bottom-label">Más</span>
    </button>
  </nav>
</template>

<style scoped>
.bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 40;
  display: flex;
  align-items: stretch;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(12px);
  border-top: 1px solid rgba(124, 58, 237, 0.12);
  padding-bottom: env(safe-area-inset-bottom, 0);
}

:global(.dark) .bottom-nav {
  background: rgba(17, 17, 27, 0.96);
}

.bottom-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-height: 56px;
  padding: 6px 2px;
  border: none;
  background: transparent;
  cursor: pointer;
  text-decoration: none;
  color: #8b8798;
  transition: color 0.15s ease;
}

.bottom-item.active {
  color: #7c3aed;
}

.bottom-icon {
  font-size: 20px;
}

.bottom-label {
  font-size: 10px;
  font-weight: 500;
  line-height: 1;
}
</style>
