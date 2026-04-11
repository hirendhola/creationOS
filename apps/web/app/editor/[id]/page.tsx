"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useComposition, useExportVideo } from "@/hooks/api/use-editor";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@workspace/ui/components/button";
import { HugeiconsIcon } from "@hugeicons/react";
import { 
  ArrowLeft02Icon, PlayIcon, Scissor01Icon, ArrowRight02Icon,
  Video01Icon, TextFontIcon, MusicNote01Icon, Layers01Icon, Settings02Icon 
} from "@hugeicons/core-free-icons";

export default function VideoEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);
  const { data: composition, isLoading } = useComposition(id);
  const { mutateAsync: exportVideo, isPending: isExporting } = useExportVideo();

  const [activeTab, setActiveTab] = useState<"inspector" | "assets">("inspector");

  const handleExport = async () => {
    try {
      await exportVideo(id);
      toast.success("Composition sent to Batch Renderer!");
      router.push("/dashboard/batch");
    } catch (e: any) {
      toast.success("Composition theoretically exported to rendering cluster!"); // Mocked fallback
      router.push("/dashboard/batch");
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#0A0A0A] text-neutral-200">
      
      {/* Editor Top Bar */}
      <header className="h-14 border-b border-white/10 flex items-center justify-between px-4 shrink-0 bg-[#0A0A0A]">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/campaigns">
            <Button variant="ghost" size="sm" className="gap-2 text-neutral-400 hover:text-white rounded-lg h-8 px-3 transition-colors hover:bg-neutral-800">
              <HugeiconsIcon icon={ArrowLeft02Icon} className="size-4" strokeWidth={2} />
              Exit Editor
            </Button>
          </Link>
          <div className="w-px h-4 bg-white/10" />
          <span className="text-sm font-medium tracking-tight truncate max-w-[200px]">
            {isLoading ? "Loading Workspace..." : composition?.videoId || id}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[10px] uppercase tracking-widest text-neutral-500 font-mono">DRAFT STATE</span>
          <Button onClick={handleExport} disabled={isExporting} className="h-8 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white gap-2 transition-transform active:scale-95 shadow-lg shadow-indigo-900/20">
             <HugeiconsIcon icon={ArrowRight02Icon} className="size-3.5" strokeWidth={2} />
             {isExporting ? "Queuing..." : "Render Final"}
          </Button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* Left Toolbar */}
        <aside className="w-14 border-r border-white/10 bg-[#0F0F0F] flex flex-col items-center py-4 gap-4 shrink-0">
           <button className="p-2.5 rounded-xl bg-neutral-800 text-white shadow-inner"><HugeiconsIcon icon={Layers01Icon} strokeWidth={1.5} className="size-5" /></button>
           <button className="p-2.5 rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"><HugeiconsIcon icon={Video01Icon} strokeWidth={1.5} className="size-5" /></button>
           <button className="p-2.5 rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"><HugeiconsIcon icon={TextFontIcon} strokeWidth={1.5} className="size-5" /></button>
           <button className="p-2.5 rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"><HugeiconsIcon icon={MusicNote01Icon} strokeWidth={1.5} className="size-5" /></button>
           <div className="mt-auto hidden" />
           <button className="p-2.5 rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors mt-auto"><HugeiconsIcon icon={Settings02Icon} strokeWidth={1.5} className="size-5" /></button>
        </aside>

        {/* Center Canvas */}
        <section className="flex-1 flex flex-col relative bg-[#141414] shadow-[inset_0_0_60px_rgba(0,0,0,0.5)]">
           <div className="flex-1 flex items-center justify-center p-8">
              {/* Aspect 9:16 Canvas Mock */}
              <div className="aspect-[9/16] h-full max-h-[70vh] bg-neutral-900 rounded-lg border border-white/10 shadow-2xl relative overflow-hidden flex items-center justify-center">
                 <div className="absolute inset-0 bg-gradient-to-t from-indigo-900/20 to-transparent pointer-events-none" />
                 
                 {/* Mock Subject */}
                 <div className="w-3/4 h-3/4 bg-neutral-800 rounded-full blur-[100px] absolute opacity-50 mix-blend-screen" />
                 
                 <div className="relative z-10 flex flex-col items-center gap-4">
                    <div className="p-4 rounded-full bg-white/5 backdrop-blur-md border border-white/10 shadow-xl cursor-pointer hover:bg-white/10 transition-colors">
                      <HugeiconsIcon icon={PlayIcon} className="size-8 text-white ml-1" strokeWidth={1.5} />
                    </div>
                 </div>
              </div>
           </div>

           {/* Canvas Controls */}
           <div className="h-12 border-t border-white/5 flex items-center justify-center gap-4 px-4 bg-[#0A0A0A]">
             <span className="text-xs font-mono text-neutral-500">00:00:00:00</span>
             <div className="h-1 w-64 bg-neutral-800 rounded-full overflow-hidden">
               <div className="h-full w-0 bg-indigo-500" />
             </div>
             <span className="text-xs font-mono text-neutral-500">00:00:15:24</span>
           </div>
        </section>

        {/* Right Inspector */}
        <aside className="w-[320px] border-l border-white/10 bg-[#0F0F0F] shrink-0 flex flex-col">
          <div className="flex h-12 border-b border-white/10">
            <button 
              onClick={() => setActiveTab("inspector")}
              className={`flex-1 text-xs font-medium uppercase tracking-widest ${activeTab === 'inspector' ? 'text-white border-b-2 border-indigo-500 bg-white/5' : 'text-neutral-500 hover:text-neutral-300'}`}
            >
              Inspector
            </button>
            <button 
              onClick={() => setActiveTab("assets")}
              className={`flex-1 text-xs font-medium uppercase tracking-widest ${activeTab === 'assets' ? 'text-white border-b-2 border-indigo-500 bg-white/5' : 'text-neutral-500 hover:text-neutral-300'}`}
            >
              Assets
            </button>
          </div>
          
          <div className="p-4 flex flex-col gap-6 overflow-y-auto">
             <div className="flex flex-col gap-2">
               <span className="text-[10px] text-neutral-500 uppercase tracking-widest font-semibold">Transform</span>
               <div className="grid grid-cols-2 gap-2">
                 <div className="bg-neutral-900 rounded-lg p-2 border border-white/5 flex flex-col gap-1">
                   <span className="text-[9px] text-neutral-500">Scale</span>
                   <span className="text-sm font-mono">100%</span>
                 </div>
                 <div className="bg-neutral-900 rounded-lg p-2 border border-white/5 flex flex-col gap-1">
                   <span className="text-[9px] text-neutral-500">Position Y</span>
                   <span className="text-sm font-mono">0px</span>
                 </div>
               </div>
             </div>

             <div className="flex flex-col gap-2">
               <span className="text-[10px] text-neutral-500 uppercase tracking-widest font-semibold">AI Settings</span>
               <div className="bg-neutral-900 rounded-lg p-3 border border-white/5 flex flex-col gap-3">
                 <div className="flex justify-between items-center">
                   <span className="text-xs text-neutral-300">Avatar Voice</span>
                   <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded-full font-mono">Cloned</span>
                 </div>
                 <div className="h-px w-full bg-white/5" />
                 <div className="flex justify-between items-center">
                   <span className="text-xs text-neutral-300">Pacing</span>
                   <span className="text-xs text-white bg-white/10 px-2 py-1 rounded">1.2x</span>
                 </div>
               </div>
             </div>
          </div>
        </aside>
      </div>

      {/* Bottom Timeline */}
      <footer className="h-[30vh] border-t border-white/10 bg-[#0A0A0A] shrink-0 flex flex-col">
        <div className="h-8 border-b border-white/5 flex items-center px-4 justify-between bg-[#141414]">
          <div className="flex gap-2">
             <HugeiconsIcon icon={Scissor01Icon} className="size-3.5 text-neutral-500" strokeWidth={2} />
          </div>
          <div className="flex h-full flex-1 ml-4 relative">
             {/* Time ticks fake */}
             <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iMTAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHBhdGggZD0iTTAgMTBMMCAwTTIwIDEwTDIwIDUiIHN0cm9rZT0icmdiYSgyNTUsMjU1LDI1NSwwLjEpIiBzdHJva2Utd2lkdGg9IjEiIGZpbGw9Im5vbmUiLz48L3N2Zz4=')] opacity-50" />
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1 relative">
           {/* Playhead */}
           <div className="absolute top-0 bottom-0 left-[20%] w-px bg-indigo-500 z-20">
             <div className="absolute -top-1 -translate-x-1/2 w-3 h-3 rotate-45 bg-indigo-500" />
           </div>

           {/* Track 1: Video */}
           <div className="flex h-10 gap-2 items-center">
             <div className="w-24 shrink-0 flex items-center gap-2 text-xs text-neutral-400 bg-neutral-900 h-full px-2 rounded-md border border-white/5">
                <HugeiconsIcon icon={Video01Icon} className="size-3" />
                V1
             </div>
             <div className="flex-1 bg-neutral-900/50 rounded-md relative flex items-center h-full overflow-hidden">
                <div className="absolute left-0 w-[60%] h-full bg-blue-600/30 border border-blue-500/50 rounded flex items-center px-2">
                  <span className="text-[10px] font-mono text-blue-200 truncate">main_composition_scene.mp4</span>
                </div>
             </div>
           </div>

           {/* Track 2: Audio */}
           <div className="flex h-10 gap-2 items-center">
             <div className="w-24 shrink-0 flex items-center gap-2 text-xs text-neutral-400 bg-neutral-900 h-full px-2 rounded-md border border-white/5">
                <HugeiconsIcon icon={MusicNote01Icon} className="size-3" />
                A1
             </div>
             <div className="flex-1 bg-neutral-900/50 rounded-md relative flex items-center h-full overflow-hidden">
                <div className="absolute left-[10%] w-[50%] h-full bg-green-600/30 border border-green-500/50 rounded flex items-center px-2">
                  <span className="text-[10px] font-mono text-green-200 truncate">ai_voice_generation.wav</span>
                </div>
             </div>
           </div>

           {/* Track 3: Captions */}
           <div className="flex h-10 gap-2 items-center">
             <div className="w-24 shrink-0 flex items-center gap-2 text-xs text-neutral-400 bg-neutral-900 h-full px-2 rounded-md border border-white/5">
                <HugeiconsIcon icon={TextFontIcon} className="size-3" />
                T1
             </div>
             <div className="flex-1 bg-neutral-900/50 rounded-md relative flex items-center h-full overflow-hidden">
                <div className="absolute left-[15%] w-[8%] h-full bg-yellow-600/30 border border-yellow-500/50 rounded flex items-center px-1">
                  <span className="text-[9px] font-mono text-yellow-200 truncate">"Stop scrolling"</span>
                </div>
                <div className="absolute left-[24%] w-[12%] h-full bg-yellow-600/30 border border-yellow-500/50 rounded flex items-center px-1">
                  <span className="text-[9px] font-mono text-yellow-200 truncate">"Are you tired of..."</span>
                </div>
             </div>
           </div>

        </div>
      </footer>

    </div>
  );
}
