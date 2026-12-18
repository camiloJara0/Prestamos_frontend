import { defineStore } from 'pinia'
import type { UsuarioMe } from '#shared/types/usuario'
import { loginRequest, logoutRequest, meRequest, refreshRequest } from '~/services/api/auth'
import { clearSessionTokens, getSessionTokens, saveSessionTokens } from '~/utils/authStorage'

export type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated'

let refrescando: Promise<string | null> | null = null

function estadoError(error: unknown): number {
  const err = (error ?? {}) as {
    status?: number
    statusCode?: number
    response?: { status?: number }
  }
  return err.status ?? err.statusCode ?? err.response?.status ?? 0
}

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
      saveSessionTokens(this.accessToken, this.refreshToken)
    },

    hydrate() {
      if (!import.meta.client) return
      const { accessToken, refreshToken } = getSessionTokens()
      if (accessToken && refreshToken) {
        this.accessToken = accessToken
        this.refreshToken = refreshToken
        this.status = 'loading'
        this.fetchMe().catch(() => this.logout())
      } else {
        this.status = 'unauthenticated'
      }
    },

    hidratarTokens() {
      if (!import.meta.client) return
      const { accessToken, refreshToken } = getSessionTokens()
      this.accessToken = accessToken || null
      this.refreshToken = refreshToken || null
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

    /** Renovación compartida entre todas las peticiones/pestañas simultáneas. */
    refresh(): Promise<string | null> {
      if (!refrescando) {
        refrescando = this._refrescar().finally(() => {
          refrescando = null
        })
      }
      return refrescando
    },

    async _refrescar(): Promise<string | null> {
      if (!this.refreshToken) {
        this.refreshToken = getSessionTokens().refreshToken || null
      }
      if (!this.refreshToken) {
        await this.logout()
        return null
      }

      const refreshUsado = this.refreshToken
      try {
        const res = await refreshRequest(refreshUsado)
        if (this.refreshToken !== refreshUsado) {
          // Hubo logout o un login nuevo mientras se renovaba: no pisar la sesión.
          return this.accessToken
        }
        this.accessToken = res.access_token
        this.persistTokens()
        return this.accessToken
      } catch (error) {
        // Solo una sesión realmente invalidada debe cerrar sesión; un fallo de
        // red en móvil no debe borrar los tokens locales.
        if (estadoError(error) === 401 || estadoError(error) === 403) {
          await this.logout()
          return null
        }
        throw error
      }
    },

    async logout() {
      const guardados = getSessionTokens()
      const access = this.accessToken || guardados.accessToken || null
      const refresh = this.refreshToken || guardados.refreshToken || null
      const tokenRemoto = refresh || access
      // Limpia la sesión local ANTES de cualquier await: así los middlewares y
      // la navegación a /login no dependen de que el logout remoto responda.
      if (import.meta.client) clearSessionTokens()
      this.accessToken = null
      this.refreshToken = null
      this.user = null
      this.status = 'unauthenticated'

      if (import.meta.client && tokenRemoto) {
        void logoutRequest(tokenRemoto, access ?? undefined).catch(() => {})
      }
    }
  }
})
