'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useWorkspaceStore } from '@/stores/workspace.store'
import { useCampaigns, useDeleteCampaign, useArchiveCampaign } from '@/hooks/api/use-campaigns'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { SkeletonCard } from '@/components/shared/skeleton-card'
import { StatusDot } from '@/components/shared/status-dot'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Button } from '@workspace/ui/components/button'
import { Card, CardContent } from '@workspace/ui/components/card'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Megaphone01Icon,
  PlusSignIcon,
  Delete01Icon,
  Archive01Icon,
  ArrowRight01Icon,
} from '@hugeicons/core-free-icons'
import { toast } from 'sonner'

export default function CampaignsPage() {
  const { activeWorkspaceId } = useWorkspaceStore()
  const { data: campaigns, isLoading } = useCampaigns(activeWorkspaceId ?? '')
  const deleteCampaign = useDeleteCampaign()
  const archiveCampaign = useArchiveCampaign()
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const handleDelete = async () => {
    if (!deleteId) return
    await deleteCampaign.mutateAsync(deleteId)
    toast.success('Campaign deleted')
    setDeleteId(null)
  }

  return (
    <div className="max-w-5xl mx-auto pb-16">
      <PageHeader
        title="Campaigns"
        description="Manage your AI video ad campaigns."
        action={
          <Link href="/dashboard/campaigns/new">
            <Button className="rounded-full gap-2 px-5">
              <HugeiconsIcon icon={PlusSignIcon} className="size-4" strokeWidth={2} />
              New Campaign
            </Button>
          </Link>
        }
      />

      {isLoading ? (
        <div className="flex flex-col gap-3">
          <SkeletonCard count={4} />
        </div>
      ) : !campaigns || campaigns.length === 0 ? (
        <EmptyState
          icon={<HugeiconsIcon icon={Megaphone01Icon} className="size-6" strokeWidth={1.5} />}
          title="No campaigns yet"
          description="Create your first campaign and start generating AI-powered video ads."
          action={{ label: 'Create Campaign', href: '/dashboard/campaigns/new' }}
        />
      ) : (
        <div className="flex flex-col gap-3">
          {campaigns.map((c) => (
            <Card
              key={c.id}
              className="rounded-2xl border-border/60 hover:border-border hover:shadow-sm transition-all"
            >
              <CardContent className="flex items-center justify-between gap-4 px-5 py-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="size-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
                    <HugeiconsIcon icon={Megaphone01Icon} className="size-5 text-muted-foreground" strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{c.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{c.goal}</p>
                    <div className="flex items-center gap-3 mt-1.5">
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {c.scriptCount} scripts · {c.videoCount} videos
                      </span>
                      <StatusDot status={c.status} showLabel />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="size-8 p-0 rounded-lg text-muted-foreground hover:text-foreground"
                    onClick={() => {
                      archiveCampaign.mutate(c.id)
                    }}
                    aria-label="Archive campaign"
                  >
                    <HugeiconsIcon icon={Archive01Icon} className="size-4" strokeWidth={1.5} />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="size-8 p-0 rounded-lg text-muted-foreground hover:text-red-500"
                    onClick={() => setDeleteId(c.id)}
                    aria-label="Delete campaign"
                  >
                    <HugeiconsIcon icon={Delete01Icon} className="size-4" strokeWidth={1.5} />
                  </Button>
                  <Link href={`/dashboard/campaigns/${c.id}`}>
                    <Button size="sm" variant="outline" className="rounded-lg gap-1.5">
                      Open
                      <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5" strokeWidth={2} />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Delete campaign?"
        description="This will permanently delete the campaign and cannot be undone. Associated scripts and videos will not be deleted."
        confirmLabel="Delete Campaign"
        onConfirm={handleDelete}
        isPending={deleteCampaign.isPending}
      />
    </div>
  )
}
