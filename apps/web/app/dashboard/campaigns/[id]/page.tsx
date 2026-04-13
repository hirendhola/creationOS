'use client'

import { use } from 'react'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { useState } from 'react'
import { useCampaign } from '@/hooks/api/use-campaigns'
import { useScripts, useGenerateScript } from '@/hooks/api/use-scripts'
import { useVideos, useCreateVideo } from '@/hooks/api/use-videos'
import { useActors } from '@/hooks/api/use-actors'
import { useWorkspaceStore } from '@/stores/workspace.store'
import { PageHeader } from '@/components/shared/page-header'
import { StatusDot } from '@/components/shared/status-dot'
import { SkeletonCard } from '@/components/shared/skeleton-card'
import { EmptyState } from '@/components/shared/empty-state'
import { Button } from '@workspace/ui/components/button'
import { Card, CardContent } from '@workspace/ui/components/card'
import { Skeleton } from '@workspace/ui/components/skeleton'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@workspace/ui/components/tabs'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  NoteIcon,
  VideoReplayIcon,
  SparklesIcon,
  RocketIcon,
  ArrowLeft01Icon,
} from '@hugeicons/core-free-icons'
import { toast } from 'sonner'

export default function CampaignDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const { activeWorkspaceId } = useWorkspaceStore()
  const wsId = activeWorkspaceId ?? ''

  const { data: campaign, isLoading: loadingCampaign } = useCampaign(id)
  const { data: scripts, isLoading: loadingScripts } = useScripts(wsId)
  const { data: videos, isLoading: loadingVideos } = useVideos(wsId)
  const { data: actors } = useActors(wsId)
  const generateScript = useGenerateScript()
  const createVideo = useCreateVideo()

  const campaignScripts = scripts?.filter((s) => s.campaignId === id) ?? []
  const campaignVideos = videos?.filter((v) => v.campaignId === id) ?? []

  if (!loadingCampaign && !campaign) return notFound()

  const handleRender = async (scriptId: string) => {
    const firstActorId = actors?.[0]?.id
    if (!firstActorId) {
      toast.error('No actors available. Sync from HeyGen first.')
      return
    }
    try {
      await createVideo.mutateAsync({ scriptId, actorId: firstActorId })
      toast.success('Render started!')
    } catch {
      toast.error('Render failed. Check actor and script are valid.')
    }
  }

  const handleGenerateScript = async () => {
    try {
      await generateScript.mutateAsync({ brief: campaign?.goal ?? '' })
      toast.success('Script generated!')
    } catch {
      toast.error('Failed to generate script.')
    }
  }

  return (
    <div className="max-w-5xl mx-auto pb-16">
      {/* Back */}
      <Link
        href="/dashboard/campaigns"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" strokeWidth={2} />
        All Campaigns
      </Link>

      {/* Header */}
      {loadingCampaign ? (
        <div className="flex flex-col gap-2 mb-8">
          <Skeleton className="h-8 w-64 rounded-xl" />
          <Skeleton className="h-4 w-80 rounded" />
        </div>
      ) : (
        <PageHeader
          title={campaign?.name ?? ''}
          description={campaign?.goal ?? ''}
          action={
            <div className="flex items-center gap-3">
              {campaign?.status && (
                <StatusDot status={campaign.status} showLabel />
              )}
              <Button variant="outline" size="sm" className="rounded-full gap-2">
                <HugeiconsIcon icon={RocketIcon} className="size-4" strokeWidth={1.5} />
                Launch
              </Button>
            </div>
          }
        />
      )}

      <Tabs defaultValue="scripts">
        <TabsList className="mb-6 rounded-xl">
          <TabsTrigger value="scripts" className="rounded-lg gap-2">
            <HugeiconsIcon icon={NoteIcon} className="size-4" strokeWidth={1.5} />
            Scripts ({campaignScripts.length})
          </TabsTrigger>
          <TabsTrigger value="videos" className="rounded-lg gap-2">
            <HugeiconsIcon icon={VideoReplayIcon} className="size-4" strokeWidth={1.5} />
            Videos ({campaignVideos.length})
          </TabsTrigger>
        </TabsList>

        {/* Scripts Tab */}
        <TabsContent value="scripts">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-muted-foreground">
              {campaignScripts.length} script{campaignScripts.length !== 1 ? 's' : ''} for this campaign
            </p>
            <Button
              size="sm"
              variant="outline"
              className="rounded-full gap-2"
              onClick={handleGenerateScript}
              disabled={generateScript.isPending}
            >
              <HugeiconsIcon icon={SparklesIcon} className="size-3.5" strokeWidth={2} />
              {generateScript.isPending ? 'Generating…' : 'Generate Script'}
            </Button>
          </div>

          {loadingScripts ? (
            <SkeletonCard count={3} />
          ) : campaignScripts.length === 0 ? (
            <EmptyState
              icon={<HugeiconsIcon icon={NoteIcon} className="size-6" strokeWidth={1.5} />}
              title="No scripts yet"
              description="Generate a script from this campaign's goal."
              action={{ label: 'Generate Script', onClick: handleGenerateScript }}
            />
          ) : (
            <div className="flex flex-col gap-3">
              {campaignScripts.map((s) => (
                <Card key={s.id} className="rounded-2xl border-border/60">
                  <CardContent className="px-5 py-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <StatusDot status={s.status} showLabel />
                          {s.hookScore !== null && (
                            <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full">
                              Hook {s.hookScore}/10
                            </span>
                          )}
                        </div>
                        <p className="text-sm leading-relaxed line-clamp-4 whitespace-pre-line text-muted-foreground">
                          {s.content}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-lg gap-1.5 shrink-0"
                        onClick={() => handleRender(s.id)}
                        disabled={createVideo.isPending}
                      >
                        <HugeiconsIcon icon={VideoReplayIcon} className="size-3.5" strokeWidth={2} />
                        Render
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Videos Tab */}
        <TabsContent value="videos">
          {loadingVideos ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="aspect-[9/16] rounded-2xl" />
              ))}
            </div>
          ) : campaignVideos.length === 0 ? (
            <EmptyState
              icon={<HugeiconsIcon icon={VideoReplayIcon} className="size-6" strokeWidth={1.5} />}
              title="No videos yet"
              description="Render a video from one of the scripts above."
            />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {campaignVideos.map((v) => (
                <Link key={v.id} href={`/dashboard/videos/${v.id}`}>
                  <div className="aspect-[9/16] rounded-2xl bg-muted overflow-hidden relative group cursor-pointer border border-border/40 hover:border-indigo-500/50 transition-all">
                    {v.thumbnailUrl ? (
                      <img
                        src={v.thumbnailUrl}
                        alt="Video thumbnail"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <HugeiconsIcon
                          icon={VideoReplayIcon}
                          className="size-6 text-muted-foreground/40"
                          strokeWidth={1.5}
                        />
                      </div>
                    )}
                    {v.status === 'RENDERING' && v.renderProgress !== null && (
                      <div className="absolute bottom-0 left-0 right-0 h-1 bg-muted-foreground/10">
                        <div
                          className="h-full bg-indigo-500 transition-all"
                          style={{ width: `${v.renderProgress}%` }}
                        />
                      </div>
                    )}
                    <div className="absolute bottom-2 left-2">
                      <StatusDot status={v.status} showLabel />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
