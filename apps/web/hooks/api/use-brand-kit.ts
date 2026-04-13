import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { qk } from '@/lib/query-keys'
import type { BrandKitInput } from '@/lib/validators/brand-kit.schema'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface BrandKit {
  id: string
  workspaceId: string
  primaryColor: string
  secondaryColor: string | null
  fontFamily: string | null
  logoUrl: string | null
  updatedAt: string
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useBrandKit(workspaceId: string) {
  return useQuery({
    queryKey: qk.brandKit.detail(workspaceId),
    queryFn: async () => {
      const { data } = await apiClient.get<BrandKit>('/brand-kit')
      return data
    },
    enabled: !!workspaceId,
  })
}

export function useUpsertBrandKit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: BrandKitInput) => {
      const { data } = await apiClient.put<BrandKit>('/brand-kit', input)
      return data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['brand-kit'] }),
  })
}
