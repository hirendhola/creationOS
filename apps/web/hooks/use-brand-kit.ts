import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export interface BrandKit {
  id: string;
  workspaceId: string;
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
  logoUrl?: string;
  createdAt: string;
}

export function useBrandKit(workspaceId: string) {
  return useQuery({
    queryKey: ["brand-kit", workspaceId],
    queryFn: async () => {
      const { data } = await apiClient.get<BrandKit>("/brand-kit", {
         headers: { "x-workspace-id": workspaceId },
      });
      return data;
    },
    enabled: !!workspaceId,
  });
}

export function useUpdateBrandKit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ workspaceId, payload }: { workspaceId: string; payload: Partial<BrandKit> }) => {
      const { data } = await apiClient.put<BrandKit>("/brand-kit", payload, {
         headers: { "x-workspace-id": workspaceId },
      });
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["brand-kit", variables.workspaceId] });
    },
  });
}
