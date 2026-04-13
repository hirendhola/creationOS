import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { qk } from '@/lib/query-keys'

// ─── Types ────────────────────────────────────────────────────────────────────

export type BatchStatus = 'QUEUED' | 'RENDERING' | 'UPLOADING' | 'COMPLETED' | 'FAILED'

export interface BatchJob {
  id: string
  campaignId: string | null
  status: BatchStatus
  totalVideos: number
  completedVideos: number
  failedVideos: number
  createdAt: string
}

const POLLING_STATUSES: BatchStatus[] = ['QUEUED', 'RENDERING', 'UPLOADING']

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useBatchJobs(workspaceId: string) {
  return useQuery({
    queryKey: qk.batch.all(workspaceId),
    queryFn: async () => {
      const { data } = await apiClient.get<BatchJob[]>('/batch')
      return data
    },
    enabled: !!workspaceId,
    // Fallback polling until backend WebSockets are live
    refetchInterval: (query) => {
      const jobs = query.state.data
      const hasActive = jobs?.some((j) => POLLING_STATUSES.includes(j.status))
      return hasActive ? 5_000 : false
    },
  })
}

export function useBatchJob(id: string) {
  return useQuery({
    queryKey: qk.batch.detail(id),
    queryFn: async () => {
      const { data } = await apiClient.get<BatchJob>(`/batch/${id}`)
      return data
    },
    enabled: !!id,
    refetchInterval: (query) => {
      const status = query.state.data?.status
      if (status && POLLING_STATUSES.includes(status)) return 3_000
      return false
    },
  })
}

export function useCreateBatchJob() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      scriptIds: string[]
      actorIds: string[]
      campaignId?: string
    }) => {
      const { data } = await apiClient.post<BatchJob>('/batch', input)
      return data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['batch'] }),
  })
}

export function useCancelBatchJob() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.post(`/batch/${id}/cancel`)
    },
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ['batch'] })
      qc.invalidateQueries({ queryKey: qk.batch.detail(id) })
    },
  })
}
