import type { ReactNode } from 'react'
import { SidebarProvider, SidebarInset } from '@workspace/ui/components/sidebar'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { TopBar } from '@/components/layout/top-bar'
import { WorkspaceGuard } from '@/components/shared/workspace-guard'

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <WorkspaceGuard>
        <AppSidebar />
        <SidebarInset>
          <TopBar />
          <main className="flex-1 overflow-y-auto p-6 bg-background">
            {children}
          </main>
        </SidebarInset>
      </WorkspaceGuard>
    </SidebarProvider>
  )
}
