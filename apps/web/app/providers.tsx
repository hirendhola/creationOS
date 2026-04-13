'use client'

import {
  QueryClient,
  QueryClientProvider,
  QueryCache,
  MutationCache,
} from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { ThemeProvider } from 'next-themes'
import { Toaster } from '@workspace/ui/components/sonner'
import { useAuthStore } from '@/stores/auth.store'
import { useWorkspaceStore } from '@/stores/workspace.store'
import { BYPASS_AUTH } from '@/lib/dev-config'
import { WebSocketProvider } from '@/components/providers/websocket-provider'

function makeQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error: unknown) => {
        console.error('[QueryCache Error]', error)
      },
    }),
    mutationCache: new MutationCache({
      onError: (error: unknown) => {
        const err = error as { response?: { status?: number } }
        if (err?.response?.status === 401 && !BYPASS_AUTH) {
          useAuthStore.getState().clear()
          useWorkspaceStore.getState().clear()
          window.location.href = '/login'
        }
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        retry: (failureCount, error: unknown) => {
          const err = error as { response?: { status?: number } }
          if (err?.response?.status === 401) return false
          if (err?.response?.status === 403) return false
          if (err?.response?.status === 404) return false
          return failureCount < 2
        },
      },
    },
  })
}

let browserQueryClient: QueryClient | undefined

function getQueryClient() {
  if (typeof window === 'undefined') return makeQueryClient()
  if (!browserQueryClient) browserQueryClient = makeQueryClient()
  return browserQueryClient
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => getQueryClient())

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <QueryClientProvider client={queryClient}>
        <WebSocketProvider>
          {children}
        </WebSocketProvider>
        <Toaster position="top-right" richColors />
      </QueryClientProvider>
    </ThemeProvider>
  )
}
