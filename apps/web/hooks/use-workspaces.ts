import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export interface Workspace {
  id: string;
  name: string;
  plan: "FREE" | "PRO" | "AGENCY";
  createdAt: string;
}

// Custom hook to fetch all workspaces
export function useWorkspaces() {
  return useQuery({
    queryKey: ["workspaces"],
    queryFn: async () => {
      // In a real scenario, apiClient.get('/v1/workspaces')
      // For now we map to the exact route from API_ROUTES.md
      const { data } = await apiClient.get<Workspace[]>("/workspaces");
      return data;
    },
  });
}

// Custom hook to fetch a specific workspace's details
export function useWorkspace(workspaceId?: string) {
  return useQuery({
    queryKey: ["workspace", workspaceId],
    queryFn: async () => {
      const { data } = await apiClient.get<Workspace>(`/workspaces/${workspaceId}`);
      return data;
    },
    enabled: !!workspaceId,
  });
}
