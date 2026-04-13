'use client'

import { useState } from 'react'
import { useWorkspaceStore } from '@/stores/workspace.store'
import { useBatchJobs, useCreateBatchJob, useCancelBatchJob } from '@/hooks/api/use-batch'
import { useScripts } from '@/hooks/api/use-scripts'
import { useActors } from '@/hooks/api/use-actors'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { SkeletonTable } from '@/components/shared/skeleton-card'
import { StatusDot } from '@/components/shared/status-dot'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Button } from '@workspace/ui/components/button'
import { Card, CardContent } from '@workspace/ui/components/card'
import { Progress } from '@workspace/ui/components/progress'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@workspace/ui/components/sheet'
import { HugeiconsIcon } from '@hugeicons/react'
import { GridViewIcon, PlusSignIcon, StopIcon } from '@hugeicons/core-free-icons'
import { toast } from 'sonner'

export default function BatchPage() {
  const { activeWorkspaceId } = useWorkspaceStore()
  const { data: jobs, isLoading } = useBatchJobs(activeWorkspaceId ?? '')
  const { data: scripts } = useScripts(activeWorkspaceId ?? '')
  const { data: actors } = useActors(activeWorkspaceId ?? '')
  const createBatch = useCreateBatchJob()
  const cancelBatch = useCancelBatchJob()

  const [openCreate, setOpenCreate] = useState(false)
  const [cancelId, setCancelId] = useState<string | null>(null)
  const [selectedScripts, setSelectedScripts] = useState<string[]>([])
  const [selectedActors, setSelectedActors] = useState<string[]>([])

  const handleCreate = async () => {
    if (selectedScripts.length === 0 || selectedActors.length === 0) {
      toast.error('Select at least one script and one actor.')
      return
    }
    try {
      const job = await createBatch.mutateAsync({
        scriptIds: selectedScripts,
        actorIds: selectedActors,
      })
      toast.success(`Batch job started — ${job.totalVideos} videos queued.`)
      setOpenCreate(false)
      setSelectedScripts([])
      setSelectedActors([])
    } catch {
      toast.error('Failed to start batch job.')
    }
  }

  const toggle = (id: string, list: string[], setter: (v: string[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id])
  }

  return (
    <div className="max-w-5xl mx-auto pb-16">
      <PageHeader
        title="Batch"
        description="Generate multiple videos in parallel across scripts and actors."
        action={
          <Button className="rounded-full gap-2 px-5" onClick={() => setOpenCreate(true)}>
            <HugeiconsIcon icon={PlusSignIcon} className="size-4" strokeWidth={2} />
            New Batch Job
          </Button>
        }
      />

      {isLoading ? (
        <SkeletonTable rows={4} />
      ) : !jobs || jobs.length === 0 ? (
        <EmptyState
          icon={<HugeiconsIcon icon={GridViewIcon} className="size-6" strokeWidth={1.5} />}
          title="No batch jobs yet"
          description="Select scripts × actors to generate all combinations at once."
          action={{ label: 'Create Batch Job', onClick: () => setOpenCreate(true) }}
        />
      ) : (
        <div className="flex flex-col gap-3">
          {jobs.map((job) => {
            const pct = job.totalVideos > 0
              ? Math.round((job.completedVideos / job.totalVideos) * 100)
              : 0
            const isActive = ['QUEUED', 'RENDERING', 'UPLOADING'].includes(job.status)

            return (
              <Card key={job.id} className="rounded-2xl border-border/60">
                <CardContent className="px-5 py-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <StatusDot status={job.status} showLabel />
                      <span className="text-sm font-medium font-mono text-muted-foreground">
                        #{job.id.slice(-6).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground font-mono">
                        {job.completedVideos}/{job.totalVideos} videos
                        {job.failedVideos > 0 && (
                          <span className="text-red-500 ml-1">· {job.failedVideos} failed</span>
                        )}
                      </span>
                      {isActive && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="size-7 p-0 rounded-lg text-muted-foreground hover:text-red-500"
                          onClick={() => setCancelId(job.id)}
                          aria-label="Cancel batch job"
                        >
                          <HugeiconsIcon icon={StopIcon} className="size-3.5" strokeWidth={2} />
                        </Button>
                      )}
                    </div>
                  </div>
                  {isActive && (
                    <Progress value={pct} className="h-1.5 rounded-full" />
                  )}
                  <p className="text-[10px] text-muted-foreground font-mono">
                    {new Date(job.createdAt).toLocaleString()}
                  </p>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Create Batch Sheet */}
      <Sheet open={openCreate} onOpenChange={setOpenCreate}>
        <SheetContent className="sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>New Batch Job</SheetTitle>
            <SheetDescription>
              Select scripts and actors. Every combination will be rendered as a video.
            </SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-6 mt-6">
            {/* Scripts */}
            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-2">
                Scripts ({selectedScripts.length} selected)
              </p>
              <div className="flex flex-col gap-2 max-h-48 overflow-y-auto">
                {(scripts ?? []).filter((s) => s.status !== 'ARCHIVED').map((s) => (
                  <button
                    key={s.id}
                    onClick={() => toggle(s.id, selectedScripts, setSelectedScripts)}
                    className={`text-left px-3 py-2.5 rounded-xl border text-xs leading-relaxed transition-all line-clamp-2 ${
                      selectedScripts.includes(s.id)
                        ? 'border-indigo-500 bg-indigo-500/10 text-foreground'
                        : 'border-border/60 hover:border-border text-muted-foreground'
                    }`}
                  >
                    {s.content.slice(0, 120)}…
                  </button>
                ))}
              </div>
            </div>

            {/* Actors */}
            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-2">
                Actors ({selectedActors.length} selected)
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(actors ?? []).map((a) => (
                  <button
                    key={a.id}
                    onClick={() => toggle(a.id, selectedActors, setSelectedActors)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs transition-all ${
                      selectedActors.includes(a.id)
                        ? 'border-indigo-500 bg-indigo-500/10 text-foreground'
                        : 'border-border/60 hover:border-border text-muted-foreground'
                    }`}
                  >
                    <span className="size-6 rounded-full bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 flex items-center justify-center text-[10px] font-semibold shrink-0">
                      {a.name.charAt(0)}
                    </span>
                    <span className="truncate">{a.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {selectedScripts.length > 0 && selectedActors.length > 0 && (
              <div className="rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
                This will generate{' '}
                <strong className="text-foreground">
                  {selectedScripts.length * selectedActors.length} videos
                </strong>{' '}
                ({selectedScripts.length} scripts × {selectedActors.length} actors).
              </div>
            )}

            <Button
              onClick={handleCreate}
              disabled={createBatch.isPending || selectedScripts.length === 0 || selectedActors.length === 0}
              className="rounded-xl gap-2"
            >
              {createBatch.isPending ? 'Starting…' : 'Start Batch'}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={!!cancelId}
        onOpenChange={(open) => !open && setCancelId(null)}
        title="Cancel batch job?"
        description="Already completed videos will not be affected. In-progress renders may continue to completion."
        confirmLabel="Cancel Job"
        onConfirm={async () => {
          if (!cancelId) return
          await cancelBatch.mutateAsync(cancelId)
          toast.success('Batch job cancelled')
          setCancelId(null)
        }}
        isPending={cancelBatch.isPending}
      />
    </div>
  )
}
