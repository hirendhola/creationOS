import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { qk } from "@/lib/query-keys";
import { useRouter } from "next/navigation";

export function useSession() {
  return useQuery({
    queryKey: qk.auth.me(),
    queryFn: async () => {
      const { data } = await apiClient.get("/auth/session");
      return data;
    },
    retry: false // Do not spam retries for unauthenticated users
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: async ({ email, password }: any) => {
      const { data } = await apiClient.post("/auth/login", { email, password });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.auth.me() });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: async () => {
      await apiClient.post("/auth/logout");
    },
    onSuccess: () => {
      queryClient.clear();
      router.push("/login");
    },
  });
}
