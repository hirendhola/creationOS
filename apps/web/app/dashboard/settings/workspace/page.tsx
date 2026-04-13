'use client'

import { useWorkspaceStore } from '@/stores/workspace.store'
import { useWorkspace, useUpdateWorkspace } from '@/hooks/api/use-workspaces'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { updateWorkspaceSchema, type UpdateWorkspaceInput } from '@/lib/validators/workspace.schema'
import { useEffect } from 'react'
import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import { Label } from '@workspace/ui/components/label'
import { Card, CardContent } from '@workspace/ui/components/card'
import { Skeleton } from '@workspace/ui/components/skeleton'
import { toast } from 'sonner'

export default function WorkspaceSettingsPage() {
  const { activeWorkspaceId } = useWorkspaceStore()
  const { data: workspace, isLoading } = useWorkspace(activeWorkspaceId ?? '')
  const updateWorkspace = useUpdateWorkspace()

  const form = useForm<UpdateWorkspaceInput>({
    resolver: zodResolver(updateWorkspaceSchema),
    defaultValues: { name: '', slug: '' },
  })

  useEffect(() => {
    if (workspace) form.reset({ name: workspace.name, slug: workspace.slug })
  }, [workspace, form])

  const onSubmit = async (data: UpdateWorkspaceInput) => {
    if (!activeWorkspaceId) return
    try {
      await updateWorkspace.mutateAsync({ id: activeWorkspaceId, input: data })
      toast.success('Workspace updated')
    } catch {
      toast.error('Failed to update workspace.')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="rounded-2xl border-border/60">
        <CardContent className="p-6">
          <h2 className="text-sm font-semibold mb-5 uppercase tracking-widest text-muted-foreground">
            Workspace Details
          </h2>
          {isLoading ? (
            <div className="flex flex-col gap-4">
              <Skeleton className="h-11 w-full rounded-xl" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
          ) : (
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="ws-name" className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                  Name
                </Label>
                <Input id="ws-name" className="h-11 rounded-xl" {...form.register('name')} />
                {form.formState.errors.name && (
                  <p className="text-xs text-red-500">{form.formState.errors.name.message}</p>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="ws-slug" className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                  Slug
                </Label>
                <div className="flex items-center h-11 rounded-xl border border-border bg-muted overflow-hidden">
                  <span className="px-3 text-muted-foreground text-sm shrink-0">app/</span>
                  <input
                    id="ws-slug"
                    className="flex-1 bg-transparent outline-none text-sm font-mono pr-3"
                    {...form.register('slug')}
                  />
                </div>
                {form.formState.errors.slug && (
                  <p className="text-xs text-red-500">{form.formState.errors.slug.message}</p>
                )}
              </div>
              <Button type="submit" disabled={form.formState.isSubmitting} className="rounded-xl mt-2 w-fit">
                {form.formState.isSubmitting ? 'Saving…' : 'Save Changes'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
