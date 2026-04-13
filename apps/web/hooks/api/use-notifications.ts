import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { qk } from '@/lib/query-keys'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Notification {
  id: string
  title: string
  body: string
  type: string
  readAt: string | null
  createdAt: string
}

export interface NotificationPreferences {
  emailOnBatchComplete: boolean
  emailOnRenderFailed: boolean
  appOnBatchComplete: boolean
  appOnRenderFailed: boolean
  appOnInsightReady: boolean
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useNotifications() {
  return useQuery({
    queryKey: qk.notifications.all(),
    queryFn: async () => {
      const { data } = await apiClient.get<Notification[]>('/notifications')
      return data
    },
    refetchInterval: 30_000, // Poll every 30s for new notifications
  })
}

export function useMarkAllRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      await apiClient.post('/notifications/mark-all-read')
    },
    // Optimistic update: mark all as read immediately in cache
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: qk.notifications.all() })
      const previous = qc.getQueryData(qk.notifications.all())
      qc.setQueryData(qk.notifications.all(), (old: Notification[] | undefined) =>
        old?.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() }))
      )
      return { previous }
    },
    onError: (_err, _vars, ctx) => {
      qc.setQueryData(qk.notifications.all(), ctx?.previous)
    },
    onSettled: () => qc.invalidateQueries({ queryKey: qk.notifications.all() }),
  })
}

export function useNotificationPreferences() {
  return useQuery({
    queryKey: qk.notifications.preferences(),
    queryFn: async () => {
      const { data } = await apiClient.get<NotificationPreferences>(
        '/notifications/preferences'
      )
      return data
    },
  })
}

export function useUpdateNotificationPreferences() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: Partial<NotificationPreferences>) => {
      await apiClient.put('/notifications/preferences', input)
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: qk.notifications.preferences() }),
  })
}
