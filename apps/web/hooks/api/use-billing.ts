import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { qk } from '@/lib/query-keys'
import { BYPASS_AUTH } from '@/lib/dev-config'

// ─── Types ────────────────────────────────────────────────────────────────────

export type Plan = 'FREE' | 'PRO' | 'AGENCY'

export interface Subscription {
  plan: Plan
  status: 'ACTIVE' | 'PAST_DUE' | 'CANCELLED'
  renewsAt: string | null
}

export interface CreditLedger {
  balance: number
  used: number
  limit: number
  transactions: Array<{
    id: string
    amount: number
    reason: string
    createdAt: string
  }>
}

export interface Quota {
  used: number
  limit: number
  resetsAt: string
}

export interface Invoice {
  id: string
  amount: number
  currency: string
  status: string
  paidAt: string | null
  invoiceUrl: string | null
  createdAt: string
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useBillingSubscription() {
  return useQuery({
    queryKey: qk.billing.subscription(),
    queryFn: async () => {
      if (BYPASS_AUTH)
        return { plan: 'AGENCY', status: 'ACTIVE', renewsAt: null } as Subscription
      const { data } = await apiClient.get<Subscription>('/billing/subscription')
      return data
    },
    staleTime: 5 * 60_000,
  })
}

export function useBillingCredits() {
  return useQuery({
    queryKey: qk.billing.credits(),
    queryFn: async () => {
      if (BYPASS_AUTH)
        return { balance: 100, used: 0, limit: 100, transactions: [] } as CreditLedger
      const { data } = await apiClient.get<CreditLedger>('/billing/credits')
      return data
    },
  })
}

export function useBillingQuota() {
  return useQuery({
    queryKey: qk.billing.quota(),
    queryFn: async () => {
      const { data } = await apiClient.get<Quota>('/billing/quota')
      return data
    },
    enabled: !BYPASS_AUTH,
  })
}

export function useInvoices() {
  return useQuery({
    queryKey: qk.billing.invoices(),
    queryFn: async () => {
      const { data } = await apiClient.get<Invoice[]>('/billing/invoices')
      return data
    },
    enabled: !BYPASS_AUTH,
  })
}

export function useCreateCheckoutSession() {
  return useQuery({
    queryKey: ['billing', 'checkout'],
    // We only fetch a checkout session when requested by explicit enabling
    queryFn: async () => {
      const { data } = await apiClient.post<{ clientSecret: string }>('/billing/checkout-session')
      return data
    },
    enabled: false,
  })
}
