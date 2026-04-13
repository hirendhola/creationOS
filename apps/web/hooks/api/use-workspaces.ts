import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { qk } from '@/lib/query-keys'
import { BYPASS_AUTH, DEV_WORKSPACE } from '@/lib/dev-config'
import type {
  CreateWorkspaceInput,
  UpdateWorkspaceInput,
  InviteMemberInput,
} from '@/lib/validators/workspace.schema'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Workspace {
  id: string
  name: string
  slug: string
  createdAt: string
}

export interface WorkspaceMember {
  id: string
  userId: string
  email: string
  name: string
  role: 'ADMIN' | 'EDITOR' | 'VIEWER'
  joinedAt: string
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useWorkspaces() {
  return useQuery({
    queryKey: qk.workspaces.all(),
    queryFn: async () => {
      if (BYPASS_AUTH) return [DEV_WORKSPACE] as Workspace[]
      const { data } = await apiClient.get<Workspace[]>('/workspaces')
      return data
    },
    staleTime: 5 * 60_000,
  })
}

export function useWorkspace(id: string) {
  return useQuery({
    queryKey: qk.workspaces.detail(id),
    queryFn: async () => {
      if (BYPASS_AUTH) return DEV_WORKSPACE as Workspace
      const { data } = await apiClient.get<Workspace>(`/workspaces/${id}`)
      return data
    },
    enabled: !!id,
  })
}

export function useCreateWorkspace() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: CreateWorkspaceInput) => {
      const { data } = await apiClient.post<Workspace>('/workspaces', input)
      return data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.workspaces.all() }),
  })
}

export function useUpdateWorkspace() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: UpdateWorkspaceInput }) => {
      const { data } = await apiClient.patch<Workspace>(`/workspaces/${id}`, input)
      return data
    },
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: qk.workspaces.all() })
      qc.invalidateQueries({ queryKey: qk.workspaces.detail(id) })
    },
  })
}

export function useDeleteWorkspace() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/workspaces/${id}`)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.workspaces.all() }),
  })
}

// ─── Members ──────────────────────────────────────────────────────────────────

export function useWorkspaceMembers(workspaceId: string) {
  return useQuery({
    queryKey: qk.workspaces.members(workspaceId),
    queryFn: async () => {
      const { data } = await apiClient.get<WorkspaceMember[]>(
        `/workspaces/${workspaceId}/members`
      )
      return data
    },
    enabled: !!workspaceId && !BYPASS_AUTH,
  })
}

export function useInviteMember(workspaceId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: InviteMemberInput) => {
      await apiClient.post(`/workspaces/${workspaceId}/members`, input)
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: qk.workspaces.members(workspaceId) }),
  })
}

export function useUpdateMemberRole(workspaceId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      memberId,
      role,
    }: {
      memberId: string
      role: 'ADMIN' | 'EDITOR' | 'VIEWER'
    }) => {
      await apiClient.patch(`/workspaces/${workspaceId}/members/${memberId}`, { role })
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: qk.workspaces.members(workspaceId) }),
  })
}

export function useRemoveMember(workspaceId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (memberId: string) => {
      await apiClient.delete(`/workspaces/${workspaceId}/members/${memberId}`)
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: qk.workspaces.members(workspaceId) }),
  })
}

// ─── Meta OAuth ───────────────────────────────────────────────────────────────

export function useMetaOAuthUrl(workspaceId: string) {
  return useQuery({
    queryKey: ['meta-oauth-url', workspaceId],
    queryFn: async () => {
      const { data } = await apiClient.get<{ url: string }>(
        `/workspaces/${workspaceId}/meta/connect`
      )
      return data.url
    },
    enabled: false, // Only fetched on-demand
  })
}
