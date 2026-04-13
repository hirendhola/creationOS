'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Home01Icon,
  Megaphone01Icon,
  VideoReplayIcon,
  NoteIcon,
  UserIcon,
  GridViewIcon,
  BarChartIcon,
  PaintBrushIcon,
  Settings01Icon,
} from '@hugeicons/core-free-icons'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from '@workspace/ui/components/sidebar'
import { NavUser } from '@/components/layout/nav-user'
import { useWorkspaceStore } from '@/stores/workspace.store'
import { useWorkspaces } from '@/hooks/api/use-workspaces'

const navItems = [
  { label: 'Home', href: '/dashboard/home', icon: Home01Icon, exact: true },
  { label: 'Campaigns', href: '/dashboard/campaigns', icon: Megaphone01Icon },
  { label: 'Videos', href: '/dashboard/videos', icon: VideoReplayIcon },
  { label: 'Scripts', href: '/dashboard/scripts', icon: NoteIcon },
  { label: 'Actors', href: '/dashboard/actors', icon: UserIcon },
  { label: 'Batch', href: '/dashboard/batch', icon: GridViewIcon },
  { label: 'Analytics', href: '/dashboard/analytics', icon: BarChartIcon },
]

const bottomNavItems = [
  { label: 'Brand Kit', href: '/dashboard/brand-kit', icon: PaintBrushIcon },
  { label: 'Settings', href: '/dashboard/settings', icon: Settings01Icon },
]

export function AppSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { activeWorkspaceId } = useWorkspaceStore()
  const { data: workspaces } = useWorkspaces()
  const activeWorkspace = workspaces?.find((w) => w.id === activeWorkspaceId)

  const isActive = (href: string, exact = false) => {
    if (exact) return pathname === href
    return pathname.startsWith(href)
  }

  return (
    <Sidebar>
      {/* Workspace Header */}
      <SidebarHeader className="px-4 py-4">
        <div className="flex items-center gap-2.5">
          <div className="size-7 rounded-lg bg-foreground flex items-center justify-center shrink-0">
            <span className="text-background font-bold text-xs">C</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-semibold truncate leading-tight">
              {activeWorkspace?.name ?? 'CreationOS'}
            </span>
            <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono truncate">
              {activeWorkspace?.slug ?? 'workspace'}
            </span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {/* Main Nav */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] uppercase tracking-widest text-muted-foreground/60 px-2">
            Platform
          </SidebarGroupLabel>
          <SidebarMenu>
            {navItems.map((item) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  isActive={isActive(item.href, item.exact)}
                  className="rounded-xl"
                  onClick={() => router.push(item.href)}
                >
                  <HugeiconsIcon
                    icon={item.icon}
                    className="size-4"
                    strokeWidth={isActive(item.href, item.exact) ? 2 : 1.5}
                  />
                  <span>{item.label}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>

        <SidebarSeparator />

        {/* Bottom Nav */}
        <SidebarGroup>
          <SidebarMenu>
            {bottomNavItems.map((item) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  isActive={isActive(item.href)}
                  className="rounded-xl"
                  onClick={() => router.push(item.href)}
                >
                  <HugeiconsIcon
                    icon={item.icon}
                    className="size-4"
                    strokeWidth={isActive(item.href) ? 2 : 1.5}
                  />
                  <span>{item.label}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="px-2 pb-4">
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  )
}
