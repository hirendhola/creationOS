'use client'

import { useSession, useLogout } from '@/hooks/api/use-auth'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Settings01Icon,
  Logout01Icon,
} from '@hugeicons/core-free-icons'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@workspace/ui/components/dropdown-menu'
import { Avatar, AvatarFallback } from '@workspace/ui/components/avatar'
import { useRouter } from 'next/navigation'

export function NavUser() {
  const { data: user } = useSession()
  const logout = useLogout()
  const router = useRouter()

  const initials = user?.name
    ? user.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()
    : 'U'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button className="flex items-center gap-2.5 w-full px-2 py-2 rounded-xl hover:bg-muted transition-colors text-left" />
        }
      >
        <Avatar className="size-7 shrink-0">
          <AvatarFallback className="text-[10px] font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="flex flex-col min-w-0 flex-1">
          <span className="text-sm font-medium truncate leading-tight">
            {user?.name ?? 'User'}
          </span>
          <span className="text-[10px] text-muted-foreground truncate">
            {user?.email ?? ''}
          </span>
        </div>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-48 rounded-xl">
        <DropdownMenuItem
          onClick={() => router.push('/dashboard/settings')}
          className="flex items-center gap-2 cursor-pointer"
        >
          <HugeiconsIcon icon={Settings01Icon} className="size-4" strokeWidth={1.5} />
          Settings
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
          className="flex items-center gap-2 cursor-pointer text-red-500 focus:text-red-500"
        >
          <HugeiconsIcon icon={Logout01Icon} className="size-4" strokeWidth={1.5} />
          {logout.isPending ? 'Signing out…' : 'Sign out'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
