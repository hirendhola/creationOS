import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { qk } from '@/lib/query-keys'
import type { GenerateScriptInput } from '@/lib/validators/campaign.schema'
import type { EditScriptInput } from '@/lib/validators/script.schema'

// ─── Types ────────────────────────────────────────────────────────────────────

export type ScriptStatus = 'DRAFT' | 'LOCKED' | 'ARCHIVED'

export interface Script {
  id: string
  content: string
  status: ScriptStatus
  hookScore: number | null
  campaignId: string | null
  createdAt: string
}

export interface HookScore {
  hook: string
  score: number
  reasoning: string
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useScripts(workspaceId: string) {
  return useQuery({
    queryKey: qk.scripts.all(workspaceId),
    queryFn: async () => {
      const { data } = await apiClient.get<Script[]>('/scripts')
      return data
    },
    enabled: !!workspaceId,
  })
}

export function useScript(id: string) {
  return useQuery({
    queryKey: qk.scripts.detail(id),
    queryFn: async () => {
      const { data } = await apiClient.get<Script>(`/scripts/${id}`)
      return data
    },
    enabled: !!id,
  })
}

export function useGenerateScript() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: GenerateScriptInput & { campaignId?: string }) => {
      const { data } = await apiClient.post<Script>('/scripts/generate', input)
      return data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['scripts'] }),
  })
}

export function useUpdateScript() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: EditScriptInput }) => {
      const { data } = await apiClient.patch<Script>(`/scripts/${id}`, input)
      return data
    },
    onSuccess: (_, { id }) => qc.invalidateQueries({ queryKey: qk.scripts.detail(id) }),
  })
}

export function useLockScript() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.post(`/scripts/${id}/lock`)
    },
    onSuccess: (_, id) => qc.invalidateQueries({ queryKey: qk.scripts.detail(id) }),
  })
}

export function useArchiveScript() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.post(`/scripts/${id}/archive`)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['scripts'] }),
  })
}

export function useScoreHooks() {
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await apiClient.post<{ scores: HookScore[] }>(
        `/scripts/${id}/score-hooks`
      )
      return data.scores
    },
  })
}
