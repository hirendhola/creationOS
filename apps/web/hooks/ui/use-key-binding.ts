'use client'

import { useEffect } from 'react'

type KeyCombo = string // e.g. 'Space', 'ctrl+s', 'Meta+z'

function matchesCombo(event: KeyboardEvent, combo: KeyCombo): boolean {
  const parts = combo.toLowerCase().split('+')
  const key = parts[parts.length - 1]
  const needsCtrl = parts.includes('ctrl')
  const needsMeta = parts.includes('meta')
  const needsShift = parts.includes('shift')
  const needsAlt = parts.includes('alt')

  return (
    event.key.toLowerCase() === key &&
    event.ctrlKey === needsCtrl &&
    event.metaKey === needsMeta &&
    event.shiftKey === needsShift &&
    event.altKey === needsAlt
  )
}

export function useKeyBinding(
  bindings: Record<KeyCombo, () => void>,
  options?: { enabled?: boolean }
) {
  const enabled = options?.enabled ?? true

  useEffect(() => {
    if (!enabled) return

    const handler = (e: KeyboardEvent) => {
      for (const [combo, action] of Object.entries(bindings)) {
        if (matchesCombo(e, combo)) {
          e.preventDefault()
          action()
          break
        }
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [bindings, enabled])
}
