import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { qk } from '@/lib/query-keys'
import { useEditorStore } from '@/stores/editor.store'
import { useDebounce } from '@/hooks/ui/use-debounce'
import { useEffect } from 'react'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Composition {
  id: string
  videoId: string
  durationMs: number
  fps: number
  tracks: unknown[] // Full schema defined in editor.store.ts
  status: 'DRAFT' | 'RENDERING' | 'COMPLETED'
}

export interface ExportJob {
  id: string
  videoId: string
  status: 'QUEUED' | 'RENDERING' | 'COMPLETED' | 'FAILED'
  outputUrl: string | null
  createdAt: string
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useComposition(videoId: string) {
  const { setComposition } = useEditorStore()

  return useQuery({
    queryKey: qk.editor.composition(videoId),
    queryFn: async () => {
      const { data } = await apiClient.get<Composition>(
        `/editor/compositions/${videoId}`
      )
      setComposition(data as any)
      return data
    },
    enabled: !!videoId,
  })
}

export function useSaveComposition() {
  const qc = useQueryClient()
  const { markClean } = useEditorStore()

  return useMutation({
    mutationFn: async ({
      videoId,
      payload,
    }: {
      videoId: string
      payload: Partial<Composition>
    }) => {
      const { data } = await apiClient.patch<Composition>(
        `/editor/compositions/${videoId}`,
        payload
      )
      return data
    },
    onSuccess: (_, { videoId }) => {
      markClean()
      qc.invalidateQueries({ queryKey: qk.editor.composition(videoId) })
    },
  })
}

export function useExportComposition() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (videoId: string) => {
      const { data } = await apiClient.post<ExportJob>(
        `/editor/compositions/${videoId}/export`
      )
      return data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.editor.exportJobs() }),
  })
}

export function useExportJobs() {
  return useQuery({
    queryKey: qk.editor.exportJobs(),
    queryFn: async () => {
      const { data } = await apiClient.get<ExportJob[]>('/editor/export-jobs')
      return data
    },
  })
}

export function useExportJob(id: string) {
  return useQuery({
    queryKey: qk.editor.exportJob(id),
    queryFn: async () => {
      const { data } = await apiClient.get<ExportJob>(`/editor/export-jobs/${id}`)
      return data
    },
    enabled: !!id,
    refetchInterval: (query) => {
      const status = query.state.data?.status
      if (status === 'QUEUED' || status === 'RENDERING') return 3_000
      return false
    },
  })
}
