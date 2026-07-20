import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 60000, // 60s — Nominatim + ORS can be slow
})

export const planRoute = (data) =>
  api.post('/api/plan-route/', data).then(r => r.data)

export default api
