import { Header } from "@/components/header";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarProvider, SidebarInset } from "@workspace/ui/components/sidebar";
import { WorkspaceProvider } from "@/components/workspace-provider";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <WorkspaceProvider>
      <SidebarProvider>
        <div className="flex min-h-dvh w-full bg-background selection:bg-indigo-100 selection:text-indigo-900 dark:selection:bg-indigo-900/40 dark:selection:text-indigo-100 overflow-hidden relative">
          <AppSidebar />
          <SidebarInset className="flex flex-1 flex-col overflow-hidden bg-background">
            <header className="flex h-14 shrink-0 items-center justify-between border-b border-border/40 px-6 backdrop-blur-md sticky top-0 z-10">
              <div className="flex items-center gap-4">
                <Header />
              </div>
            </header>
            
            <main className="flex-1 overflow-y-auto px-6 py-8 md:px-8 lg:px-12">
              <div className="mx-auto max-w-6xl w-full">
                {children}
              </div>
            </main>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </WorkspaceProvider>
  );
}
