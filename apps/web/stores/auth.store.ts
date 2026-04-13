import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEV_SESSION, BYPASS_AUTH } from '@/lib/dev-config'

// ─── Types ───────────────────────────────────────────────────────────────────

export interface AuthUser {
  id: string
  email: string
  name: string
  avatarUrl: string | null
}

interface AuthState {
  user: AuthUser | null
  token: string | null
  setUser: (user: AuthUser) => void
  setToken: (token: string) => void
  clear: () => void
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      // In bypass mode, pre-populate with the dev session
      user: BYPASS_AUTH ? (DEV_SESSION as AuthUser) : null,
      token: BYPASS_AUTH ? 'dev-token' : null,
      setUser: (user) => set({ user }),
      setToken: (token) => set({ token }),
      clear: () => set({ user: null, token: null }),
    }),
    {
      name: 'creation-os-auth',
      // Don't persist in bypass mode — always fresh
      skipHydration: BYPASS_AUTH,
    }
  )
)
