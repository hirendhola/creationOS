'use client'

import React, { use, useEffect, useMemo, useRef } from 'react'
import { useEditorStore } from '@/stores/editor.store'
import { useComposition, useSaveComposition } from '@/hooks/api/use-editor'
import { Player, PlayerRef } from '@remotion/player'
import { RemotionComposition } from '@/components/editor/remotion-composition'
import { RemotionTimeline } from '@/components/editor/remotion-timeline'
import { useKeyBinding } from '@/hooks/ui/use-key-binding'
import { useDebounce } from '@/hooks/ui/use-debounce'
import { Button } from '@workspace/ui/components/button'
import { Skeleton } from '@workspace/ui/components/skeleton'
import { Progress } from '@workspace/ui/components/progress'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  PlayIcon,
  PauseIcon,
  UndoIcon,
  FloppyDiskIcon,
  ArrowLeft01Icon,
} from '@hugeicons/core-free-icons'
import Link from 'next/link'
import { toast } from 'sonner'

export default function EditorPage({
  params,
}: {
  params: Promise<{ projectId: string }>
}) {
  const { projectId } = use(params)

  // Use videoId as projectId (editor is per-video composition)
  const { data: composition, isLoading } = useComposition(projectId)
  const saveComposition = useSaveComposition()

  const {
    composition: localComposition,
    playheadMs,
    isPlaying,
    isDirty,
    setComposition,
    togglePlay,
    setPlayhead,
  } = useEditorStore()

  // Ref to directly control the remotion player
  const playerRef = useRef<PlayerRef>(null)

  // Sync Remotion player events to Zustand
  useEffect(() => {
    const player = playerRef.current
    if (!player) return
    
    // Using CallbackEventCallback syntax
    const onFrameUpdate = () => {
      setPlayhead((player.getCurrentFrame() / (localComposition?.fps ?? 30)) * 1000)
    }
    
    const onPlay = () => { if (!isPlaying) togglePlay() }
    const onPause = () => { if (isPlaying) togglePlay() }
    
    player.addEventListener('frameupdate', onFrameUpdate)
    player.addEventListener('play', onPlay)
    player.addEventListener('pause', onPause)
    
    return () => {
      player.removeEventListener('frameupdate', onFrameUpdate)
      player.removeEventListener('play', onPlay)
      player.removeEventListener('pause', onPause)
    }
  }, [localComposition?.fps, isPlaying, setPlayhead, togglePlay])

  // Load composition into store on mount
  useEffect(() => {
    if (composition) setComposition(composition as Parameters<typeof setComposition>[0])
  }, [composition, setComposition])

  // Debounced autosave — 2s after last edit
  const debouncedComposition = useDebounce(localComposition, 2000)
  useEffect(() => {
    if (!isDirty || !debouncedComposition) return
    saveComposition.mutate({
      videoId: projectId,
      payload: { tracks: debouncedComposition.tracks },
    })
  }, [debouncedComposition, isDirty, projectId, saveComposition])

  // Keyboard shortcuts
  const bindings = useMemo(
    () => ({
      ' ': () => {
        if (playerRef.current) {
          if (isPlaying) playerRef.current.pause()
          else playerRef.current.play()
        }
        togglePlay()
      },
      'meta+z': () => { /* undo stub */ },
    }),
    [togglePlay, isPlaying]
  )
  useKeyBinding(bindings)

  const handleManualSave = async () => {
    if (!localComposition) return
    try {
      await saveComposition.mutateAsync({
        videoId: projectId,
        payload: { tracks: localComposition.tracks },
      })
      toast.success('Saved')
    } catch {
      toast.error('Save failed.')
    }
  }

  const totalMs = localComposition?.durationMs ?? 0
  const currentSec = Math.floor(playheadMs / 1000)
  const totalSec = Math.floor(totalMs / 1000)
  const progressPct = totalMs > 0 ? (playheadMs / totalMs) * 100 : 0

  // Flatten all clips across tracks for the sidebar
  const allClips = localComposition?.tracks.flatMap((t) => t.clips) ?? []

  return (
    <div className="flex flex-col h-screen bg-background text-foreground overflow-hidden">
      {/* Top Bar */}
      <header className="flex items-center gap-3 h-12 px-4 border-b border-border/60 bg-background/80 backdrop-blur-sm shrink-0">
        <Link
          href="/dashboard/campaigns"
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" strokeWidth={2} />
          Exit
        </Link>

        <div className="h-4 w-px bg-border/60 mx-1" />

        <span className="text-sm font-medium truncate max-w-48">
          {isLoading ? (
            <Skeleton className="h-4 w-32 rounded inline-block" />
          ) : (
            `Composition — ${projectId.slice(-8).toUpperCase()}`
          )}
        </span>

        {isDirty && (
          <span className="text-[10px] text-amber-500 font-mono uppercase tracking-wider">
            Unsaved
          </span>
        )}

        <div className="ml-auto flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            className="size-8 p-0 rounded-lg"
            onClick={() => toast.info('Undo coming soon')}
            aria-label="Undo"
          >
            <HugeiconsIcon icon={UndoIcon} className="size-4" strokeWidth={1.5} />
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="rounded-lg gap-1.5 h-8"
            onClick={handleManualSave}
            disabled={saveComposition.isPending || !isDirty}
          >
            <HugeiconsIcon icon={FloppyDiskIcon} className="size-4" strokeWidth={1.5} />
            {saveComposition.isPending ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </header>

      {/* Main Content Vertical Split */}
      <div className="flex flex-col flex-1 min-h-0">
        
        {/* Upper: Preview / Canvas Area */}
        <div className="flex-1 flex items-center justify-center bg-neutral-950 relative min-h-0">
          {isLoading ? (
            <Skeleton className="aspect-[9/16] h-full max-h-[80%] rounded-2xl" />
          ) : (
            <div className="aspect-[9/16] h-full max-h-[80%] bg-black rounded-2xl overflow-hidden border border-white/10 flex items-center justify-center relative">
              <Player
                ref={playerRef}
                component={RemotionComposition}
                inputProps={{ composition: localComposition }}
                durationInFrames={Math.max(1, Math.round((totalMs / 1000) * (localComposition?.fps ?? 30)))}
                fps={localComposition?.fps ?? 30}
                compositionWidth={1080}
                compositionHeight={1920}
                style={{ width: '100%', height: '100%' }}
                controls={false}
              />
            </div>
          )}

          {/* Playback Controls */}
          <div className="absolute bottom-6 flex items-center gap-3 bg-black/60 backdrop-blur-md rounded-2xl px-5 py-2.5 border border-white/10">
            <span className="text-white/50 text-xs font-mono w-12 text-right">
              {String(Math.floor(currentSec / 60)).padStart(2, '0')}:{String(currentSec % 60).padStart(2, '0')}
            </span>
            <button
              onClick={() => {
                if (playerRef.current) {
                  if (isPlaying) playerRef.current.pause()
                  else playerRef.current.play()
                }
              }}
              className="size-9 rounded-full bg-white flex items-center justify-center hover:bg-white/90 transition-colors"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              <HugeiconsIcon
                icon={isPlaying ? PauseIcon : PlayIcon}
                className="size-4 text-black"
                strokeWidth={2}
              />
            </button>
            <span className="text-white/30 text-xs font-mono w-12">
              {String(Math.floor(totalSec / 60)).padStart(2, '0')}:{String(totalSec % 60).padStart(2, '0')}
            </span>
          </div>

          {/* Scrub bar inside player view (optional, but our RemotionTimeline covers this now) */}
          <div className="absolute bottom-0 left-0 right-0 px-4 pb-1">
            <Progress value={progressPct} className="h-0.5 rounded-none opacity-40 bg-white/10 [&>div]:bg-red-500" />
          </div>
        </div>

        {/* Lower: Advanced Timeline Tracker */}
        <div className="h-64 sm:h-72 lg:h-80 xl:h-96 shrink-0 border-t border-border/60 bg-background/50 flex flex-col">
          <RemotionTimeline />
        </div>
      </div>
    </div>
  )
}
