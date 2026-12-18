const ACCESS_KEY = 'loansoft:access'
const REFRESH_KEY = 'loansoft:refresh'
const ACCESS_COOKIE = 'loansoft_access'
const REFRESH_COOKIE = 'loansoft_refresh'
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60

function disponible(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined'
}

function leerLocal(clave: string): string {
  if (!disponible()) return ''
  try {
    return window.localStorage.getItem(clave) ?? ''
  } catch {
    return ''
  }
}

function escribirLocal(clave: string, valor: string) {
  if (!disponible()) return
  try {
    if (valor) window.localStorage.setItem(clave, valor)
    else window.localStorage.removeItem(clave)
  } catch {
    // Safari privado / almacenamiento restringido: se usa la cookie de respaldo.
  }
}

function leerCookie(nombre: string): string {
  if (!disponible()) return ''
  const prefijo = `${nombre}=`
  const fila = document.cookie
    .split(';')
    .map(parte => parte.trim())
    .find(parte => parte.startsWith(prefijo))
  if (!fila) return ''
  const valor = fila.slice(prefijo.length)
  try {
    return decodeURIComponent(valor)
  } catch {
    return valor
  }
}

function escribirCookie(nombre: string, valor: string) {
  if (!disponible()) return
  const seguro = window.location.protocol === 'https:' ? '; Secure' : ''
  const contenido = valor ? encodeURIComponent(valor) : ''
  const maxAge = valor ? MAX_AGE_SECONDS : 0
  document.cookie = `${nombre}=${contenido}; Path=/; Max-Age=${maxAge}; SameSite=Lax${seguro}`
}

function leerToken(claveLocal: string, nombreCookie: string): string {
  return leerLocal(claveLocal) || leerCookie(nombreCookie)
}

function escribirToken(claveLocal: string, nombreCookie: string, valor: string) {
  escribirLocal(claveLocal, valor)
  escribirCookie(nombreCookie, valor)
}

export function getAccessToken(): string {
  return leerToken(ACCESS_KEY, ACCESS_COOKIE)
}

export function getRefreshToken(): string {
  return leerToken(REFRESH_KEY, REFRESH_COOKIE)
}

export function getSessionTokens(): { accessToken: string, refreshToken: string } {
  return {
    accessToken: getAccessToken(),
    refreshToken: getRefreshToken()
  }
}

export function saveSessionTokens(accessToken: string | null, refreshToken: string | null) {
  escribirToken(ACCESS_KEY, ACCESS_COOKIE, accessToken ?? '')
  escribirToken(REFRESH_KEY, REFRESH_COOKIE, refreshToken ?? '')
}

export function clearSessionTokens() {
  saveSessionTokens(null, null)
}
