import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { qk } from "@/lib/query-keys";

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
}

export function useWorkspaces() {
  return useQuery({
    queryKey: qk.workspaces.all(),
    queryFn: async () => {
      const { data } = await apiClient.get<Workspace[]>("/workspaces");
      return data;
    },
  });
}

export function useWorkspace(id: string) {
  return useQuery({
    queryKey: qk.workspaces.detail(id),
    queryFn: async () => {
      const { data } = await apiClient.get<Workspace>(`/workspaces/${id}`);
      return data;
    },
    enabled: !!id,
  });
}

export function useCreateWorkspace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { name: string; slug: string }) => {
      const { data } = await apiClient.post<Workspace>("/workspaces", payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.workspaces.all() });
    },
  });
}
