import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export interface Campaign {
  id: string;
  name: string;
  status: "DRAFT" | "ACTIVE" | "PAUSED" | "ARCHIVED";
  createdAt: string;
}

export function useCampaigns(workspaceId: string) {
  return useQuery({
    queryKey: ["campaigns", workspaceId],
    queryFn: async () => {
      // Assuming REST requires passing workspaceId as a header or param
      // The backend quotaGuard uses headers for workspace identification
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
      // Invalidate the campaigns list so it automatically refetches new data
      queryClient.invalidateQueries({ queryKey: ["campaigns", variables.workspaceId] });
    },
  });
}
