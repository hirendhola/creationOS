'use client'

import { use } from 'react'
import { notFound, useRouter } from 'next/navigation'
import Link from 'next/link'
import { useState } from 'react'
import { useCampaign, useLaunchCampaign } from '@/hooks/api/use-campaigns'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { Skeleton } from '@workspace/ui/components/skeleton'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowLeft01Icon, RocketIcon } from '@hugeicons/core-free-icons'
import { toast } from 'sonner'

export default function CampaignLaunchPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()
  const { data: campaign, isLoading } = useCampaign(id)
  const launchCampaign = useLaunchCampaign()
  
  const [budget, setBudget] = useState('50')
  const [isConnected] = useState(true) // Stub for Meta Ads connected state

  if (!isLoading && !campaign) return notFound()

  const handleLaunch = async () => {
    try {
      await launchCampaign.mutateAsync(id)
      toast.success('Campaign launched on Meta Ads!')
      router.push(`/dashboard/campaigns/${id}`)
    } catch {
      toast.error('Failed to launch campaign.')
    }
  }

  return (
    <div className="max-w-3xl mx-auto pb-16">
      <Link
        href={`/dashboard/campaigns/${id}`}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" strokeWidth={2} />
        Back to Campaign
      </Link>

      {isLoading ? (
        <div className="space-y-6">
          <Skeleton className="h-10 w-64 rounded-xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      ) : (
        <div className="space-y-6">
          <PageHeader
            title="Launch Campaign"
            description={`Configure your ad delivery for "${campaign?.name}"`}
          />

          {!isConnected ? (
            <Card className="border-amber-500/50 bg-amber-500/5">
              <CardHeader>
                <CardTitle className="text-amber-500 text-lg">Meta Ads Not Connected</CardTitle>
                <CardDescription className="text-amber-500/80">
                  You must connect your Meta Ads account in Workspace Settings before launching.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" className="border-amber-500/20 text-amber-600 hover:bg-amber-500/10">
                  <Link href="/dashboard/settings/workspace">Connect Meta Ads</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card className="rounded-xl border-border/60">
              <CardHeader>
                <CardTitle>Ad Set Configuration</CardTitle>
                <CardDescription>
                  These settings will be applied to the ad set created in Meta Ads Manager.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-3">
                  <label className="text-sm font-medium">Daily Budget (USD)</label>
                  <div className="relative max-w-xs">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                    <Input
                      type="number"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      className="pl-7"
                      min="5"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">Minimum budget is $5/day.</p>
                </div>
                
                <div className="space-y-3 pt-2">
                  <Button 
                    className="w-full gap-2 py-6 rounded-xl text-md" 
                    onClick={handleLaunch}
                    disabled={launchCampaign.isPending || Number(budget) < 5}
                  >
                    <HugeiconsIcon icon={RocketIcon} className="size-5" />
                    {launchCampaign.isPending ? 'Publishing to Meta...' : 'Publish to Meta Ads Manager'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
