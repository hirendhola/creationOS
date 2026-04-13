'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import { useEditorStore } from '@/stores/editor.store'
import {
  DndContext,
  useDraggable,
  DragEndEvent,
  Modifier,
} from '@dnd-kit/core'
import { restrictToHorizontalAxis } from '@dnd-kit/modifiers'
import { HugeiconsIcon } from '@hugeicons/react'
import { Video01Icon, Mic01Icon, TextFontIcon } from '@hugeicons/core-free-icons'

export function RemotionTimeline() {
  const { composition, playheadMs, isPlaying, setPlayhead, updateClip } = useEditorStore()
  const timelineRef = useRef<HTMLDivElement>(null)
  
  if (!composition) return null
  
  const totalMs = Math.max(composition.durationMs, 10000) // Default to at least 10s canvas
  const pixelsPerMs = timelineRef.current ? timelineRef.current.clientWidth / totalMs : 0.05

  // Drag stop handler: converts pixel delta to ms and updates clip
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, delta } = event
    if (!active.id || !delta.x) return
    
    // Find the clip
    const track = composition.tracks.find(t => t.clips.some(c => c.id === active.id))
    const clip = track?.clips.find(c => c.id === active.id)
    if (!clip || !timelineRef.current) return
    
    // Calculate new startMs
    const msDelta = (delta.x / timelineRef.current.clientWidth) * totalMs
    let newStartMs = clip.startMs + msDelta
    if (newStartMs < 0) newStartMs = 0
    
    updateClip(clip.id, { startMs: newStartMs })
  }

  // Playhead scrubber interaction
  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // If we click exactly on a clip, let the clip handle it. But if we click the ruler/background, scrub.
    if (!timelineRef.current) return
    const rect = timelineRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const newMs = (x / rect.width) * totalMs
    setPlayhead(Math.max(0, Math.min(newMs, totalMs)))
  }

  // Playhead position percentage
  const playheadPct = (playheadMs / totalMs) * 100

  return (
    <div className="flex flex-col h-full select-none" ref={timelineRef}>
      {/* Timeline Ruler */}
      <div 
        className="h-8 border-b border-white/10 bg-black/40 relative cursor-text group"
        onPointerDown={handleTimelineClick}
      >
        {/* Playhead marker */}
        <div 
          className="absolute top-0 bottom-0 w-px bg-red-500 z-50 pointer-events-none"
          style={{ left: `${playheadPct}%` }}
        >
          <div className="absolute top-0 -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-red-500" />
        </div>
        
        {/* Tick marks (1s intervals approx) */}
        {Array.from({ length: Math.ceil(totalMs / 1000) + 1 }).map((_, i) => (
          <div 
            key={i} 
            className="absolute top-0 bottom-0 border-l border-white/10"
            style={{ left: `${(i * 1000 / totalMs) * 100}%` }}
          >
            <span className="text-[9px] text-white/30 ml-1 mt-1 block font-mono">
              {i}s
            </span>
          </div>
        ))}
      </div>

      {/* Tracks Container */}
      <DndContext onDragEnd={handleDragEnd} modifiers={[restrictToHorizontalAxis]}>
        <div className="flex-1 overflow-y-auto overflow-x-hidden relative bg-neutral-900 pb-16">
          
          {/* Extension of playhead line through the tracks */}
          <div 
            className="absolute top-0 bottom-0 w-px bg-red-500/50 z-40 pointer-events-none"
            style={{ left: `${playheadPct}%` }}
          />

          {composition.tracks.map((track) => (
            <div key={track.id} className="flex h-20 border-b border-white/5 relative">
              {/* Track Header (Left) */}
              <div className="w-32 shrink-0 bg-neutral-950 border-r border-white/10 flex items-center px-3 z-10 sticky left-0">
                <div className="flex items-center gap-2">
                  <HugeiconsIcon 
                    icon={track.type === 'video' ? Video01Icon : track.type === 'audio' ? Mic01Icon : TextFontIcon} 
                    className="size-4 text-neutral-400" 
                  />
                  <span className="text-xs font-medium text-neutral-300 capitalize">{track.type} Track</span>
                </div>
              </div>
              
              {/* Track Content (Right) */}
              <div className="flex-1 relative" onPointerDown={handleTimelineClick}>
                {track.clips.map(clip => (
                  <TimelineClip 
                    key={clip.id} 
                    clip={clip} 
                    totalMs={totalMs} 
                    color={track.type === 'video' ? 'bg-indigo-500/20 border-indigo-500/50' : track.type === 'audio' ? 'bg-emerald-500/20 border-emerald-500/50' : 'bg-amber-500/20 border-amber-500/50'} 
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </DndContext>
    </div>
  )
}

function TimelineClip({ clip, totalMs, color }: { clip: any; totalMs: number; color: string }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: clip.id,
  })

  const leftPct = (clip.startMs / totalMs) * 100
  const widthPct = (clip.durationMs / totalMs) * 100

  // Apply visual dragging offset
  const style: React.CSSProperties = {
    left: `${leftPct}%`,
    width: `${widthPct}%`,
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    zIndex: isDragging ? 50 : 10,
    opacity: isDragging ? 0.8 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      // Stop pointer down propagating to timeline so we don't accidentally scrub when starting click-and-drag
      onPointerDown={(e) => {
        e.stopPropagation()
        listeners?.onPointerDown?.(e)
      }}
      className={`absolute top-2 bottom-2 rounded-md border ${color} flex flex-col justify-center px-3 overflow-hidden cursor-grab active:cursor-grabbing hover:brightness-125 transition-[filter]`}
    >
      <span className="text-xs font-semibold text-white truncate drop-shadow-md">{clip.label}</span>
      <span className="text-[10px] text-white/60 font-mono">
        {(clip.durationMs / 1000).toFixed(1)}s
      </span>
    </div>
  )
}
