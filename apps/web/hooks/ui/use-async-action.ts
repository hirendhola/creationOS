'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api-client'

// ─── useAsyncAction ───────────────────────────────────────────────────────────
// Wraps any async mutation with toast feedback.
// Zero try/catch in component files — this handles it all.

interface Options {
  successMessage?: string
  errorMessage?: string
  onSuccess?: () => void
}

export function useAsyncAction<T>(
  action: (data: T) => Promise<unknown>,
  options?: Options
) {
  const [isPending, setIsPending] = useState(false)

  const execute = async (data: T) => {
    setIsPending(true)
    try {
      await action(data)
      if (options?.successMessage) {
        toast.success(options.successMessage)
      }
      options?.onSuccess?.()
    } catch (err) {
      const msg = options?.errorMessage ?? getApiErrorMessage(err)
      toast.error(msg)
    } finally {
      setIsPending(false)
    }
  }

  return { execute, isPending }
}
