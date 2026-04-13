import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { qk } from '@/lib/query-keys'
import type { CreateCampaignInput, UpdateCampaignInput } from '@/lib/validators/campaign.schema'

// ─── Types ────────────────────────────────────────────────────────────────────

export type CampaignStatus = 'DRAFT' | 'READY' | 'LAUNCHED' | 'PAUSED' | 'ARCHIVED'

export interface Campaign {
  id: string
  name: string
  goal: string
  targetAudience: string | null
  status: CampaignStatus
  scriptCount: number
  videoCount: number
  createdAt: string
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useCampaigns(workspaceId: string) {
  return useQuery({
    queryKey: qk.campaigns.all(workspaceId),
    queryFn: async () => {
      const { data } = await apiClient.get<Campaign[]>('/campaigns')
      return data
    },
    enabled: !!workspaceId,
    staleTime: 30_000,
  })
}

export function useCampaign(id: string) {
  return useQuery({
    queryKey: qk.campaigns.detail(id),
    queryFn: async () => {
      const { data } = await apiClient.get<Campaign>(`/campaigns/${id}`)
      return data
    },
    enabled: !!id,
  })
}

export function useCreateCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: CreateCampaignInput) => {
      const { data } = await apiClient.post<Campaign>('/campaigns', input)
      return data
    },
    onSuccess: (data) => {
      // Invalidate all campaign lists (we don't know the workspaceId here,
      // so we do a prefix-based invalidation)
      qc.invalidateQueries({ queryKey: ['campaigns'] })
    },
  })
}

export function useUpdateCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: UpdateCampaignInput }) => {
      const { data } = await apiClient.patch<Campaign>(`/campaigns/${id}`, input)
      return data
    },
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['campaigns'] })
      qc.invalidateQueries({ queryKey: qk.campaigns.detail(id) })
    },
  })
}

export function useDeleteCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/campaigns/${id}`)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['campaigns'] }),
  })
}

export function useLaunchCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.post(`/campaigns/${id}/launch`)
    },
    onSuccess: (_, id) => qc.invalidateQueries({ queryKey: qk.campaigns.detail(id) }),
  })
}

export function usePauseCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.post(`/campaigns/${id}/pause`)
    },
    onSuccess: (_, id) => qc.invalidateQueries({ queryKey: qk.campaigns.detail(id) }),
  })
}

export function useArchiveCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.post(`/campaigns/${id}/archive`)
    },
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ['campaigns'] })
      qc.invalidateQueries({ queryKey: qk.campaigns.detail(id) })
    },
  })
}
