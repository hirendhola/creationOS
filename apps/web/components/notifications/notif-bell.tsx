'use client'

import { useNotifications, useMarkAllRead } from '@/hooks/api/use-notifications'
import { HugeiconsIcon } from '@hugeicons/react'
import { Notification01Icon } from '@hugeicons/core-free-icons'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@workspace/ui/components/dropdown-menu'
import { Button } from '@workspace/ui/components/button'
import { BYPASS_AUTH } from '@/lib/dev-config'

export function NotifBell() {
  const { data: notifications } = useNotifications()
  const markAllRead = useMarkAllRead()

  const unreadCount = notifications?.filter((n) => !n.readAt).length ?? 0

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
            className="relative p-1.5 rounded-lg hover:bg-muted transition-colors"
          />
        }
      >
        <HugeiconsIcon icon={Notification01Icon} className="size-5" strokeWidth={1.5} />
        {unreadCount > 0 && (
          <span className="absolute top-0.5 right-0.5 size-4 bg-indigo-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center pointer-events-none">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-80 rounded-2xl p-0 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border/60">
          <span className="text-sm font-semibold">Notifications</span>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => markAllRead.mutate()}
              disabled={markAllRead.isPending}
              className="text-xs h-7 rounded-lg"
            >
              Mark all read
            </Button>
          )}
        </div>
        <div className="max-h-80 overflow-y-auto">
          {!notifications || notifications.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-8">
              {BYPASS_AUTH ? 'No notifications (bypass mode).' : 'No notifications yet.'}
            </p>
          ) : (
            notifications.slice(0, 10).map((notif) => (
              <div
                key={notif.id}
                className={`px-4 py-3 border-b border-border/40 last:border-0 ${!notif.readAt ? 'bg-indigo-500/5' : ''}`}
              >
                <p className="text-sm font-medium leading-snug">{notif.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{notif.body}</p>
                <p className="text-[10px] text-muted-foreground/60 mt-1 font-mono">
                  {new Date(notif.createdAt).toLocaleDateString()}
                </p>
              </div>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
