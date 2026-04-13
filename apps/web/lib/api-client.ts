import axios from 'axios'
import { useAuthStore } from '@/stores/auth.store'
import { useWorkspaceStore } from '@/stores/workspace.store'
import { BYPASS_AUTH } from '@/lib/dev-config'

// ─── Axios Instance ───────────────────────────────────────────────────────────

export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

// ─── Request Interceptor ──────────────────────────────────────────────────────
// Attaches auth token + active workspace ID on every request.

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  const workspaceId = useWorkspaceStore.getState().activeWorkspaceId

  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`
  }

  if (workspaceId) {
    config.headers['x-workspace-id'] = workspaceId
  }

  return config
})

// ─── Response Interceptor ─────────────────────────────────────────────────────
// Handles 401 globally: clears auth state, redirects to login.
// Skip redirect in dev bypass mode.

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !BYPASS_AUTH) {
      useAuthStore.getState().clear()
      useWorkspaceStore.getState().clear()
      if (typeof window !== 'undefined') {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

// ─── Helper: extract readable error message ────────────────────────────────────

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const msg =
      error.response?.data?.message ??
      error.response?.data?.error ??
      error.message
    return typeof msg === 'string' ? msg : 'An unexpected error occurred'
  }
  if (error instanceof Error) return error.message
  return 'An unexpected error occurred'
}
