import type { ReactNode } from 'react'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Sign in',
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-xl bg-foreground flex items-center justify-center">
              <span className="text-background font-bold text-sm tracking-tight">C</span>
            </div>
            <span className="text-lg font-semibold tracking-tight text-foreground">
              CreationOS
            </span>
          </div>
        </div>
        {children}
      </div>
    </div>
  )
}
