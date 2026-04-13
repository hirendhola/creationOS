'use client'

import { use } from 'react'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { useState, useEffect } from 'react'
import { useScript, useUpdateScript, useLockScript, useArchiveScript, useScoreHooks } from '@/hooks/api/use-scripts'
import { useDebounce } from '@/hooks/ui/use-debounce'
import { PageHeader } from '@/components/shared/page-header'
import { StatusDot } from '@/components/shared/status-dot'
import { Button } from '@workspace/ui/components/button'
import { Textarea } from '@workspace/ui/components/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { Skeleton } from '@workspace/ui/components/skeleton'
import { Progress } from '@workspace/ui/components/progress'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowLeft01Icon, LockKeyIcon, Archive02Icon, SparklesIcon } from '@hugeicons/core-free-icons'
import { toast } from 'sonner'

export default function ScriptDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const { data: script, isLoading } = useScript(id)
  const updateScript = useUpdateScript()
  const lockScript = useLockScript()
  const archiveScript = useArchiveScript()
  const scoreHooks = useScoreHooks()

  const [content, setContent] = useState('')
  const [scores, setScores] = useState<any[] | null>(null)

  useEffect(() => {
    if (script?.content && !content) {
      setContent(script.content)
    }
  }, [script, content])

  const debouncedContent = useDebounce(content, 1000)

  useEffect(() => {
    if (!debouncedContent || debouncedContent === script?.content) return
    if (script?.status === 'LOCKED') return
    
    updateScript.mutate({ id, input: { content: debouncedContent } })
  }, [debouncedContent, id, script?.content, script?.status, updateScript])

  if (!isLoading && !script) return notFound()

  const handleLock = async () => {
    try {
      await lockScript.mutateAsync(id)
      toast.success('Script locked from further edits')
    } catch {
      toast.error('Failed to lock script')
    }
  }

  const handleArchive = async () => {
    try {
      await archiveScript.mutateAsync(id)
      toast.success('Script archived')
    } catch {
      toast.error('Failed to archive script')
    }
  }
  
  const handleScoreHooks = async () => {
    try {
      const result = await scoreHooks.mutateAsync(id)
      setScores(result || [])
      toast.success('Hooks analyzed')
    } catch {
      toast.error('Failed to analyze hooks')
    }
  }

  const isLocked = script?.status === 'LOCKED' || script?.status === 'ARCHIVED'

  return (
    <div className="max-w-5xl mx-auto pb-16">
      <Link
        href="/dashboard/scripts"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" strokeWidth={2} />
        All Scripts
      </Link>

      {isLoading ? (
        <div className="space-y-6">
          <Skeleton className="h-10 w-64 rounded-xl" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Skeleton className="h-96 col-span-2 rounded-2xl" />
            <Skeleton className="h-96 rounded-2xl" />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <PageHeader
            title="Script Detail"
            description={`ID: ${script?.id.slice(-8).toUpperCase()}`}
            action={
              <div className="flex items-center gap-2">
                {script?.status && <StatusDot status={script.status} showLabel />}
                {!isLocked && (
                  <Button size="sm" variant="outline" className="rounded-lg gap-2" onClick={handleLock} disabled={lockScript.isPending}>
                    <HugeiconsIcon icon={LockKeyIcon} className="size-4" strokeWidth={1.5} />
                    Lock
                  </Button>
                )}
                <Button size="sm" variant="ghost" className="rounded-lg gap-2 text-muted-foreground" onClick={handleArchive} disabled={archiveScript.isPending}>
                  <HugeiconsIcon icon={Archive02Icon} className="size-4" strokeWidth={1.5} />
                  Archive
                </Button>
              </div>
            }
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Editor Area */}
            <div className="md:col-span-2 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Content</span>
                {updateScript.isPending && (
                  <span className="text-xs text-muted-foreground animate-pulse">Saving...</span>
                )}
              </div>
              <Textarea
                className="min-h-[400px] resize-y rounded-2xl p-6 bg-muted/30 focus-visible:ring-indigo-500/30 text-base leading-relaxed"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                disabled={isLocked}
                placeholder="Write your video script here..."
              />
            </div>

            {/* Hook Scorer Area */}
            <div className="flex flex-col gap-4">
              <Card className="rounded-2xl border-border/60">
                <CardHeader className="pb-3 border-b border-border/40">
                  <CardTitle className="text-sm flex items-center justify-between">
                    Hook Analysis
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      className="h-7 px-2 text-xs gap-1.5"
                      onClick={handleScoreHooks}
                      disabled={scoreHooks.isPending || isLocked || !content.trim()}
                    >
                      <HugeiconsIcon icon={SparklesIcon} className="size-3" />
                      {scoreHooks.isPending ? 'Analyzing...' : 'Analyze'}
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  {!scores ? (
                    <div className="text-center py-6 text-sm text-muted-foreground">
                      Click analyze to score the hooks in your script content.
                    </div>
                  ) : scores.length === 0 ? (
                    <div className="text-center py-6 text-sm text-muted-foreground">
                      No distinct hooks identified. Try making the first 3 seconds more catchy.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {scores.map((score, i) => (
                        <div key={i} className="space-y-2">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-foreground truncate mr-2" title={score.hook}>
                              "{score.hook}"
                            </span>
                            <span className="font-mono font-bold text-indigo-500">{score.score}/10</span>
                          </div>
                          <Progress value={score.score * 10} className="h-1.5" />
                          <p className="text-[10px] text-muted-foreground leading-snug">
                            {score.reasoning}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
