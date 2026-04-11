import React from "react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Header } from "@/components/layout/header";
import { SidebarProvider, SidebarInset } from "@workspace/ui/components/sidebar";
import { WorkspaceGuard } from "@/components/shared/workspace-guard";
import { AsyncBoundary } from "@/components/shared/async-boundary";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <WorkspaceGuard>
        <AppSidebar />
        <SidebarInset>
          <Header />
          <main className="flex-1 overflow-y-auto w-full p-4 md:p-6 bg-background text-foreground selection:bg-indigo-500/30">
            <AsyncBoundary>
              {children}
            </AsyncBoundary>
          </main>
        </SidebarInset>
      </WorkspaceGuard>
    </SidebarProvider>
  );
}
