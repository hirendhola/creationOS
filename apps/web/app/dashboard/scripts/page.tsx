'use client'

import { useState } from 'react'
import { useWorkspaceStore } from '@/stores/workspace.store'
import { useScripts, useGenerateScript, useArchiveScript } from '@/hooks/api/use-scripts'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { generateScriptSchema, type GenerateScriptInput } from '@/lib/validators/campaign.schema'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { SkeletonCard } from '@/components/shared/skeleton-card'
import { StatusDot } from '@/components/shared/status-dot'
import { Button } from '@workspace/ui/components/button'
import { Card, CardContent } from '@workspace/ui/components/card'
import { Textarea } from '@workspace/ui/components/textarea'
import { Label } from '@workspace/ui/components/label'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@workspace/ui/components/sheet'
import { HugeiconsIcon } from '@hugeicons/react'
import { NoteIcon, SparklesIcon, Archive01Icon } from '@hugeicons/core-free-icons'
import { toast } from 'sonner'

export default function ScriptsPage() {
  const { activeWorkspaceId } = useWorkspaceStore()
  const { data: scripts, isLoading } = useScripts(activeWorkspaceId ?? '')
  const generateScript = useGenerateScript()
  const archiveScript = useArchiveScript()
  const [openGenerate, setOpenGenerate] = useState(false)

  const form = useForm<GenerateScriptInput>({
    resolver: zodResolver(generateScriptSchema),
    defaultValues: { brief: '', angle: '' },
  })

  const onGenerate = async (data: GenerateScriptInput) => {
    try {
      await generateScript.mutateAsync(data)
      toast.success('Script generated!')
      setOpenGenerate(false)
      form.reset()
    } catch {
      toast.error('Failed to generate script. Please try again.')
    }
  }

  return (
    <div className="max-w-5xl mx-auto pb-16">
      <PageHeader
        title="Scripts"
        description="AI-generated ad scripts for your videos."
        action={
          <Button className="rounded-full gap-2 px-5" onClick={() => setOpenGenerate(true)}>
            <HugeiconsIcon icon={SparklesIcon} className="size-4" strokeWidth={2} />
            Generate Script
          </Button>
        }
      />

      {isLoading ? (
        <SkeletonCard count={4} />
      ) : !scripts || scripts.length === 0 ? (
        <EmptyState
          icon={<HugeiconsIcon icon={NoteIcon} className="size-6" strokeWidth={1.5} />}
          title="No scripts yet"
          description="Generate your first AI script from a brief. It takes about 10 seconds."
          action={{ label: 'Generate Script', onClick: () => setOpenGenerate(true) }}
        />
      ) : (
        <div className="flex flex-col gap-3">
          {scripts.map((s) => (
            <Card key={s.id} className="rounded-2xl border-border/60 hover:border-border transition-all">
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
                    <p className="text-sm text-foreground leading-relaxed line-clamp-4 whitespace-pre-line">
                      {s.content}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-2 font-mono">
                      {new Date(s.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="size-8 p-0 rounded-lg text-muted-foreground hover:text-foreground"
                      onClick={() => archiveScript.mutate(s.id)}
                      aria-label="Archive script"
                    >
                      <HugeiconsIcon icon={Archive01Icon} className="size-4" strokeWidth={1.5} />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Generate Script Sheet */}
      <Sheet open={openGenerate} onOpenChange={setOpenGenerate}>
        <SheetContent className="sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Generate Script</SheetTitle>
            <SheetDescription>
              Describe your ad goal and the AI will write a high-converting script.
            </SheetDescription>
          </SheetHeader>
          <form onSubmit={form.handleSubmit(onGenerate)} className="flex flex-col gap-4 mt-6">
            <div className="flex flex-col gap-2">
              <Label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Brief
              </Label>
              <Textarea
                placeholder="e.g. A 30-second ad for our project management tool targeting startup founders. Focus on saving time."
                rows={5}
                className="rounded-xl resize-none"
                {...form.register('brief')}
              />
              {form.formState.errors.brief && (
                <p className="text-xs text-red-500">{form.formState.errors.brief.message}</p>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <Label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Angle <span className="text-muted-foreground/50">(optional)</span>
              </Label>
              <Textarea
                placeholder="e.g. Problem-agitate-solve format"
                rows={2}
                className="rounded-xl resize-none"
                {...form.register('angle')}
              />
            </div>
            <Button
              type="submit"
              disabled={form.formState.isSubmitting}
              className="rounded-xl mt-2 gap-2"
            >
              <HugeiconsIcon icon={SparklesIcon} className="size-4" strokeWidth={2} />
              {form.formState.isSubmitting ? 'Generating…' : 'Generate'}
            </Button>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  )
}
