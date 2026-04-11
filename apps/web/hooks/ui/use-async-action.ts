import { useState } from "react";
import { toast } from "sonner";

export function useAsyncAction<T>(
  action: (data: T) => Promise<unknown>,
  options?: { successMessage?: string; errorMessage?: string }
) {
  const [isPending, setIsPending] = useState(false);
  
  const execute = async (data: T) => {
    setIsPending(true);
    try {
      await action(data);
      if (options?.successMessage) {
        toast.success(options.successMessage);
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "An unexpected error occurred processing forms.";
      toast.error(options?.errorMessage ?? msg);
    } finally {
      setIsPending(false);
    }
  };

  return { execute, isPending };
}
