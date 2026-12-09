import axios from 'axios'

const ACCESS = 'aw_access'
const REFRESH = 'aw_refresh'

export const tokens = {
  get access() { return localStorage.getItem(ACCESS) },
  get refresh() { return localStorage.getItem(REFRESH) },
  set({ access, refresh }) {
    if (access) localStorage.setItem(ACCESS, access)
    if (refresh) localStorage.setItem(REFRESH, refresh)
  },
  clear() {
    localStorage.removeItem(ACCESS)
    localStorage.removeItem(REFRESH)
  },
}

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' })

api.interceptors.request.use((config) => {
  const access = tokens.access
  if (access) config.headers.Authorization = `Bearer ${access}`
  return config
})

// Transparently refresh an expired access token once, queueing concurrent requests.
let refreshPromise = null
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config
    const isAuthCall = /\/auth\/(login|register|refresh)\//.test(original?.url || '')
    if (error.response?.status !== 401 || !original || original._retry || isAuthCall || !tokens.refresh) {
      return Promise.reject(error)
    }
    original._retry = true
    try {
      refreshPromise ??= axios
        .post(`${api.defaults.baseURL}/auth/refresh/`, { refresh: tokens.refresh })
        .then(({ data }) => tokens.set(data))
        .finally(() => { refreshPromise = null })
      await refreshPromise
      original.headers.Authorization = `Bearer ${tokens.access}`
      return api(original)
    } catch (e) {
      tokens.clear()
      window.dispatchEvent(new Event('auth:logout'))
      return Promise.reject(error)
    }
  },
)

/** Turn a DRF error response into one readable string. */
export function errorMessage(err, fallback = 'Something went wrong. Please try again.') {
  const data = err?.response?.data
  if (!data) return err?.message === 'Network Error' ? 'Cannot reach the server. Is the backend running?' : fallback
  if (typeof data === 'string') return fallback
  if (data.detail) return data.detail
  const first = Object.entries(data)[0]
  if (!first) return fallback
  const [field, msgs] = first
  const msg = Array.isArray(msgs) ? msgs[0] : msgs
  return field === 'non_field_errors' ? msg : `${field.replace(/_/g, ' ')}: ${msg}`
}

export function fieldErrors(err) {
  const data = err?.response?.data
  if (!data || typeof data !== 'object') return {}
  return Object.fromEntries(
    Object.entries(data).map(([k, v]) => [k, Array.isArray(v) ? v[0] : String(v)]),
  )
}

export default api
