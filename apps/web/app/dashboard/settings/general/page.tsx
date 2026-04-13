'use client'

import { useSession } from '@/hooks/api/use-auth'
import { Card, CardContent } from '@workspace/ui/components/card'
import { Avatar, AvatarFallback } from '@workspace/ui/components/avatar'
import { Skeleton } from '@workspace/ui/components/skeleton'

export default function GeneralSettingsPage() {
  const { data: user, isLoading } = useSession()

  const initials = user?.name
    ? user.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()
    : 'U'

  return (
    <div className="flex flex-col gap-6">
      <Card className="rounded-2xl border-border/60">
        <CardContent className="p-6">
          <h2 className="text-sm font-semibold mb-4 uppercase tracking-widest text-muted-foreground">Profile</h2>
          {isLoading ? (
            <div className="flex items-center gap-4">
              <Skeleton className="size-14 rounded-2xl" />
              <div className="flex flex-col gap-2">
                <Skeleton className="h-4 w-32 rounded" />
                <Skeleton className="h-3 w-48 rounded" />
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <Avatar className="size-14 rounded-2xl">
                <AvatarFallback className="rounded-2xl text-xl font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-semibold">{user?.name}</p>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
