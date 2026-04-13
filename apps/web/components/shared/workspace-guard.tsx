'use client'

import { useWorkspaceStore } from '@/stores/workspace.store'
import { useWorkspaces } from '@/hooks/api/use-workspaces'
import { BYPASS_AUTH, DEV_WORKSPACE } from '@/lib/dev-config'
import type { ReactNode } from 'react'
import { Button } from '@workspace/ui/components/button'
import { HugeiconsIcon } from '@hugeicons/react'
import { Building03Icon, PlusSignIcon } from '@hugeicons/core-free-icons'
import { Skeleton } from '@workspace/ui/components/skeleton'
import Link from 'next/link'

export function WorkspaceGuard({ children }: { children: ReactNode }) {
  const { activeWorkspaceId, setActiveWorkspace } = useWorkspaceStore()

  // Dev bypass: inject dev workspace and render children immediately
  if (BYPASS_AUTH) {
    if (!activeWorkspaceId) setActiveWorkspace(DEV_WORKSPACE.id)
    return <>{children}</>
  }

  return <WorkspaceGuardInner setActiveWorkspace={setActiveWorkspace} activeWorkspaceId={activeWorkspaceId}>{children}</WorkspaceGuardInner>
}

function WorkspaceGuardInner({
  children,
  activeWorkspaceId,
  setActiveWorkspace,
}: {
  children: ReactNode
  activeWorkspaceId: string | null
  setActiveWorkspace: (id: string) => void
}) {
  const { data: workspaces, isLoading } = useWorkspaces()

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col gap-4 w-64">
          <Skeleton className="h-8 w-40 rounded-lg" />
          <Skeleton className="h-4 w-full rounded" />
        </div>
      </div>
    )
  }

  if (!workspaces || workspaces.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-background gap-6">
        <div className="flex aspect-square size-16 items-center justify-center rounded-2xl bg-neutral-100 dark:bg-neutral-900 border border-border/50 shadow-inner">
          <HugeiconsIcon icon={Building03Icon} className="size-6 text-neutral-400" strokeWidth={1.5} />
        </div>
        <div className="flex flex-col items-center gap-2 max-w-sm text-center">
          <h2 className="text-2xl font-semibold tracking-tight">No Workspace Found</h2>
          <p className="text-muted-foreground text-sm">
            Create a workspace to access CreationOS.
          </p>
        </div>
        <Link href="/register">
          <Button className="gap-2 rounded-full px-6">
            <HugeiconsIcon icon={PlusSignIcon} className="size-4" strokeWidth={2} />
            Create Workspace
          </Button>
        </Link>
      </div>
    )
  }

  // Auto-assign first workspace if none is active
  if (!activeWorkspaceId) {
    const first = workspaces[0]
    if (first) {
      setActiveWorkspace(first.id)
    }
    return null
  }

  return <>{children}</>
}
