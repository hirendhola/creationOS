'use client'

import React, { useEffect, useState } from 'react'
import { loadStripe } from '@stripe/stripe-js'
import {
  EmbeddedCheckoutProvider,
  EmbeddedCheckout
} from '@stripe/react-stripe-js'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from '@workspace/ui/components/dialog'
import { useCreateCheckoutSession } from '@/hooks/api/use-billing'
import { Skeleton } from '@workspace/ui/components/skeleton'
import { HugeiconsIcon } from '@hugeicons/react'
import { AlertCircleIcon } from '@hugeicons/core-free-icons'

// Initialize Stripe outside of component
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder')

interface StripeCheckoutModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function StripeCheckoutModal({ open, onOpenChange }: StripeCheckoutModalProps) {
  const { refetch, data, isFetching, isError } = useCreateCheckoutSession()
  const [clientSecret, setClientSecret] = useState<string | null>(null)

  // Fetch checkout session when dialog opens
  useEffect(() => {
    if (open) {
      setClientSecret(null)
      refetch().then(res => {
        if (res.data?.clientSecret) {
          setClientSecret(res.data.clientSecret)
        }
      })
    }
  }, [open, refetch])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl h-[85vh] flex flex-col p-0 overflow-hidden bg-background">
        <DialogHeader className="px-6 py-4 border-b border-white/5 shrink-0">
          <DialogTitle>Upgrade your plan</DialogTitle>
          <DialogDescription>
            Complete your purchase securely via Stripe.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {isFetching && !clientSecret && (
            <div className="space-y-4">
              <Skeleton className="h-[200px] w-full rounded-2xl" />
              <Skeleton className="h-[400px] w-full rounded-2xl" />
            </div>
          )}

          {isError && (
            <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
              <div className="p-4 bg-red-500/10 rounded-full">
                <HugeiconsIcon icon={AlertCircleIcon} className="size-8 text-red-500" />
              </div>
              <h3 className="font-semibold text-lg text-red-500">Checkout Unavailable</h3>
              <p className="text-muted-foreground text-sm max-w-md text-balance">
                We weren't able to generate a secure checkout session at this time.
                Please ensure you have a working network connection and try again.
              </p>
            </div>
          )}

          {clientSecret && (
            <div className="w-full h-full min-h-[500px]">
              <EmbeddedCheckoutProvider
                stripe={stripePromise}
                options={{ clientSecret }}
              >
                <EmbeddedCheckout />
              </EmbeddedCheckoutProvider>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
