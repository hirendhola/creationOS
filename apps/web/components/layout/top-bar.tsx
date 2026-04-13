'use client'

import { usePathname } from 'next/navigation'
import { SidebarTrigger } from '@workspace/ui/components/sidebar'
import { Separator } from '@workspace/ui/components/separator'
import { NotifBell } from '@/components/notifications/notif-bell'

// Build a human-readable breadcrumb from the pathname
function useBreadcrumb() {
  const pathname = usePathname()
  const parts = pathname.split('/').filter(Boolean)
  return parts.map((part) => {
    // Skip UUIDs in breadcrumb
    if (/^[0-9a-f-]{36}$/.test(part)) return null
    return part.charAt(0).toUpperCase() + part.slice(1).replace(/-/g, ' ')
  }).filter(Boolean) as string[]
}

export function TopBar() {
  const breadcrumb = useBreadcrumb()

  return (
    <header className="flex h-14 items-center gap-3 px-4 border-b border-border/60 bg-background/80 backdrop-blur-sm sticky top-0 z-10">
      <SidebarTrigger className="size-7" />
      <Separator orientation="vertical" className="h-4" />

      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm" aria-label="Breadcrumb">
        {breadcrumb.map((crumb, i) => (
          <span key={crumb} className="flex items-center gap-1.5">
            {i > 0 && <span className="text-muted-foreground/40">/</span>}
            <span
              className={
                i === breadcrumb.length - 1
                  ? 'text-foreground font-medium'
                  : 'text-muted-foreground'
              }
            >
              {crumb}
            </span>
          </span>
        ))}
      </nav>

      <div className="ml-auto flex items-center gap-2">
        <NotifBell />
      </div>
    </header>
  )
}
