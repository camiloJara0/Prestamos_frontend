export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return

  const auth = useAuthStore()
  const sesionValida = await auth.ensureSession()

  if (!sesionValida) {
    return navigateTo({ path: '/login', query: { redirect: to.fullPath } })
  }

  // El Backoffice es exclusivo del rol admin (permisos backoffice.*).
  if (!auth.isAdmin) {
    return navigateTo('/')
  }
})
