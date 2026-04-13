'use client'

import { use, useState } from 'react'
import { notFound, useRouter } from 'next/navigation'
import Link from 'next/link'
import { useVideo, useDeleteVideo } from '@/hooks/api/use-videos'
import { PageHeader } from '@/components/shared/page-header'
import { StatusDot } from '@/components/shared/status-dot'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { CopyButton } from '@/components/shared/copy-button'
import { Button } from '@workspace/ui/components/button'
import { Card, CardContent } from '@workspace/ui/components/card'
import { Skeleton } from '@workspace/ui/components/skeleton'
import { Progress } from '@workspace/ui/components/progress'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  ArrowLeft01Icon,
  Download01Icon,
  Delete01Icon,
  VideoReplayIcon,
} from '@hugeicons/core-free-icons'
import { toast } from 'sonner'

export default function VideoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()
  const { data: video, isLoading } = useVideo(id)
  const deleteVideo = useDeleteVideo()
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (!isLoading && !video) return notFound()

  const handleDelete = async () => {
    await deleteVideo.mutateAsync(id)
    toast.success('Video deleted')
    router.push('/dashboard/videos')
  }

  const pct = video?.renderProgress ?? 0
  // Video uses outputUrl (not videoUrl) per the Video type
  const outputUrl = video?.outputUrl

  return (
    <div className="max-w-4xl mx-auto pb-16">
      <Link
        href="/dashboard/videos"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" strokeWidth={2} />
        All Videos
      </Link>

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Skeleton className="aspect-[9/16] rounded-3xl w-full max-w-xs mx-auto" />
          <div className="flex flex-col gap-4 pt-2">
            <Skeleton className="h-7 w-48 rounded-xl" />
            <Skeleton className="h-4 w-32 rounded" />
            <Skeleton className="h-20 w-full rounded-xl" />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* Video Preview */}
          <div className="w-full max-w-xs mx-auto lg:mx-0">
            <div className="aspect-[9/16] rounded-3xl bg-muted overflow-hidden border border-border/60 shadow-sm relative">
              {outputUrl && video?.status === 'COMPLETED' ? (
                <video
                  src={outputUrl}
                  controls
                  playsInline
                  className="w-full h-full object-contain"
                  poster={video.thumbnailUrl ?? undefined}
                />
              ) : video?.thumbnailUrl ? (
                <img
                  src={video.thumbnailUrl}
                  alt="Video thumbnail"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-3">
                  <HugeiconsIcon
                    icon={VideoReplayIcon}
                    className="size-10 text-muted-foreground/30"
                    strokeWidth={1.5}
                  />
                  <span className="text-xs text-muted-foreground uppercase tracking-widest font-mono">
                    {video?.status ?? 'Unknown'}
                  </span>
                </div>
              )}

              {/* Render progress overlay */}
              {video?.status === 'RENDERING' && (
                <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center gap-3 p-6">
                  <div className="size-10 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <p className="text-white text-sm font-medium">Rendering…</p>
                  <Progress value={pct} className="w-full h-1.5 rounded-full" />
                  <p className="text-white/70 text-xs">{pct}%</p>
                </div>
              )}
            </div>
          </div>

          {/* Meta */}
          <div className="flex flex-col gap-5">
            <PageHeader
              title="Video"
              description={`ID: ${video?.id.slice(-8).toUpperCase()}`}
              action={
                <div className="flex items-center gap-2">
                  {outputUrl && (
                    <a href={outputUrl} download target="_blank" rel="noreferrer">
                      <Button size="sm" variant="outline" className="rounded-lg gap-1.5">
                        <HugeiconsIcon icon={Download01Icon} className="size-4" strokeWidth={1.5} />
                        Download
                      </Button>
                    </a>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="rounded-lg size-8 p-0 text-muted-foreground hover:text-red-500"
                    onClick={() => setConfirmDelete(true)}
                    aria-label="Delete video"
                  >
                    <HugeiconsIcon icon={Delete01Icon} className="size-4" strokeWidth={1.5} />
                  </Button>
                </div>
              }
            />

            {video?.status && <StatusDot status={video.status} showLabel />}

            {/* Details */}
            <Card className="rounded-2xl border-border/60">
              <CardContent className="p-5 flex flex-col gap-3">
                {[
                  { label: 'Status', value: video?.status ?? '—' },
                  {
                    label: 'Duration',
                    value: video?.durationSeconds
                      ? `${Math.floor(video.durationSeconds / 60)}:${String(video.durationSeconds % 60).padStart(2, '0')}`
                      : '—',
                  },
                  {
                    label: 'Created',
                    value: video?.createdAt
                      ? new Date(video.createdAt).toLocaleString()
                      : '—',
                  },
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-center justify-between gap-4">
                    <span className="text-xs text-muted-foreground uppercase tracking-widest font-mono">
                      {label}
                    </span>
                    <span className="text-sm font-mono">{value}</span>
                  </div>
                ))}

                {outputUrl && (
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs text-muted-foreground uppercase tracking-widest font-mono">
                      URL
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-muted-foreground truncate max-w-36">
                        {outputUrl}
                      </span>
                      <CopyButton text={outputUrl} />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete video?"
        description="The video file will be permanently deleted and cannot be recovered."
        confirmLabel="Delete Video"
        onConfirm={handleDelete}
        isPending={deleteVideo.isPending}
      />
    </div>
  )
}
