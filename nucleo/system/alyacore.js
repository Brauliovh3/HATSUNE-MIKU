const API_ORIGIN = 'https://api.alyacore.xyz'

export function alyaCoreUrl(endpoint, params = {}) {
  const apiKey = global.APIs?.alyacore?.key?.trim()
  if (!apiKey) {
    throw new Error('Falta configurar la clave de AlyaCore en settings.js (global.APIs.alyacore.key).')
  }

  const url = new URL(endpoint, global.APIs.alyacore.url)
  if (url.origin !== API_ORIGIN) {
    throw new Error('El endpoint de AlyaCore debe pertenecer a api.alyacore.xyz.')
  }

  for (const [name, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) url.searchParams.set(name, String(value))
  }
  url.searchParams.set('key', apiKey)

  return url.toString()
}

export function sanitizeAlyaCoreError(error) {
  let message = error instanceof Error ? error.message : String(error ?? 'Error desconocido')
  const apiKey = global.APIs?.alyacore?.key?.trim()

  if (apiKey) {
    const encodedKey = new URLSearchParams({ key: apiKey }).toString().slice(4)
    for (const value of new Set([apiKey, encodeURIComponent(apiKey), encodedKey])) {
      if (value) message = message.split(value).join('[redacted]')
    }
  }

  return message.replace(/([?&]key=)[^&#\s]*/gi, '$1[redacted]')
}
