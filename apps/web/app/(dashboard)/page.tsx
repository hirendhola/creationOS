import { HugeiconsIcon } from "@hugeicons/react";
import { PlusSignIcon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { Button } from "@workspace/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@workspace/ui/components/card";

import { useWorkspaceStore } from "@/stores/workspace.store";
export default function DashboardPage() {
  const { activeWorkspaceId } = useWorkspaceStore();
  return (
    <div className="flex flex-col gap-8 w-full max-w-5xl mx-auto anime-fade-in pb-20">
      <div className="flex justify-between items-end">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl tracking-tight font-semibold text-foreground">Welcome back</h1>
          <p className="text-muted-foreground">Here is an overview of your workspace today.</p>
        </div>
        <Link href="/dashboard/campaigns/new">
          <Button className=" gap-2 px-6 shadow-sm active:scale-[0.98] transition-transform">
            <HugeiconsIcon icon={PlusSignIcon} className="size-4" strokeWidth={1.8} />
            Create Campaign
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="shadow-sm bg-background border-border/60">
          <CardHeader className="pb-2">
            <CardDescription className="uppercase tracking-widest text-xs font-semibold">Active Campaigns</CardDescription>
            <CardTitle className="text-4xl">0</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-10 text-sm text-muted-foreground flex items-center border-t border-border/40 mt-4 pt-4">No data available yet.</div>
          </CardContent>
        </Card>

        <Card className="shadow-sm bg-background border-border/60">
          <CardHeader className="pb-2">
            <CardDescription className="uppercase tracking-widest text-xs font-semibold">Total Videos Generated</CardDescription>
            <CardTitle className="text-4xl">0</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-10 text-sm text-muted-foreground flex items-center border-t border-border/40 mt-4 pt-4">Waiting for first render.</div>
          </CardContent>
        </Card>

        <Card className="rounded-[2rem] shadow-sm bg-background border-border/60">
          <CardHeader className="pb-2">
            <CardDescription className="uppercase tracking-widest text-xs font-semibold">Remaining Quota</CardDescription>
            <CardTitle className="text-4xl">100</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-10 text-sm text-muted-foreground flex items-center border-t border-border/40 mt-4 pt-4">Credits reset in 30 days.</div>
          </CardContent>
        </Card>
      </div>

      {/* Empty State Presentation */}
      <Card className="border-dashed border-2 bg-transparent shadow-none mt-4">
        <div className="flex flex-col items-center justify-center py-32 px-6 text-center gap-6">
          <div className="flex aspect-square size-20 items-center justify-center rounded-3xl bg-neutral-100 dark:bg-neutral-800/50 shadow-sm">
            <HugeiconsIcon icon={PlusSignIcon} className="size-8 text-neutral-400 opacity-60" strokeWidth={1.5} />
          </div>
          <div className="flex flex-col gap-2 max-w-sm">
            <h3 className="text-xl font-medium tracking-tight">No Active Campaigns</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Connect your Meta Ads account to start pushing AI-generated creative directly to your audiences.
            </p>
          </div>
          <a href={`http://localhost:3001/api/v1/workspaces/${activeWorkspaceId}/meta/connect`}>
            <Button variant="secondary" className="rounded-full shadow-sm">
              Connect Ad Account
            </Button>
          </a>
        </div>
      </Card>
    </div>
  );
}
