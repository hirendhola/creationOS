import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export interface Composition {
  id: string;
  videoId: string;
  elements: any[]; // Remotion JSON structure mapping text, actors, timelines
  durationInFrames: number;
  fps: number;
  status: "DRAFT" | "RENDERING" | "COMPLETED";
}

export function useComposition(videoId: string) {
  return useQuery({
    queryKey: ["composition", videoId],
    queryFn: async () => {
      const { data } = await apiClient.get<Composition>(`/editor/compositions/${videoId}`);
      return data;
    },
    enabled: !!videoId,
  });
}

export function useSaveComposition() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ videoId, payload }: { videoId: string; payload: Partial<Composition> }) => {
      const { data } = await apiClient.patch<Composition>(`/editor/compositions/${videoId}`, payload);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["composition", variables.videoId] });
    },
  });
}

export function useExportVideo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (videoId: string) => {
      const { data } = await apiClient.post(`/editor/compositions/${videoId}/export`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["batch-jobs"] });
    },
  });
}
