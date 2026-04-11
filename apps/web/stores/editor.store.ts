import { create } from "zustand";

interface EditorState {
  composition: any | null; // Will map to strict Timeline definitions later
  playheadMs: number;
  selectedClipId: string | null;
  isPlaying: boolean;
  setComposition: (c: any) => void;
  setPlayhead: (ms: number) => void;
  selectClip: (id: string | null) => void;
  togglePlay: () => void;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  composition: null,
  playheadMs: 0,
  selectedClipId: null,
  isPlaying: false,
  setComposition: (c) => set({ composition: c }),
  setPlayhead: (ms) => set({ playheadMs: ms }),
  selectClip: (id) => set({ selectedClipId: id }),
  togglePlay: () => set({ isPlaying: !get().isPlaying }),
}));
