'use client'

import { useState, useRef } from 'react'
import { useWorkspaceStore } from '@/stores/workspace.store'
import { useActors, useSyncActors, useDeleteActor, useCreateActor } from '@/hooks/api/use-actors'
import { useS3Upload } from '@/hooks/api/use-s3-upload'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { SkeletonCard } from '@/components/shared/skeleton-card'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import { Card, CardContent } from '@workspace/ui/components/card'
import { Badge } from '@workspace/ui/components/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@workspace/ui/components/avatar'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@workspace/ui/components/dialog'
import { Label } from '@workspace/ui/components/label'
import { HugeiconsIcon } from '@hugeicons/react'
import { UserIcon, RefreshIcon, Delete01Icon, Upload04Icon, Add01Icon } from '@hugeicons/core-free-icons'
import { toast } from 'sonner'

export default function ActorsPage() {
  const { activeWorkspaceId } = useWorkspaceStore()
  const { data: actors, isLoading } = useActors(activeWorkspaceId ?? '')
  const syncActors = useSyncActors()
  const deleteActor = useDeleteActor()
  const createActor = useCreateActor()
  const { uploadFile, isUploading, progress } = useS3Upload()
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [cloneOpen, setCloneOpen] = useState(false)
  const [cloneName, setCloneName] = useState('')
  const [cloneFile, setCloneFile] = useState<File | null>(null)
  const cloneFileRef = useRef<HTMLInputElement>(null)

  const handleSync = async () => {
    try {
      await syncActors.mutateAsync()
      toast.success('Actors synced from HeyGen')
    } catch {
      toast.error('Sync failed. Check your HeyGen API key in Settings.')
    }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    await deleteActor.mutateAsync(deleteId)
    toast.success('Actor removed')
    setDeleteId(null)
  }

  const handleCreateClone = async () => {
    if (!cloneName.trim()) { toast.error('Enter a name for the actor.'); return }
    try {
      let voiceFileUrl: string | undefined
      if (cloneFile) {
        voiceFileUrl = await uploadFile(cloneFile, 'voices')
      }
      await createActor.mutateAsync({
        name: cloneName.trim(),
        ...(voiceFileUrl ? { voiceFileUrl } : {}),
      })
      toast.success('Custom actor created!')
      setCloneOpen(false)
      setCloneName('')
      setCloneFile(null)
    } catch {
      toast.error('Failed to create actor.')
    }
  }

  return (
    <div className="max-w-5xl mx-auto pb-16">
      <PageHeader
        title="Actors"
        description="AI avatars available for video generation."
        action={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="rounded-full gap-2 px-5"
              onClick={() => setCloneOpen(true)}
            >
              <HugeiconsIcon icon={Add01Icon} className="size-4" strokeWidth={2} />
              Add Voice Clone
            </Button>
            <Button
              variant="outline"
              className="rounded-full gap-2 px-5"
              onClick={handleSync}
              disabled={syncActors.isPending}
            >
              <HugeiconsIcon
                icon={RefreshIcon}
                className={`size-4 ${syncActors.isPending ? 'animate-spin' : ''}`}
                strokeWidth={2}
              />
              {syncActors.isPending ? 'Syncing…' : 'Sync from HeyGen'}
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <SkeletonCard count={6} />
      ) : !actors || actors.length === 0 ? (
        <EmptyState
          icon={<HugeiconsIcon icon={UserIcon} className="size-6" strokeWidth={1.5} />}
          title="No actors yet"
          description="Sync your HeyGen avatar library or create a custom actor with a voice clone."
          action={{ label: 'Sync from HeyGen', onClick: handleSync }}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {actors.map((actor) => (
            <Card key={actor.id} className="rounded-2xl border-border/60 hover:border-border transition-all">
              <CardContent className="p-5">
                <div className="flex items-center gap-4">
                  <Avatar className="size-14 rounded-2xl">
                    <AvatarImage src={actor.thumbnailUrl ?? ''} alt={actor.name} className="object-cover" />
                    <AvatarFallback className="rounded-2xl bg-indigo-100 text-indigo-700 text-lg font-semibold dark:bg-indigo-900 dark:text-indigo-300">
                      {actor.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">{actor.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-[10px] rounded-full font-mono px-2">
                        {actor.provider}
                      </Badge>
                      {actor.isCustom && (
                        <Badge className="text-[10px] rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-0 px-2">
                          Custom
                        </Badge>
                      )}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="size-8 p-0 rounded-lg text-muted-foreground hover:text-red-500 shrink-0"
                    onClick={() => setDeleteId(actor.id)}
                    aria-label="Remove actor"
                  >
                    <HugeiconsIcon icon={Delete01Icon} className="size-4" strokeWidth={1.5} />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Remove actor?"
        description="This removes the actor from your workspace. You can re-sync from HeyGen to restore it."
        confirmLabel="Remove"
        onConfirm={handleDelete}
        isPending={deleteActor.isPending}
      />

      {/* Voice Clone Dialog */}
      <Dialog open={cloneOpen} onOpenChange={setCloneOpen}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Voice Clone</DialogTitle>
            <DialogDescription>Upload a WAV or MP3 voice sample to create a custom actor.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="clone-name" className="text-xs font-medium uppercase tracking-widest text-muted-foreground">Actor Name</Label>
              <Input
                id="clone-name"
                placeholder="e.g. John Narrator"
                value={cloneName}
                onChange={(e) => setCloneName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">Voice Sample (optional)</Label>
              <div
                className="h-24 rounded-2xl border-2 border-dashed border-border/60 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-indigo-500/50 hover:bg-indigo-500/5 transition-colors"
                onClick={() => cloneFileRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) setCloneFile(f) }}
              >
                {cloneFile ? (
                  <span className="text-sm font-medium text-indigo-500 truncate max-w-[200px]">{cloneFile.name}</span>
                ) : isUploading ? (
                  <div className="text-xs text-muted-foreground text-center">
                    Uploading… {progress}%
                  </div>
                ) : (
                  <>
                    <HugeiconsIcon icon={Upload04Icon} className="size-5 text-muted-foreground/50" strokeWidth={1.5} />
                    <span className="text-xs text-muted-foreground">Drop an audio file or click to browse</span>
                  </>
                )}
                <input ref={cloneFileRef} type="file" accept="audio/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setCloneFile(f) }} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCloneOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateClone} disabled={createActor.isPending || isUploading}>
              {createActor.isPending || isUploading ? 'Creating…' : 'Create Actor'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
