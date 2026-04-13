'use client'

import { useQuery } from '@tanstack/react-query'
import { qk } from '@/lib/query-keys'
import { apiClient } from '@/lib/api-client'
import { BYPASS_AUTH } from '@/lib/dev-config'
import { HugeiconsIcon } from '@hugeicons/react'
import { Alert01Icon } from '@hugeicons/core-free-icons'

interface Quota {
  used: number
  limit: number
  type: string
}

export function QuotaAlert() {
  const { data } = useQuery({
    queryKey: qk.billing.quota(),
    queryFn: async () => {
      const { data } = await apiClient.get<Quota>('/billing/quota')
      return data
    },
    enabled: !BYPASS_AUTH,
    staleTime: 5 * 60_000,
  })

  if (!data) return null

  const pct = Math.round((data.used / data.limit) * 100)
  if (pct < 80) return null

  return (
    <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 text-sm mb-6">
      <HugeiconsIcon icon={Alert01Icon} className="size-4 shrink-0" strokeWidth={2} />
      <span>
        You've used <strong>{pct}%</strong> of your monthly video credits ({data.used}/{data.limit}).{' '}
        <a href="/settings/billing" className="underline font-medium">
          Upgrade your plan
        </a>{' '}
        to avoid interruptions.
      </span>
    </div>
  )
}
