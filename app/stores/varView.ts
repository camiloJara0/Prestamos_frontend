import { defineStore } from 'pinia'

export const useVarView = defineStore('varView', {
  state: () => ({
    showAside: false,
    drawerMovil: false
  }),
  actions: {
    toggleAside() {
      this.showAside = !this.showAside
    },
    abrirDrawer() {
      this.drawerMovil = true
    },
    cerrarDrawer() {
      this.drawerMovil = false
    },
    toggleDrawer() {
      this.drawerMovil = !this.drawerMovil
    }
  }
})
