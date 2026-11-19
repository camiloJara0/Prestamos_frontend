import { defineStore } from 'pinia'
import type { UsuarioMe } from '#shared/types/usuario'
import { loginRequest, logoutRequest, meRequest, refreshRequest } from '~/services/api/auth'

export type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated'

const ACCESS_KEY = 'loansoft:access'
const REFRESH_KEY = 'loansoft:refresh'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    accessToken: null as string | null,
    refreshToken: null as string | null,
    user: null as UsuarioMe | null,
    status: 'idle' as AuthStatus
  }),

  getters: {
    isAuthenticated: (state): boolean => !!state.accessToken,
    /** Equipo de desarrollo: acceso completo (usuarios + métricas globales). */
    isAdmin: (state): boolean => state.user?.rol === 'admin',
    /** Prestamista: acceso total excepto módulo de usuarios y métricas globales. */
    isPrestamista: (state): boolean => state.user?.rol === 'prestamista',
    /** Gestión: admin o prestamista (todo el sistema salvo /usuarios y global). */
    esGestion: (state): boolean => state.user?.rol === 'admin' || state.user?.rol === 'prestamista',
    hasAccess: state => (rolRequerido: string): boolean => {
      if (rolRequerido === 'admin') return state.user?.rol === 'admin'
      if (rolRequerido === 'gestion') return state.user?.rol === 'admin' || state.user?.rol === 'prestamista'
      return !!state.user
    }
  },

  actions: {
    persistTokens() {
      if (!import.meta.client) return
      localStorage.setItem(ACCESS_KEY, this.accessToken ?? '')
      localStorage.setItem(REFRESH_KEY, this.refreshToken ?? '')
    },

    hydrate() {
      if (!import.meta.client) return
      const access = localStorage.getItem(ACCESS_KEY)
      const refresh = localStorage.getItem(REFRESH_KEY)
      if (access && refresh) {
        this.accessToken = access
        this.refreshToken = refresh
        this.status = 'loading'
        this.fetchMe().catch(() => this.logout())
      } else {
        this.status = 'unauthenticated'
      }
    },

    hidratarTokens() {
      if (!import.meta.client) return
      const access = localStorage.getItem(ACCESS_KEY)
      const refresh = localStorage.getItem(REFRESH_KEY)
      this.accessToken = access || null
      this.refreshToken = refresh || null
    },

    async ensureSession(): Promise<boolean> {
      if (import.meta.server) return false
      this.hidratarTokens()
      if (!this.accessToken && !this.refreshToken) {
        this.status = 'unauthenticated'
        return false
      }
      if (this.status === 'authenticated' && this.user) return true

      try {
        await this.fetchMe()
        return true
      } catch {
        // La sesión pudo haber caducado: se intenta renovar una única vez.
      }

      try {
        const token = await this.refresh()
        if (!token) return false
        await this.fetchMe()
        return true
      } catch {
        await this.logout()
        return false
      }
    },

    async login(email: string, password: string) {
      this.status = 'loading'
      try {
        const res = await loginRequest({ email, password })
        this.accessToken = res.access_token
        this.refreshToken = res.refresh_token
        this.persistTokens()
        await this.fetchMe()
      } catch (error) {
        this.status = 'unauthenticated'
        throw error
      }
    },

    async fetchMe(): Promise<UsuarioMe> {
      const user = await meRequest()
      this.user = user
      this.status = 'authenticated'
      return user
    },

    async refresh(): Promise<string | null> {
      if (!this.refreshToken) {
        await this.logout()
        return null
      }
      try {
        const res = await refreshRequest(this.refreshToken)
        this.accessToken = res.access_token
        this.persistTokens()
        return this.accessToken
      } catch {
        await this.logout()
        return null
      }
    },

    async logout() {
      const token = this.accessToken
      // Limpia la sesión local ANTES de cualquier await: así los middlewares y
      // la navegación a /login no dependen de que el logout remoto responda
      // (si el request se cuelga, el usuario ya quedó deslogueado).
      if (import.meta.client) {
        localStorage.removeItem(ACCESS_KEY)
        localStorage.removeItem(REFRESH_KEY)
      }
      this.accessToken = null
      this.refreshToken = null
      this.user = null
      this.status = 'unauthenticated'

      if (import.meta.client && token) {
        // best-effort y sin bloquear: el token va explícito porque el store ya
        // limpió localStorage; el backend invalida el token en su momento.
        void logoutRequest(token).catch(() => {})
      }
    }
  }
})
