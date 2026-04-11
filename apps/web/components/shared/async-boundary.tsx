import React, { Suspense } from "react";

class ErrorBoundary extends React.Component<{ children: React.ReactNode, fallback: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { children: React.ReactNode, fallback: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface AsyncBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  errorFallback?: React.ReactNode;
}

export function AsyncBoundary({ children, fallback, errorFallback }: AsyncBoundaryProps) {
  return (
    <ErrorBoundary fallback={errorFallback ?? <div className="text-red-500 p-4 border border-red-500/20 rounded-lg bg-red-500/5 text-sm font-mono">Error loading view component bounds. Please refresh.</div>}>
      <Suspense fallback={fallback ?? <div className="p-4 flex justify-center animate-pulse text-indigo-500 text-sm font-semibold tracking-widest uppercase">Loading System Bounds...</div>}>
        {children}
      </Suspense>
    </ErrorBoundary>
  );
}
