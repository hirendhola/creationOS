import React from "react";

export default function EditorLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen w-full bg-neutral-950 text-neutral-50 overflow-hidden relative font-sans selection:bg-indigo-500/30">
      <main className="flex-1 flex flex-col overflow-hidden">
        {children}
      </main>
    </div>
  );
}
