'use client'

import { useClipboard } from '@/hooks/ui/use-clipboard'
import { Button } from '@workspace/ui/components/button'
import { HugeiconsIcon } from '@hugeicons/react'
import { Copy01Icon, TickDouble02Icon } from '@hugeicons/core-free-icons'

interface CopyButtonProps {
  text: string
  size?: 'sm' | 'default'
}

export function CopyButton({ text, size = 'sm' }: CopyButtonProps) {
  const { copy, copied } = useClipboard()

  return (
    <Button
      variant="ghost"
      size={size}
      onClick={() => copy(text)}
      className="gap-1.5 font-mono text-xs"
      aria-label="Copy to clipboard"
    >
      <HugeiconsIcon
        icon={copied ? TickDouble02Icon : Copy01Icon}
        className="size-3.5"
        strokeWidth={2}
      />
      {copied ? 'Copied' : 'Copy'}
    </Button>
  )
}
