"use client";

import { QueryClient, QueryClientProvider, QueryCache, MutationCache } from "@tanstack/react-query";
import { useState, ReactNode } from "react";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({
          onError: (error: any) => {
             console.error("Global Query Caught:", error);
          }
        }),
        mutationCache: new MutationCache({
          onError: (error: any) => {
             if (error?.response?.status === 401) {
                window.location.href = "/login";
             }
          }
        }),
        defaultOptions: {
          queries: {
            staleTime: 60_000, // Native API Cache timing boundary
            retry: (failureCount: number, error: any) => {
              if (error?.response?.status === 401) return false;
              if (error?.response?.status === 403) return false;
              return failureCount < 2;
            },
          },
        },
      })
  );

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <QueryClientProvider client={queryClient}>
        {children}
        <Toaster position="top-right" richColors />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
