type Status =
  | 'DRAFT'
  | 'READY'
  | 'QUEUED'
  | 'RENDERING'
  | 'UPLOADING'
  | 'COMPLETED'
  | 'LAUNCHED'
  | 'PAUSED'
  | 'ARCHIVED'
  | 'FAILED'
  | 'LOCKED'

const colorMap: Record<Status, string> = {
  DRAFT: 'bg-neutral-400',
  READY: 'bg-blue-500',
  QUEUED: 'bg-amber-400',
  RENDERING: 'bg-indigo-500 animate-pulse',
  UPLOADING: 'bg-purple-500 animate-pulse',
  COMPLETED: 'bg-emerald-500',
  LAUNCHED: 'bg-emerald-500',
  PAUSED: 'bg-orange-400',
  ARCHIVED: 'bg-neutral-300',
  FAILED: 'bg-red-500',
  LOCKED: 'bg-blue-600',
}

const labelMap: Record<Status, string> = {
  DRAFT: 'Draft',
  READY: 'Ready',
  QUEUED: 'Queued',
  RENDERING: 'Rendering',
  UPLOADING: 'Uploading',
  COMPLETED: 'Completed',
  LAUNCHED: 'Live',
  PAUSED: 'Paused',
  ARCHIVED: 'Archived',
  FAILED: 'Failed',
  LOCKED: 'Locked',
}

interface StatusDotProps {
  status: Status
  showLabel?: boolean
  size?: 'sm' | 'md'
}

export function StatusDot({ status, showLabel = false, size = 'sm' }: StatusDotProps) {
  const dotSize = size === 'sm' ? 'size-2' : 'size-2.5'
  return (
    <span className="flex items-center gap-1.5">
      <span className={`${dotSize} rounded-full shrink-0 ${colorMap[status] ?? 'bg-neutral-400'}`} />
      {showLabel && (
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-widest font-mono">
          {labelMap[status] ?? status}
        </span>
      )}
    </span>
  )
}
