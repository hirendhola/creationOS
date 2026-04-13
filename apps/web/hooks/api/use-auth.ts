import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { qk } from '@/lib/query-keys'
import { BYPASS_AUTH, DEV_SESSION } from '@/lib/dev-config'
import { useAuthStore } from '@/stores/auth.store'
import type { LoginInput, RegisterInput, ForgotPasswordInput } from '@/lib/validators/auth.schema'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface User {
  id: string
  email: string
  name: string
  avatarUrl: string | null
}

export interface ApiKey {
  id: string
  name: string
  key: string
  lastUsedAt: string | null
  createdAt: string
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useSession() {
  return useQuery({
    queryKey: qk.auth.me(),
    queryFn: async () => {
      if (BYPASS_AUTH) return DEV_SESSION as User
      const { data } = await apiClient.get<User>('/auth/me')
      return data
    },
    retry: false,
    staleTime: 5 * 60_000,
  })
}

export function useLogin() {
  const qc = useQueryClient()
  const { setUser, setToken } = useAuthStore()

  return useMutation({
    mutationFn: async (input: LoginInput) => {
      const { data } = await apiClient.post<{ user: User; token: string }>('/auth/login', input)
      return data
    },
    onSuccess: (data) => {
      setUser(data.user)
      setToken(data.token)
      qc.invalidateQueries({ queryKey: qk.auth.me() })
    },
  })
}

export function useRegister() {
  return useMutation({
    mutationFn: async (input: RegisterInput) => {
      const { data } = await apiClient.post('/auth/register', input)
      return data
    },
  })
}

export function useLogout() {
  const qc = useQueryClient()
  const { clear } = useAuthStore()

  return useMutation({
    mutationFn: async () => {
      await apiClient.post('/auth/logout')
    },
    onSuccess: () => {
      clear()
      qc.clear()
      window.location.href = '/login'
    },
  })
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: async (input: ForgotPasswordInput) => {
      await apiClient.post('/auth/forgot-password', input)
    },
  })
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async ({ token, password }: { token: string; password: string }) => {
      await apiClient.post('/auth/reset-password', { token, password })
    },
  })
}

// ─── API Keys ─────────────────────────────────────────────────────────────────

export function useApiKeys() {
  return useQuery({
    queryKey: qk.auth.apiKeys(),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiKey[]>('/auth/api-keys')
      return data
    },
  })
}

export function useCreateApiKey() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (name: string) => {
      const { data } = await apiClient.post<ApiKey>('/auth/api-keys', { name })
      return data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.auth.apiKeys() }),
  })
}

export function useDeleteApiKey() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/auth/api-keys/${id}`)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.auth.apiKeys() }),
  })
}
