"use client";

import { useWorkspaceStore } from "@/stores/workspace.store";
import { useWorkspaces } from "@/hooks/api/use-workspaces";
import { ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { PlusSignIcon, Building03Icon } from "@hugeicons/core-free-icons";

export function WorkspaceGuard({ children }: { children: ReactNode }) {
  const { activeWorkspaceId, setActiveWorkspace } = useWorkspaceStore();
  const { data: workspaces, isLoading } = useWorkspaces();

  if (isLoading) {
    return <div className="flex h-screen w-full items-center justify-center bg-background"><div className="animate-pulse text-muted-foreground text-sm uppercase tracking-widest font-mono">Initializing Organization Bounds...</div></div>;
  }

  if (!workspaces || workspaces.length === 0) {
    return (
       <div className="flex flex-col items-center justify-center h-screen bg-background text-foreground gap-6">
         <div className="flex aspect-square size-16 items-center justify-center rounded-2xl bg-neutral-100 dark:bg-neutral-900 border border-border/50 shadow-inner">
           <HugeiconsIcon icon={Building03Icon} className="size-6 text-neutral-400" />
         </div>
         <div className="flex flex-col items-center gap-2 max-w-sm text-center">
            <h2 className="text-2xl font-semibold tracking-tight">Organization Required</h2>
            <p className="text-muted-foreground text-sm">Please create a workspace to access the platform's generation tools.</p>
         </div>
       </div>
    );
  }

  if (!activeWorkspaceId) {
     if (workspaces && workspaces[0]) {
       setActiveWorkspace(workspaces[0].id);
     }
     return null; // Next render handles children
  }

  return <>{children}</>;
}
