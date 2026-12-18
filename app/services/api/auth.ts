import type { AuthRefreshResponse, AuthTokenResponse, LoginPayload, RespuestaLogout } from '#shared/types/auth'
import type { UsuarioMe } from '#shared/types/usuario'

export function loginRequest(payload: LoginPayload) {
  return useApi().apiPost<AuthTokenResponse>('/auth/login', payload, { retry: false })
}

export function refreshRequest(refreshToken: string) {
  return useApi().apiPost<AuthRefreshResponse>('/auth/refresh', { refresh_token: refreshToken }, { retry: false })
}

export function meRequest() {
  return useApi().apiGet<UsuarioMe>('/auth/me')
}

export function logoutRequest(refreshToken: string, accessToken?: string) {
  return useApi().apiPost<RespuestaLogout>('/auth/logout', { refresh_token: refreshToken }, {
    retry: false,
    ...(accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : {})
  })
}

export function changePassword(payload: { password_actual: string, password_nuevo: string }) {
  return useApi().apiPost<{ message: string }>('/auth/change-password', payload)
}

export function forgotPassword(email: string) {
  return useApi().apiPost<{ message: string }>('/auth/forgot-password', { email }, { retry: false })
}

export function resetPassword(token: string, newPassword: string) {
  return useApi().apiPost<{ message: string }>('/auth/reset-password', { token, new_password: newPassword }, { retry: false })
}
