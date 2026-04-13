'use client'

import { use } from 'react'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { useBatchJob, useCancelBatchJob } from '@/hooks/api/use-batch'
import { PageHeader } from '@/components/shared/page-header'
import { StatusDot } from '@/components/shared/status-dot'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Button } from '@workspace/ui/components/button'
import { Card, CardContent, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { Skeleton } from '@workspace/ui/components/skeleton'
import { Progress } from '@workspace/ui/components/progress'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowLeft01Icon, Cancel01Icon } from '@hugeicons/core-free-icons'
import { toast } from 'sonner'
import { useState } from 'react'

export default function BatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const { data: job, isLoading } = useBatchJob(id)
  const cancelJob = useCancelBatchJob()
  const [confirmCancel, setConfirmCancel] = useState(false)

  if (!isLoading && !job) return notFound()

  const handleCancel = async () => {
    try {
      await cancelJob.mutateAsync(id)
      toast.success('Batch job cancelled')
      setConfirmCancel(false)
    } catch {
      toast.error('Failed to cancel job')
    }
  }

  const isTerminal = job?.status === 'COMPLETED' || job?.status === 'FAILED'
  const isCancellable = job?.status === 'QUEUED' || job?.status === 'RENDERING' || job?.status === 'UPLOADING'
  
  const total = job?.totalVideos || 0
  const completed = job?.completedVideos || 0
  const failed = job?.failedVideos || 0
  const progressPct = total > 0 ? ((completed + failed) / total) * 100 : 0

  return (
    <div className="max-w-4xl mx-auto pb-16">
      <Link
        href="/dashboard/batch"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" strokeWidth={2} />
        All Batch Jobs
      </Link>

      {isLoading ? (
        <div className="space-y-6">
          <Skeleton className="h-10 w-64 rounded-xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      ) : (
        <div className="space-y-6">
          <PageHeader
            title="Batch Job Overview"
            description={`ID: ${job?.id.slice(-8).toUpperCase()} • Created ${new Date(job?.createdAt || '').toLocaleString()}`}
            action={
              <div className="flex items-center gap-3">
                {job?.status && <StatusDot status={job.status} showLabel />}
                {isCancellable && (
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    className="text-destructive hover:text-destructive hover:bg-destructive/10 rounded-lg gap-2"
                    onClick={() => setConfirmCancel(true)}
                  >
                    <HugeiconsIcon icon={Cancel01Icon} className="size-4" strokeWidth={1.5} />
                    Cancel
                  </Button>
                )}
              </div>
            }
          />

          <Card className="rounded-2xl border-border/60">
            <CardHeader className="pb-4 border-b border-border/40">
              <CardTitle className="text-base font-medium flex justify-between items-center">
                <span>Progress Overview</span>
                <span className="text-sm text-muted-foreground font-mono">
                  {completed + failed} / {total} videos processed
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-8">
              
              <div className="space-y-2">
                <div className="flex justify-between text-sm font-medium">
                  <span className={isTerminal ? 'text-foreground' : 'text-indigo-500 animate-pulse'}>
                    {isTerminal ? 'Finished' : 'Processing...'}
                  </span>
                  <span>{Math.round(progressPct)}%</span>
                </div>
                <Progress value={progressPct} className="h-3" />
              </div>

              <div className="grid grid-cols-3 divide-x divide-border/60 border border-border/60 rounded-xl overflow-hidden text-center">
                <div className="bg-muted/20 p-4">
                  <p className="text-xs text-muted-foreground uppercase tracking-widest font-mono mb-1">Total</p>
                  <p className="text-2xl font-semibold">{total}</p>
                </div>
                <div className="bg-emerald-500/5 p-4">
                  <p className="text-xs text-emerald-600/70 uppercase tracking-widest font-mono mb-1">Completed</p>
                  <p className="text-2xl font-semibold text-emerald-600">{completed}</p>
                </div>
                <div className="bg-destructive/5 p-4">
                  <p className="text-xs text-destructive/70 uppercase tracking-widest font-mono mb-1">Failed</p>
                  <p className="text-2xl font-semibold text-destructive">{failed}</p>
                </div>
              </div>
              
              {job?.campaignId && (
                 <div className="flex justify-between items-center py-2 px-4 bg-muted/30 rounded-xl">
                   <span className="text-sm text-muted-foreground">Linked Campaign</span>
                   <Link href={`/dashboard/campaigns/${job.campaignId}`} className="text-sm font-medium text-indigo-500 hover:underline inline-flex items-center gap-1">
                     View Campaign
                   </Link>
                 </div>
              )}

            </CardContent>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title="Cancel Batch Job?"
        description="Videos that are already rendering will continue, but queued items will be cancelled. This action cannot be undone."
        confirmLabel="Cancel Job"
        onConfirm={handleCancel}
        isPending={cancelJob.isPending}
      />
    </div>
  )
}
