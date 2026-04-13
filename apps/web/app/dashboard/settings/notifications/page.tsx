'use client'

import { useNotificationPreferences, useUpdateNotificationPreferences } from '@/hooks/api/use-notifications'
import type { NotificationPreferences } from '@/hooks/api/use-notifications'
import { Card, CardContent } from '@workspace/ui/components/card'
import { Switch } from '@workspace/ui/components/switch'
import { Label } from '@workspace/ui/components/label'
import { Skeleton } from '@workspace/ui/components/skeleton'
import { toast } from 'sonner'

const prefs = [
  { key: 'emailOnBatchComplete', label: 'Email when batch completes', channel: 'Email' },
  { key: 'emailOnRenderFailed', label: 'Email when render fails', channel: 'Email' },
  { key: 'appOnBatchComplete', label: 'In-app when batch completes', channel: 'In-App' },
  { key: 'appOnRenderFailed', label: 'In-app when render fails', channel: 'In-App' },
  { key: 'appOnInsightReady', label: 'In-app when AI insights are ready', channel: 'In-App' },
] as const

export default function NotificationsSettingsPage() {
  const { data, isLoading } = useNotificationPreferences()
  const update = useUpdateNotificationPreferences()

  const toggle = async (key: keyof NotificationPreferences, value: boolean) => {
    try {
      await update.mutateAsync({ [key]: value })
      toast.success('Preference saved')
    } catch {
      toast.error('Failed to update preference.')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {['Email', 'In-App'].map((channel) => (
        <Card key={channel} className="rounded-2xl border-border/60">
          <CardContent className="p-6">
            <h2 className="text-sm font-semibold mb-4 uppercase tracking-widest text-muted-foreground">
              {channel}
            </h2>
            <div className="flex flex-col gap-4">
              {prefs.filter((p) => p.channel === channel).map((pref) => (
                <div key={pref.key} className="flex items-center justify-between gap-4">
                  <Label htmlFor={pref.key} className="text-sm font-normal cursor-pointer">
                    {pref.label}
                  </Label>
                  {isLoading ? (
                    <Skeleton className="h-5 w-9 rounded-full" />
                  ) : (
                    <Switch
                      id={pref.key}
                      checked={(data as NotificationPreferences | undefined)?.[pref.key] ?? false}
                      onCheckedChange={(v: boolean) => toggle(pref.key, v)}
                      disabled={update.isPending}
                    />
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
