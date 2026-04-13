'use client'

import React, { Suspense } from 'react'
import { Skeleton } from '@workspace/ui/components/skeleton'

// ─── Error Boundary ────────────────────────────────────────────────────────────

interface ErrorBoundaryProps {
  children: React.ReactNode
  fallback: React.ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ErrorBoundary]', error, info)
  }

  render() {
    if (this.state.hasError) return this.props.fallback
    return this.props.children
  }
}

// ─── DefaultError ──────────────────────────────────────────────────────────────

function DefaultError() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20 px-6 text-center">
      <p className="text-sm text-muted-foreground">Something went wrong loading this section.</p>
      <button
        onClick={() => window.location.reload()}
        className="text-xs font-medium text-indigo-500 hover:underline"
      >
        Retry
      </button>
    </div>
  )
}

// ─── DefaultSkeleton ───────────────────────────────────────────────────────────

function DefaultSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-4">
      <Skeleton className="h-10 w-48 rounded-xl" />
      <Skeleton className="h-32 w-full rounded-2xl" />
      <Skeleton className="h-32 w-full rounded-2xl" />
    </div>
  )
}

// ─── AsyncBoundary ─────────────────────────────────────────────────────────────

interface AsyncBoundaryProps {
  children: React.ReactNode
  fallback?: React.ReactNode
  errorFallback?: React.ReactNode
}

export function AsyncBoundary({
  children,
  fallback,
  errorFallback,
}: AsyncBoundaryProps) {
  return (
    <ErrorBoundary fallback={errorFallback ?? <DefaultError />}>
      <Suspense fallback={fallback ?? <DefaultSkeleton />}>
        {children}
      </Suspense>
    </ErrorBoundary>
  )
}
