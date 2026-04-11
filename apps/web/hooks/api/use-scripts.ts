import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export interface Script {
  id: string;
  name: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export function useScripts(workspaceId: string) {
  return useQuery({
    queryKey: ["scripts", workspaceId],
    queryFn: async () => {
      const { data } = await apiClient.get<Script[]>("/scripts", {
        headers: { "x-workspace-id": workspaceId },
      });
      return data;
    },
    enabled: !!workspaceId,
  });
}

export function useGenerateScript() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ workspaceId, brief, angle }: { workspaceId: string; brief: string; angle: string }) => {
      const { data } = await apiClient.post<{ id: string; content: string }>(
        "/scripts/generate",
        { brief, angle },
        { headers: { "x-workspace-id": workspaceId } }
      );
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["scripts", variables.workspaceId] });
    },
  });
}
