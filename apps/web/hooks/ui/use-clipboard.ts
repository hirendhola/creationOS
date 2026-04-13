'use client'

import { useState, useCallback } from 'react'
import { toast } from 'sonner'

export function useClipboard(timeoutMs = 2000) {
  const [copied, setCopied] = useState(false)

  const copy = useCallback(
    async (text: string) => {
      try {
        await navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), timeoutMs)
      } catch {
        toast.error('Failed to copy to clipboard')
      }
    },
    [timeoutMs]
  )

  return { copy, copied }
}
