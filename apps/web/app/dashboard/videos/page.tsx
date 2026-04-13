'use client'

import { useWorkspaceStore } from '@/stores/workspace.store'
import { useVideos } from '@/hooks/api/use-videos'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { StatusDot } from '@/components/shared/status-dot'
import { SkeletonGrid } from '@/components/shared/skeleton-card'
import Link from 'next/link'
import { HugeiconsIcon } from '@hugeicons/react'
import { VideoReplayIcon } from '@hugeicons/core-free-icons'

export default function VideosPage() {
  const { activeWorkspaceId } = useWorkspaceStore()
  const { data: videos, isLoading } = useVideos(activeWorkspaceId ?? '')

  return (
    <div className="max-w-5xl mx-auto pb-16">
      <PageHeader
        title="Videos"
        description="All generated video ads across your workspace."
      />

      {isLoading ? (
        <SkeletonGrid count={9} />
      ) : !videos || videos.length === 0 ? (
        <EmptyState
          icon={<HugeiconsIcon icon={VideoReplayIcon} className="size-6" strokeWidth={1.5} />}
          title="No videos yet"
          description="Videos are generated after you assign a script and actor to a campaign."
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {videos.map((v) => (
            <Link key={v.id} href={`/dashboard/videos/${v.id}`}>
              <div className="aspect-[9/16] rounded-2xl bg-muted overflow-hidden relative group cursor-pointer border border-border/40 hover:border-indigo-500/50 transition-all">
                {v.thumbnailUrl ? (
                  <img
                    src={v.thumbnailUrl}
                    alt="Video thumbnail"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2">
                    <HugeiconsIcon icon={VideoReplayIcon} className="size-6 text-muted-foreground/40" strokeWidth={1.5} />
                    <span className="text-[10px] text-muted-foreground font-mono uppercase tracking-wider">
                      {v.status}
                    </span>
                    {v.status === 'RENDERING' && v.renderProgress !== null && (
                      <div className="absolute bottom-0 left-0 right-0 h-1 bg-muted-foreground/10">
                        <div
                          className="h-full bg-indigo-500 transition-all"
                          style={{ width: `${v.renderProgress}%` }}
                        />
                      </div>
                    )}
                  </div>
                )}
                <div className="absolute bottom-2 left-2">
                  <StatusDot status={v.status} showLabel />
                </div>
                {v.durationSeconds && (
                  <div className="absolute top-2 right-2 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded font-mono">
                    {Math.floor(v.durationSeconds / 60)}:{String(v.durationSeconds % 60).padStart(2, '0')}
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
