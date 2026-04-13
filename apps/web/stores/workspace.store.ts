import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { BYPASS_AUTH, DEV_WORKSPACE } from '@/lib/dev-config'

// ─── Types ───────────────────────────────────────────────────────────────────

export interface Workspace {
  id: string
  name: string
  slug: string
}

interface WorkspaceState {
  activeWorkspaceId: string | null
  setActiveWorkspace: (id: string) => void
  clear: () => void
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set) => ({
      activeWorkspaceId: BYPASS_AUTH ? DEV_WORKSPACE.id : null,
      setActiveWorkspace: (id) => set({ activeWorkspaceId: id }),
      clear: () => set({ activeWorkspaceId: null }),
    }),
    { name: 'creation-os-workspace' }
  )
)
