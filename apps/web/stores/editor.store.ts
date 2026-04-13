import { create } from 'zustand'

// ─── Types ───────────────────────────────────────────────────────────────────

export interface Clip {
  id: string
  trackId: string
  startMs: number
  durationMs: number
  type: 'video' | 'audio' | 'text'
  label: string
  assetUrl?: string
  content?: string
  style?: Record<string, string | number>
}

export interface Track {
  id: string
  type: 'video' | 'audio' | 'text'
  clips: Clip[]
}

export interface CompositionState {
  id: string
  videoId: string
  durationMs: number
  fps: number
  tracks: Track[]
}

interface EditorState {
  composition: CompositionState | null
  playheadMs: number
  selectedClipId: string | null
  isPlaying: boolean
  isDirty: boolean
  setComposition: (c: CompositionState) => void
  setPlayhead: (ms: number) => void
  selectClip: (id: string | null) => void
  togglePlay: () => void
  updateClip: (id: string, updates: Partial<Clip>) => void
  markDirty: () => void
  markClean: () => void
}

export const useEditorStore = create<EditorState>((set, get) => ({
  composition: null,
  playheadMs: 0,
  selectedClipId: null,
  isPlaying: false,
  isDirty: false,
  setComposition: (c) => set({ composition: c, isDirty: false }),
  setPlayhead: (ms) => set({ playheadMs: ms }),
  selectClip: (id) => set({ selectedClipId: id }),
  togglePlay: () => set({ isPlaying: !get().isPlaying }),
  updateClip: (id, updates) => {
    set((state) => {
      if (!state.composition) return state
      const tracks = state.composition.tracks.map(t => ({
        ...t,
        clips: t.clips.map(c => c.id === id ? { ...c, ...updates } : c)
      }))
      return { composition: { ...state.composition, tracks }, isDirty: true }
    })
  },
  markDirty: () => set({ isDirty: true }),
  markClean: () => set({ isDirty: false }),
}))
