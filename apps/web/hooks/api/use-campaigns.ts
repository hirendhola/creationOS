import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { qk } from "@/lib/query-keys";

export interface Campaign {
  id: string;
  name: string;
  actorId: string | null;
  status: "DRAFT" | "READY" | "LAUNCHED";
  createdAt: string;
}

export function useCampaigns(workspaceId: string) {
  return useQuery({
    queryKey: qk.campaigns.all(workspaceId),
    queryFn: async () => {
      const { data } = await apiClient.get<Campaign[]>("/campaigns", {
        headers: { "x-workspace-id": workspaceId },
      });
      return data;
    },
    enabled: !!workspaceId,
  });
}

export function useCreateCampaign() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ workspaceId, name }: { workspaceId: string; name: string }) => {
      const { data } = await apiClient.post<Campaign>(
        "/campaigns",
        { name },
        { headers: { "x-workspace-id": workspaceId } }
      );
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: qk.campaigns.all(variables.workspaceId) });
    },
  });
}
