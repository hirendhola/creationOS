import React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { FilterIcon } from "@hugeicons/core-free-icons";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-12 relative overflow-hidden">
      {/* Subtle background texture/blur for High-End aesthetic */}
      <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-neutral-100/40 via-background to-background dark:from-neutral-900/40 opacity-70 pointer-events-none" />
      
      <div className="z-10 w-full max-w-sm flex flex-col gap-8 fade-in-up">
        {/* Brand Icon Centered */}
        <div className="flex justify-center">
          <div className="flex aspect-square size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-[inset_0_1px_rgba(255,255,255,0.2),0_4px_12px_rgba(0,0,0,0.05)]">
             <HugeiconsIcon icon={FilterIcon} className="size-6" strokeWidth={1.5} />
          </div>
        </div>
        
        {children}
        
      </div>
    </div>
  );
}
