import axios from 'axios'
import type { ApiResponse } from '../types/api'

const client = axios.create({
  // '/api' is proxied to the BE: Vite dev server locally (vite.config.ts), Vercel rewrite in prod (vercel.json).
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  headers: { 'Content-Type': 'application/json' },
})

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

client.interceptors.response.use(
  (response) => response,
  (error) => {
    // Wrong password on login/register also returns 401 (code 1003) — let the page show the message instead of redirecting (C5).
    const url: string = error.config?.url ?? ''
    const isAuthCall = url.includes('/auth/login') || url.includes('/auth/register')
    if (error.response?.status === 401 && !isAuthCall) {
      const internal = localStorage.getItem('role') !== 'CITIZEN' && !!localStorage.getItem('role')
      localStorage.removeItem('token')
      localStorage.removeItem('role')
      localStorage.removeItem('userId')
      window.location.href = internal ? '/internal/login' : '/login'
    }
    return Promise.reject(error)
  }
)

export async function get<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  const res = await client.get<ApiResponse<T>>(url, { params })
  return res.data.result
}

export async function post<T>(url: string, body?: unknown): Promise<T> {
  const res = await client.post<ApiResponse<T>>(url, body)
  return res.data.result
}

export async function patch<T>(url: string, body?: unknown): Promise<T> {
  const res = await client.patch<ApiResponse<T>>(url, body)
  return res.data.result
}

export default client
