import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { qk } from '@/lib/query-keys'

// ─── Types ────────────────────────────────────────────────────────────────────

export type ActorProvider = 'HEYGEN' | 'ELEVENLABS' | 'CUSTOM'

export interface Actor {
  id: string
  name: string
  thumbnailUrl: string | null
  provider: ActorProvider
  isCustom: boolean
  createdAt: string
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useActors(workspaceId: string) {
  return useQuery({
    queryKey: qk.actors.all(workspaceId),
    queryFn: async () => {
      const { data } = await apiClient.get<Actor[]>('/actors')
      return data
    },
    enabled: !!workspaceId,
    staleTime: 5 * 60_000,
  })
}

export function useActor(id: string) {
  return useQuery({
    queryKey: qk.actors.detail(id),
    queryFn: async () => {
      const { data } = await apiClient.get<Actor>(`/actors/${id}`)
      return data
    },
    enabled: !!id,
  })
}

export function useCreateActor() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: { name: string; voiceFileUrl?: string }) => {
      // voiceFileUrl is a public S3 URL from use-s3-upload — we pass the URL, not the binary
      const { data } = await apiClient.post<Actor>('/actors', {
        name: input.name,
        voiceFileUrl: input.voiceFileUrl,
      })
      return data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['actors'] }),
  })
}

export function useSyncActors() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      await apiClient.post('/actors/sync')
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['actors'] }),
  })
}

export function useDeleteActor() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/actors/${id}`)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['actors'] }),
  })
}
