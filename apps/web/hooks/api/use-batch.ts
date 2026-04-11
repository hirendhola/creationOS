import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export interface BatchJob {
  id: string;
  campaignId: string;
  status: "QUEUED" | "RENDERING" | "UPLOADING" | "COMPLETED" | "FAILED";
  totalVideos: number;
  completedVideos: number;
  createdAt: string;
}

export function useBatchJobs(workspaceId: string) {
  return useQuery({
    queryKey: ["batch-jobs", workspaceId],
    queryFn: async () => {
      const { data } = await apiClient.get<BatchJob[]>("/batch", {
        headers: { "x-workspace-id": workspaceId },
      });
      return data;
    },
    enabled: !!workspaceId,
  });
}
