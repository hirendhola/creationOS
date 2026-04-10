import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export function useLogin() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (credentials: Record<string, string>) => {
      const { data } = await apiClient.post("/auth/login", credentials);
      return data;
    },
    onSuccess: (data) => {
      // Invalidate everything to ensure clean state
      queryClient.clear();
      
      // If we get an explicit token back, we might set it, otherwise HTTP-Only cookies are doing the work
      if (data.token) {
        localStorage.setItem("accessToken", data.token);
      }
      
      toast.success("Welcome back.");
      router.push("/dashboard");
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Invalid credentials. Please try again.");
    },
  });
}
