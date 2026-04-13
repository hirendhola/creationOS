'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

const tabs = [
  { label: 'General', href: '/dashboard/settings/general' },
  { label: 'Workspace', href: '/dashboard/settings/workspace' },
  { label: 'Members', href: '/dashboard/settings/members' },
  { label: 'Billing', href: '/dashboard/settings/billing' },
  { label: 'API Keys', href: '/dashboard/settings/api-keys' },
  { label: 'Notifications', href: '/dashboard/settings/notifications' },
]

export default function SettingsLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname()

  return (
    <div className="max-w-4xl mx-auto pb-16">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
        <p className="text-muted-foreground text-sm mt-1">Manage your account and workspace.</p>
      </div>

      {/* Tab Nav */}
      <nav className="flex gap-1 border-b border-border/60 mb-8 overflow-x-auto no-scrollbar">
        {tabs.map((tab) => {
          const active = pathname === tab.href
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors -mb-px ${
                active
                  ? 'border-foreground text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </Link>
          )
        })}
      </nav>

      {children}
    </div>
  )
}
