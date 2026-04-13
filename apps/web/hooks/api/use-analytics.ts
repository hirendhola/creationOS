import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { qk } from '@/lib/query-keys'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PerformanceData {
  date: string
  roas: number
  ctr: number
  spend: number
  impressions: number
  clicks: number
}

export interface Insight {
  id: string
  title: string
  body: string
  type: 'WINNER' | 'LOSER' | 'SUGGESTION'
  readAt: string | null
  createdAt: string
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useAnalyticsPerformance(workspaceId: string) {
  return useQuery({
    queryKey: qk.analytics.performance(workspaceId),
    queryFn: async () => {
      const { data } = await apiClient.get<PerformanceData[]>('/analytics/performance')
      return data
    },
    enabled: !!workspaceId,
    staleTime: 5 * 60_000,
  })
}

export function useInsights(workspaceId: string) {
  return useQuery({
    queryKey: qk.analytics.insights(workspaceId),
    queryFn: async () => {
      const { data } = await apiClient.get<Insight[]>('/analytics/insights')
      return data
    },
    enabled: !!workspaceId,
  })
}

export function useGenerateInsights() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      await apiClient.post('/analytics/insights/generate')
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['analytics'] }),
  })
}

export function useMarkInsightRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.patch(`/analytics/insights/${id}/read`)
    },
    // Optimistic: mark as read immediately
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ['analytics'] })
      return { id }
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['analytics'] }),
  })
}
