"use client";

import { useWorkspaceContext } from "@/components/workspace-provider";
import { useCampaigns } from "@/hooks/use-campaigns";
import Link from "next/link";
import { Button } from "@workspace/ui/components/button";
import { Card, CardContent } from "@workspace/ui/components/card";
import { HugeiconsIcon } from "@hugeicons/react";
import { Megaphone01Icon, PlusSignIcon, Loading02Icon } from "@hugeicons/core-free-icons";

export default function CampaignsPage() {
  const { activeWorkspace } = useWorkspaceContext();
  const { data: campaigns, isLoading } = useCampaigns(activeWorkspace?.id || "");

  return (
    <div className="flex flex-col gap-8 w-full max-w-5xl mx-auto pb-20 fade-in-up">
      <div className="flex justify-between items-end">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl tracking-tight font-semibold text-foreground">Campaigns</h1>
          <p className="text-muted-foreground">{activeWorkspace?.name || "Your workspace"} marketing campaigns.</p>
        </div>
        <Link href="/dashboard/campaigns/new">
          <Button className="rounded-full gap-2 px-6 shadow-sm active:scale-[0.98] transition-transform">
            <HugeiconsIcon icon={PlusSignIcon} className="size-4" strokeWidth={1.8} />
            Launch Campaign
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <Card className="rounded-[2.5rem] border-dashed border-2 bg-transparent shadow-none mt-4">
          <div className="flex flex-col items-center justify-center py-32 px-6 text-center gap-6 text-muted-foreground">
             <HugeiconsIcon icon={Loading02Icon} className="size-8 animate-spin" strokeWidth={1.5} />
          </div>
        </Card>
      ) : campaigns && campaigns.length > 0 ? (
        <div className="grid grid-cols-1 gap-4">
          {campaigns.map(campaign => (
             <Card key={campaign.id} className="rounded-[1.5rem] shadow-sm bg-background border-border/60 hover:border-primary/20 hover:shadow-md transition-all cursor-pointer group">
               <CardContent className="p-6 flex items-center justify-between">
                 <div className="flex items-center gap-4">
                    <div className="flex aspect-square size-12 items-center justify-center rounded-2xl bg-neutral-100 dark:bg-neutral-800/50 shadow-[inset_0_1px_rgba(255,255,255,0.1)] group-hover:bg-primary/10 transition-colors">
                      <HugeiconsIcon icon={Megaphone01Icon} className="size-5 text-foreground/70 group-hover:text-primary transition-colors" strokeWidth={1.5} />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-semibold text-base">{campaign.name}</span>
                      <span className="text-xs text-muted-foreground uppercase tracking-widest font-mono">{campaign.status}</span>
                    </div>
                 </div>
               </CardContent>
             </Card>
          ))}
        </div>
      ) : (
        <Card className="rounded-[2.5rem] border-dashed border-2 bg-transparent shadow-none mt-4">
          <div className="flex flex-col items-center justify-center py-32 px-6 text-center gap-6">
            <div className="flex aspect-square size-20 items-center justify-center rounded-3xl bg-neutral-100 dark:bg-neutral-800/50 shadow-sm">
              <HugeiconsIcon icon={Megaphone01Icon} className="size-8 text-neutral-400 opacity-60" strokeWidth={1.5} />
            </div>
            <div className="flex flex-col gap-2 max-w-sm">
              <h3 className="text-xl font-medium tracking-tight">No Campaigns Yet</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Connect your Ad accounts and create a campaign to start deploying AI videos.
              </p>
            </div>
            <Link href="/dashboard/campaigns/new">
              <Button variant="secondary" className="rounded-full shadow-sm gap-2">
                <HugeiconsIcon icon={PlusSignIcon} className="size-4" strokeWidth={2} />
                New Campaign
              </Button>
            </Link>
          </div>
        </Card>
      )}
    </div>
  );
}
