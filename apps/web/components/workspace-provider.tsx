"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useWorkspaces, type Workspace } from "@/hooks/use-workspaces";
import { HugeiconsIcon } from "@hugeicons/react";
import { Loading02Icon } from "@hugeicons/core-free-icons";

interface WorkspaceContextType {
  activeWorkspace: Workspace | null;
  setActiveWorkspaceId: (id: string) => void;
  workspaces: Workspace[];
  isLoading: boolean;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const { data: workspaces, isLoading } = useWorkspaces();
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);

  // Auto-select the first workspace if none is selected
  useEffect(() => {
    if (workspaces && workspaces.length > 0 && !activeWorkspaceId) {
      // In a real app, you might check localStorage or a user preference first
      setActiveWorkspaceId(workspaces[0]!.id);
    }
  }, [workspaces, activeWorkspaceId]);

  const activeWorkspace = workspaces?.find((w) => w.id === activeWorkspaceId) || null;

  if (isLoading) {
    return (
      <div className="flex min-h-dvh w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4 text-muted-foreground animate-pulse">
           <HugeiconsIcon icon={Loading02Icon} className="size-8 animate-spin" strokeWidth={1.5} />
           <span className="text-sm font-medium tracking-widest uppercase">Mounting Workspace...</span>
        </div>
      </div>
    );
  }

  // If we fetched successfully but there belong to zero workspaces:
  // Render an Empty State forcing them to create one
  if (!isLoading && (!workspaces || workspaces.length === 0)) {
    // We would redirect to an onboarding flow here
    // window.location.href = "/onboarding"
  }

  return (
    <WorkspaceContext.Provider
      value={{
        activeWorkspace,
        setActiveWorkspaceId,
        workspaces: workspaces || [],
        isLoading,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspaceContext() {
  const context = useContext(WorkspaceContext);
  if (context === undefined) {
    throw new Error("useWorkspaceContext must be used within a WorkspaceProvider");
  }
  return context;
}
