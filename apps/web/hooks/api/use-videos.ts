import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { qk } from '@/lib/query-keys'

// ─── Types ────────────────────────────────────────────────────────────────────

export type VideoStatus = 'DRAFT' | 'QUEUED' | 'RENDERING' | 'COMPLETED' | 'FAILED'

export interface Video {
  id: string
  scriptId: string
  actorId: string
  status: VideoStatus
  renderProgress: number | null
  outputUrl: string | null
  thumbnailUrl: string | null
  durationSeconds: number | null
  campaignId: string | null
  createdAt: string
}

const POLLING_STATUSES: VideoStatus[] = ['QUEUED', 'RENDERING']

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useVideos(workspaceId: string) {
  return useQuery({
    queryKey: qk.videos.all(workspaceId),
    queryFn: async () => {
      const { data } = await apiClient.get<Video[]>('/videos')
      return data
    },
    enabled: !!workspaceId,
    // Fallback polling until backend WebSockets are live
    refetchInterval: (query) => {
      const videos = query.state.data
      const hasActive = videos?.some((v) => POLLING_STATUSES.includes(v.status))
      return hasActive ? 5_000 : false
    },
  })
}

export function useVideo(id: string) {
  return useQuery({
    queryKey: qk.videos.detail(id),
    queryFn: async () => {
      const { data } = await apiClient.get<Video>(`/videos/${id}`)
      return data
    },
    enabled: !!id,
  })
}

// Self-terminating status polling — stops when video reaches terminal state
export function useVideoStatus(id: string) {
  return useQuery({
    queryKey: qk.videos.status(id),
    queryFn: async () => {
      const { data } = await apiClient.get<Video>(`/videos/${id}`)
      return data
    },
    enabled: !!id,
    // Fallback polling until backend WebSockets are live
    refetchInterval: (query) => {
      const status = query.state.data?.status
      if (status && POLLING_STATUSES.includes(status)) return 3_000
      return false
    },
  })
}

export function useCreateVideo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ scriptId, actorId }: { scriptId: string; actorId: string }) => {
      const { data } = await apiClient.post<Video>('/videos', { scriptId, actorId })
      return data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['videos'] }),
  })
}

export function useGenerateVideo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.post(`/videos/${id}/generate`)
    },
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: qk.videos.detail(id) })
      qc.invalidateQueries({ queryKey: qk.videos.status(id) })
      qc.invalidateQueries({ queryKey: ['videos'] })
    },
  })
}

export function useDeleteVideo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/videos/${id}`)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['videos'] }),
  })
}
