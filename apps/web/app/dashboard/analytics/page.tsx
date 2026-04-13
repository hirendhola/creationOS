'use client'

import { useWorkspaceStore } from '@/stores/workspace.store'
import { useAnalyticsPerformance, useInsights, useGenerateInsights } from '@/hooks/api/use-analytics'
import { PageHeader } from '@/components/shared/page-header'
import { SkeletonCard } from '@/components/shared/skeleton-card'
import { Button } from '@workspace/ui/components/button'
import { Card, CardContent, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { HugeiconsIcon } from '@hugeicons/react'
import { BarChartIcon, SparklesIcon } from '@hugeicons/core-free-icons'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import { toast } from 'sonner'

export default function AnalyticsPage() {
  const { activeWorkspaceId } = useWorkspaceStore()
  const { data: performance, isLoading: loadingPerf } = useAnalyticsPerformance(activeWorkspaceId ?? '')
  const { data: insights, isLoading: loadingInsights } = useInsights(activeWorkspaceId ?? '')
  const generateInsights = useGenerateInsights()

  const handleGenerateInsights = async () => {
    try {
      await generateInsights.mutateAsync()
      toast.success('AI insights generated!')
    } catch {
      toast.error('Failed to generate insights. Ensure Meta Ads is connected.')
    }
  }

  return (
    <div className="max-w-5xl mx-auto pb-16">
      <PageHeader
        title="Analytics"
        description="Performance data from your Meta Ads campaigns."
        action={
          <Button
            variant="outline"
            className="rounded-full gap-2 px-5"
            onClick={handleGenerateInsights}
            disabled={generateInsights.isPending}
          >
            <HugeiconsIcon icon={SparklesIcon} className="size-4" strokeWidth={2} />
            {generateInsights.isPending ? 'Generating…' : 'Generate Insights'}
          </Button>
        }
      />

      {/* Performance Chart */}
      <Card className="rounded-2xl border-border/60 mb-6">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Performance (Last 30 Days)</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingPerf ? (
            <div className="h-64 flex items-center justify-center">
              <div className="size-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : !performance || performance.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center gap-3 text-center">
              <HugeiconsIcon icon={BarChartIcon} className="size-8 text-muted-foreground/30" strokeWidth={1.5} />
              <p className="text-sm text-muted-foreground">No performance data yet.</p>
              <p className="text-xs text-muted-foreground/60">Connect Meta Ads in Settings to see data here.</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={performance} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{
                    background: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line type="monotone" dataKey="roas" stroke="#6366f1" strokeWidth={2} dot={false} name="ROAS" />
                <Line type="monotone" dataKey="ctr" stroke="#10b981" strokeWidth={2} dot={false} name="CTR %" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* AI Insights */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold tracking-tight">AI Insights</h2>
        {loadingInsights ? (
          <SkeletonCard count={3} />
        ) : !insights || insights.length === 0 ? (
          <Card className="rounded-2xl border-dashed bg-transparent shadow-none">
            <CardContent className="flex flex-col items-center justify-center py-12 gap-3 text-center">
              <HugeiconsIcon icon={SparklesIcon} className="size-8 text-muted-foreground/30" strokeWidth={1.5} />
              <p className="text-sm text-muted-foreground">No insights yet.</p>
              <Button
                size="sm"
                variant="outline"
                className="rounded-full gap-2"
                onClick={handleGenerateInsights}
                disabled={generateInsights.isPending}
              >
                <HugeiconsIcon icon={SparklesIcon} className="size-3.5" strokeWidth={2} />
                Generate Insights
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col gap-3">
            {insights.map((insight) => (
              <Card
                key={insight.id}
                className={`rounded-2xl border ${
                  insight.type === 'WINNER'
                    ? 'border-emerald-500/30 bg-emerald-500/5'
                    : insight.type === 'LOSER'
                    ? 'border-red-500/30 bg-red-500/5'
                    : 'border-indigo-500/30 bg-indigo-500/5'
                }`}
              >
                <CardContent className="px-5 py-4">
                  <div className="flex items-start gap-3">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full shrink-0 mt-0.5 ${
                        insight.type === 'WINNER'
                          ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                          : insight.type === 'LOSER'
                          ? 'bg-red-500/20 text-red-600 dark:text-red-400'
                          : 'bg-indigo-500/20 text-indigo-600 dark:text-indigo-400'
                      }`}
                    >
                      {insight.type}
                    </span>
                    <div>
                      <p className="text-sm font-semibold leading-snug">{insight.title}</p>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{insight.body}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
