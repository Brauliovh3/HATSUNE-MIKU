import './env.js'

const API_ORIGIN = 'https://api.alyacore.xyz'

export function alyaCoreUrl(endpoint, params = {}) {
  const apiKey = process.env.ALYACORE_API_KEY?.trim()
  if (!apiKey) {
    throw new Error('Falta configurar la variable ALYACORE_API_KEY en el entorno del servidor.')
  }

  const url = new URL(endpoint, API_ORIGIN)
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
  const apiKey = process.env.ALYACORE_API_KEY?.trim()

  if (apiKey) {
    const encodedKey = new URLSearchParams({ key: apiKey }).toString().slice(4)
    for (const value of new Set([apiKey, encodeURIComponent(apiKey), encodedKey])) {
      if (value) message = message.split(value).join('[redacted]')
    }
  }

  return message.replace(/([?&]key=)[^&#\s]*/gi, '$1[redacted]')
}
