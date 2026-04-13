import type { ReactNode } from 'react'
import { Button } from '@workspace/ui/components/button'

interface EmptyStateProps {
  icon: ReactNode
  title: string
  description: string
  action?: {
    label: string
    onClick?: () => void
    href?: string
  }
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-24 px-6 text-center gap-5 border-2 border-dashed border-border/50 rounded-3xl bg-transparent">
      <div className="flex aspect-square size-16 items-center justify-center rounded-2xl bg-neutral-100 dark:bg-neutral-900 shadow-inner text-neutral-400">
        {icon}
      </div>
      <div className="flex flex-col gap-1.5 max-w-xs">
        <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
      </div>
      {action && (
        action.href ? (
          <a href={action.href}>
            <Button className="rounded-full px-6 mt-1">{action.label}</Button>
          </a>
        ) : (
          <Button onClick={action.onClick} className="rounded-full px-6 mt-1">
            {action.label}
          </Button>
        )
      )}
    </div>
  )
}
