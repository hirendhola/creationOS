'use client'

import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { qk } from '@/lib/query-keys'
import { apiClient } from '@/lib/api-client'
import { BYPASS_AUTH } from '@/lib/dev-config'
import { Button } from '@workspace/ui/components/button'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowUp01Icon } from '@hugeicons/core-free-icons'

type Plan = 'FREE' | 'PRO' | 'AGENCY'

const planOrder: Record<Plan, number> = { FREE: 0, PRO: 1, AGENCY: 2 }

function meetsRequirement(current: Plan | undefined, required: Plan): boolean {
  if (BYPASS_AUTH) return true // Dev mode: all features unlocked
  if (!current) return false
  return (planOrder[current] ?? 0) >= (planOrder[required] ?? 0)
}

interface PlanGateProps {
  requires: Plan
  children: ReactNode
  fallback?: ReactNode
}

export function PlanGate({ requires, children, fallback }: PlanGateProps) {
  const { data: subscription } = useQuery({
    queryKey: qk.billing.subscription(),
    queryFn: async () => {
      const { data } = await apiClient.get('/billing/subscription')
      return data as { plan: Plan }
    },
    staleTime: 5 * 60_000,
  })

  if (!meetsRequirement(subscription?.plan, requires)) {
    return (
      fallback ?? (
        <div className="flex flex-col items-center gap-4 py-16 px-6 text-center border-2 border-dashed border-border/50 rounded-2xl">
          <p className="text-sm text-muted-foreground">
            This feature requires the <strong>{requires}</strong> plan.
          </p>
          <Button variant="outline" size="sm" className="gap-2 rounded-full" >
            <a href="/settings/billing">
              Upgrade Plan
              <HugeiconsIcon icon={ArrowUp01Icon} className="size-3.5" strokeWidth={2} />
            </a>
          </Button>
        </div>
      )
    )
  }

  return <>{children}</>
}
