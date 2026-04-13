'use client'

import Link from 'next/link'
import { useWorkspaceStore } from '@/stores/workspace.store'
import { useCampaigns } from '@/hooks/api/use-campaigns'
import { useVideos } from '@/hooks/api/use-videos'
import { useBillingCredits } from '@/hooks/api/use-billing'
import { useSession } from '@/hooks/api/use-auth'
import { PageHeader } from '@/components/shared/page-header'
import { QuotaAlert } from '@/components/shared/quota-alert'
import { StatusDot } from '@/components/shared/status-dot'
import { SkeletonCard } from '@/components/shared/skeleton-card'
import { Button } from '@workspace/ui/components/button'
import { Card, CardContent } from '@workspace/ui/components/card'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Megaphone01Icon,
  VideoReplayIcon,
  PlusSignIcon,
  CoinsIcon,
  RightToLeftListDashIcon,
} from '@hugeicons/core-free-icons'

export default function DashboardHomePage() {
  const { activeWorkspaceId } = useWorkspaceStore()
  const { data: user } = useSession()
  const workspaceId = activeWorkspaceId ?? ''

  const { data: campaigns, isLoading: loadingCampaigns } = useCampaigns(workspaceId)
  const { data: videos, isLoading: loadingVideos } = useVideos(workspaceId)
  const { data: credits, isLoading: loadingCredits } = useBillingCredits()

  const recentCampaigns = campaigns?.slice(0, 5) ?? []
  const recentVideos = videos?.slice(0, 6) ?? []
  const activeCampaigns = campaigns?.filter((c) => c.status === 'LAUNCHED').length ?? 0

  const greeting = (() => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
  })()

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16">
      <PageHeader
        title={`${greeting}${user?.name ? `, ${user.name.split(' ')[0]}` : ''} 👋`}
        description="Here's what's happening across your workspace."
        action={
          <Link href="/dashboard/campaigns/new">
            <Button className="rounded-full gap-2 px-5">
              <HugeiconsIcon icon={PlusSignIcon} className="size-4" strokeWidth={2} />
              New Campaign
            </Button>
          </Link>
        }
      />

      <QuotaAlert />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          label="Active Campaigns"
          value={loadingCampaigns ? '—' : String(activeCampaigns)}
          icon={<HugeiconsIcon icon={Megaphone01Icon} className="size-5 text-indigo-500" strokeWidth={1.5} />}
          href="/dashboard/campaigns"
        />
        <KpiCard
          label="Videos Generated"
          value={loadingVideos ? '—' : String(videos?.length ?? 0)}
          icon={<HugeiconsIcon icon={VideoReplayIcon} className="size-5 text-emerald-500" strokeWidth={1.5} />}
          href="/dashboard/videos"
        />
        <KpiCard
          label="Credits Remaining"
          value={loadingCredits ? '—' : String(credits?.balance ?? 0)}
          icon={<HugeiconsIcon icon={CoinsIcon} className="size-5 text-amber-500" strokeWidth={1.5} />}
          href="/dashboard/settings/billing"
        />
      </div>

      {/* Recent Campaigns */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold tracking-tight">Recent Campaigns</h2>
          <Link href="/dashboard/campaigns" className="text-xs text-indigo-500 hover:underline font-medium">
            View all
          </Link>
        </div>
        {loadingCampaigns ? (
          <SkeletonCard count={3} />
        ) : recentCampaigns.length === 0 ? (
          <Card className="rounded-2xl border-dashed bg-transparent shadow-none">
            <CardContent className="flex flex-col items-center justify-center py-12 gap-3 text-center">
              <HugeiconsIcon icon={RightToLeftListDashIcon} className="size-8 text-muted-foreground/40" strokeWidth={1.5} />
              <p className="text-sm text-muted-foreground">No campaigns yet.</p>
              <Link href="/dashboard/campaigns/new">
                <Button size="sm" variant="outline" className="rounded-full gap-2">
                  <HugeiconsIcon icon={PlusSignIcon} className="size-3.5" strokeWidth={2} />
                  Create your first campaign
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col gap-2">
            {recentCampaigns.map((c) => (
              <Link key={c.id} href={`/dashboard/campaigns/${c.id}`}>
                <Card className="rounded-xl border-border/60 hover:border-border hover:shadow-sm transition-all cursor-pointer">
                  <CardContent className="flex items-center justify-between py-4 px-5">
                    <div className="flex items-center gap-3">
                      <div className="size-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                        <HugeiconsIcon icon={Megaphone01Icon} className="size-4 text-muted-foreground" strokeWidth={1.5} />
                      </div>
                      <div>
                        <p className="text-sm font-medium leading-none">{c.name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {c.scriptCount} scripts · {c.videoCount} videos
                        </p>
                      </div>
                    </div>
                    <StatusDot status={c.status} showLabel />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Recent Videos */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold tracking-tight">Recent Videos</h2>
          <Link href="/dashboard/videos" className="text-xs text-indigo-500 hover:underline font-medium">
            View all
          </Link>
        </div>
        {loadingVideos ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="aspect-[9/16] rounded-2xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : recentVideos.length === 0 ? (
          <Card className="rounded-2xl border-dashed bg-transparent shadow-none">
            <CardContent className="flex flex-col items-center justify-center py-12 gap-2 text-center">
              <HugeiconsIcon icon={VideoReplayIcon} className="size-8 text-muted-foreground/40" strokeWidth={1.5} />
              <p className="text-sm text-muted-foreground">No videos generated yet.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {recentVideos.map((v) => (
              <Link key={v.id} href={`/dashboard/videos/${v.id}`}>
                <div className="aspect-9/16 rounded-2xl bg-muted overflow-hidden relative group cursor-pointer border border-border/40 hover:border-border transition-all">
                  {v.thumbnailUrl ? (
                    <img
                      src={v.thumbnailUrl}
                      alt="Video thumbnail"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <HugeiconsIcon icon={VideoReplayIcon} className="size-6 text-muted-foreground/40" strokeWidth={1.5} />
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
      </section>
    </div>
  )
}

function KpiCard({
  label,
  value,
  icon,
  href,
}: {
  label: string
  value: string
  icon: React.ReactNode
  href: string
}) {
  return (
    <Link href={href}>
      <Card className="rounded-2xl border-border/60 hover:border-border hover:shadow-sm transition-all cursor-pointer">
        <CardContent className="flex items-center gap-4 p-5">
          <div className="size-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
            {icon}
          </div>
          <div>
            <p className="text-2xl font-semibold tracking-tight">{value}</p>
            <p className="text-xs text-muted-foreground uppercase tracking-widest font-mono">{label}</p>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
