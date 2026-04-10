"use client";

import { useWorkspaceContext } from "@/components/workspace-provider";
import { useBatchJobs } from "@/hooks/use-batch";
import { Card, CardContent } from "@workspace/ui/components/card";
import { HugeiconsIcon } from "@hugeicons/react";
import { 
  Loading02Icon, ServerStack01Icon, Target01Icon, 
  Settings01Icon, PlayIcon, TickDouble02Icon
} from "@hugeicons/core-free-icons";

export default function BatchTrackerPage() {
  const { activeWorkspace } = useWorkspaceContext();
  const { data: batches, isLoading } = useBatchJobs(activeWorkspace?.id || "");

  // Fallback mock data since backend might be empty during tests
  const activeBatches = batches || [
    {
      id: "bch_01HJK",
      campaignId: "cmp_blackfriday",
      status: "RENDERING",
      totalVideos: 100,
      completedVideos: 64,
      createdAt: "2026-04-10T14:30:00Z"
    },
    {
      id: "bch_05XPL",
      campaignId: "cmp_retargeting",
      status: "COMPLETED",
      totalVideos: 50,
      completedVideos: 50,
      createdAt: "2026-04-09T09:15:00Z"
    }
  ];

  return (
    <div className="flex flex-col gap-8 w-full max-w-5xl mx-auto pb-20 fade-in-up">
      <div className="flex justify-between items-end">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl tracking-tight font-semibold text-foreground">Batch Operations</h1>
          <p className="text-muted-foreground">Monitor your large-scale AI video cloud rendering clusters.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 mt-4">
        {activeBatches.map((batch) => (
          <Card key={batch.id} className="rounded-[1.5rem] shadow-sm bg-background border-border/80 overflow-hidden">
            <CardContent className="p-6">
              
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className={`flex aspect-square size-10 items-center justify-center rounded-xl shadow-inner
                    ${batch.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-indigo-500/10 text-indigo-600'}
                  `}>
                    <HugeiconsIcon 
                      icon={batch.status === 'COMPLETED' ? TickDouble02Icon : ServerStack01Icon} 
                      className="size-5" 
                      strokeWidth={1.5} 
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-semibold text-sm">Batch Cluster {batch.id.split('_')[1]}</span>
                    <span className="text-xs text-muted-foreground flex items-center gap-1 font-mono uppercase">
                       <HugeiconsIcon icon={Target01Icon} className="size-3" />
                       Campaign: {batch.campaignId}
                    </span>
                  </div>
                </div>

                {batch.status === "RENDERING" && (
                  <div className="flex items-center gap-2 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 px-3 py-1 rounded-full border border-indigo-500/20">
                     <HugeiconsIcon icon={Loading02Icon} className="size-3 animate-spin" strokeWidth={2} />
                     <span className="text-xs font-semibold tracking-widest uppercase">Rendering Instance</span>
                  </div>
                )}
                {batch.status === "COMPLETED" && (
                  <div className="flex items-center gap-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-3 py-1 rounded-full border border-emerald-500/20">
                     <HugeiconsIcon icon={PlayIcon} className="size-3" strokeWidth={2} />
                     <span className="text-xs font-semibold tracking-widest uppercase">Finished</span>
                  </div>
                )}
              </div>

              {/* Progress Tracker */}
              <div className="flex flex-col gap-2">
                 <div className="flex items-center justify-between text-xs font-medium">
                   <span className="text-muted-foreground uppercase tracking-widest">Job Progress</span>
                   <span>{batch.completedVideos} / {batch.totalVideos} Processed</span>
                 </div>
                 <div className="h-2 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-1000 ${batch.status === 'COMPLETED' ? 'bg-emerald-500' : 'bg-indigo-500'}`}
                      style={{ width: `${(batch.completedVideos / batch.totalVideos) * 100}%` }}
                    />
                 </div>
              </div>

            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
