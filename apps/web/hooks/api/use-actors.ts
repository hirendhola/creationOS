import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export interface Actor {
  id: string;
  name: string;
  thumbnailUrl: string;
  provider: "HEYGEN" | "ELEVENLABS" | "DEFAULT";
}

export function useActors(workspaceId: string) {
  return useQuery({
    queryKey: ["actors", workspaceId],
    queryFn: async () => {
      const { data } = await apiClient.get<Actor[]>("/actors", {
        headers: { "x-workspace-id": workspaceId },
      });
      return data;
    },
    enabled: !!workspaceId,
  });
}
