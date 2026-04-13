'use client'

import { useBillingSubscription, useInvoices } from '@/hooks/api/use-billing'
import { Card, CardContent } from '@workspace/ui/components/card'
import { Button } from '@workspace/ui/components/button'
import { Badge } from '@workspace/ui/components/badge'
import { Skeleton } from '@workspace/ui/components/skeleton'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { StripeCheckoutModal } from '@/components/billing/stripe-checkout-modal'
import { useState } from 'react'

export default function BillingSettingsPage() {
  const { data: sub, isLoading: loadingSub } = useBillingSubscription()
  const { data: invoices, isLoading: loadingInvoices } = useInvoices()
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false)

  return (
    <div className="flex flex-col gap-6">
      {/* Subscription */}
      <Card className="rounded-2xl border-border/60">
        <CardContent className="p-6">
          <h2 className="text-sm font-semibold mb-4 uppercase tracking-widest text-muted-foreground">
            Current Plan
          </h2>
          {loadingSub ? (
            <Skeleton className="h-10 w-48 rounded-xl" />
          ) : (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Badge className="text-sm px-3 py-1 rounded-full bg-indigo-500 text-white border-0">
                  {sub?.plan ?? 'FREE'}
                </Badge>
                <span className="text-sm text-muted-foreground capitalize">
                  {sub?.status?.toLowerCase() ?? 'active'}
                </span>
                {sub?.renewsAt && (
                  <span className="text-xs text-muted-foreground font-mono">
                    Renews {new Date(sub.renewsAt).toLocaleDateString()}
                  </span>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                className="rounded-lg gap-1.5"
                onClick={() => setIsCheckoutOpen(true)}
              >
                Upgrade
                <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5" strokeWidth={2} />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Invoices */}
      <Card className="rounded-2xl border-border/60">
        <CardContent className="p-6">
          <h2 className="text-sm font-semibold mb-4 uppercase tracking-widest text-muted-foreground">
            Invoices
          </h2>
          {loadingInvoices ? (
            <div className="flex flex-col gap-2">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full rounded-xl" />)}
            </div>
          ) : !invoices || invoices.length === 0 ? (
            <p className="text-sm text-muted-foreground">No invoices yet.</p>
          ) : (
            <div className="flex flex-col divide-y divide-border/40">
              {invoices.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-mono">
                      {(inv.amount / 100).toFixed(2)} {inv.currency.toUpperCase()}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(inv.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="text-[10px] rounded-full font-mono">
                      {inv.status}
                    </Badge>
                    {inv.invoiceUrl && (
                      <a href={inv.invoiceUrl} target="_blank" rel="noreferrer" className="text-xs text-indigo-500 hover:underline">
                        Download
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <StripeCheckoutModal open={isCheckoutOpen} onOpenChange={setIsCheckoutOpen} />
    </div>
  )
}
