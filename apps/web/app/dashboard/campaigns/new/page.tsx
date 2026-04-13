'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { createCampaignSchema, type CreateCampaignInput } from '@/lib/validators/campaign.schema'
import { useCreateCampaign } from '@/hooks/api/use-campaigns'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import { Label } from '@workspace/ui/components/label'
import { Textarea } from '@workspace/ui/components/textarea'
import { Card, CardContent } from '@workspace/ui/components/card'
import { toast } from 'sonner'

export default function NewCampaignPage() {
  const router = useRouter()
  const createCampaign = useCreateCampaign()

  const form = useForm<CreateCampaignInput>({
    resolver: zodResolver(createCampaignSchema),
    defaultValues: { name: '', goal: '', targetAudience: '' },
  })

  const onSubmit = async (data: CreateCampaignInput) => {
    try {
      const campaign = await createCampaign.mutateAsync(data)
      toast.success('Campaign created!')
      router.push(`/dashboard/campaigns/${campaign.id}`)
    } catch {
      toast.error('Failed to create campaign. Please try again.')
    }
  }

  return (
    <div className="max-w-2xl mx-auto pb-16">
      <PageHeader
        title="New Campaign"
        description="Define your campaign goal and we'll generate scripts and videos for it."
      />

      <Card className="rounded-2xl border-border/60">
        <CardContent className="p-6">
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5">
            {/* Name */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="campaign-name" className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Campaign Name
              </Label>
              <Input
                id="campaign-name"
                placeholder="e.g. Q3 Product Launch"
                className="h-11 rounded-xl"
                {...form.register('name')}
              />
              {form.formState.errors.name && (
                <p className="text-xs text-red-500">{form.formState.errors.name.message}</p>
              )}
            </div>

            {/* Goal */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="campaign-goal" className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Marketing Goal
              </Label>
              <Textarea
                id="campaign-goal"
                placeholder="Describe what this campaign should achieve. The AI will use this to write scripts tailored to your goal."
                rows={4}
                className="rounded-xl resize-none"
                {...form.register('goal')}
              />
              {form.formState.errors.goal && (
                <p className="text-xs text-red-500">{form.formState.errors.goal.message}</p>
              )}
            </div>

            {/* Target Audience */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="campaign-audience" className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Target Audience <span className="text-muted-foreground/50">(optional)</span>
              </Label>
              <Textarea
                id="campaign-audience"
                placeholder="e.g. Small business owners aged 25–45 interested in productivity software."
                rows={3}
                className="rounded-xl resize-none"
                {...form.register('targetAudience')}
              />
              {form.formState.errors.targetAudience && (
                <p className="text-xs text-red-500">{form.formState.errors.targetAudience.message}</p>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl"
                onClick={() => router.back()}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={form.formState.isSubmitting}
                className="rounded-xl flex-1"
              >
                {form.formState.isSubmitting ? 'Creating…' : 'Create Campaign'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
