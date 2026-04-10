import React from "react";
import { WorkspaceProvider } from "@/components/workspace-provider";

export default function EditorLayout({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceProvider>
      <div className="flex h-screen w-full bg-neutral-950 text-neutral-50 overflow-hidden relative font-sans selection:bg-indigo-500/30">
        <main className="flex-1 flex flex-col overflow-hidden">
          {children}
        </main>
      </div>
    </WorkspaceProvider>
  );
}
