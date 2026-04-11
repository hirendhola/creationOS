
# CreationOS — `apps/web` Engineering Plan

## 1. The Mental Model First

Before file structure, lock in the mental model. This app has **three distinct UI contexts** that must never bleed into each other:

1. **Auth shell** — unauthenticated, minimal, no sidebar
2. **Dashboard shell** — workspace-scoped, sidebar navigation, data-heavy
3. **Editor shell** — full-screen, immersive, the NLE. Zero chrome. No sidebar.

Every architectural decision flows from respecting these three contexts as hard boundaries.

---

## 2. Final `apps/web` Directory Structure

```
apps/web/
├── app/
│   ├── layout.tsx                          # Root: fonts, theme, global providers
│   ├── page.tsx                            # Redirect → /dashboard or /login
│   ├── providers.tsx                       # QueryClient, WorkspaceCtx, NotifCtx
│   ├── favicon.ico
│   │
│   ├── (auth)/                             # Auth shell — no sidebar, centered layout
│   │   ├── layout.tsx
│   │   ├── login/page.tsx
│   │   ├── register/page.tsx
│   │   ├── forgot-password/page.tsx
│   │   └── reset-password/page.tsx
│   │
│   ├── (dashboard)/                        # Dashboard shell — sidebar + header
│   │   ├── layout.tsx                      # AppShell: sidebar + topbar + outlet
│   │   │
│   │   ├── page.tsx                        # Redirect → /dashboard/home
│   │   │
│   │   ├── home/
│   │   │   └── page.tsx                   # Overview: credits, recent, KPIs
│   │   │
│   │   ├── campaigns/
│   │   │   ├── page.tsx                   # Campaign list
│   │   │   ├── new/page.tsx               # Create campaign wizard
│   │   │   └── [id]/
│   │   │       ├── page.tsx               # Campaign detail: scripts, videos, status
│   │   │       ├── analytics/page.tsx     # Campaign ROAS, CTR charts
│   │   │       └── launch/page.tsx        # Meta launch flow
│   │   │
│   │   ├── scripts/
│   │   │   ├── page.tsx                   # Script library
│   │   │   └── [id]/page.tsx              # Script detail + hook scorer
│   │   │
│   │   ├── videos/
│   │   │   ├── page.tsx                   # Video library (grid)
│   │   │   └── [id]/page.tsx              # Video detail: render status, preview
│   │   │
│   │   ├── actors/
│   │   │   └── page.tsx                   # Actor catalog + custom voice clones
│   │   │
│   │   ├── batch/
│   │   │   ├── page.tsx                   # Batch job list + history
│   │   │   └── [id]/page.tsx              # Batch job detail + progress
│   │   │
│   │   ├── brand-kit/
│   │   │   └── page.tsx                   # Brand kit editor: colors, fonts, logos
│   │   │
│   │   ├── analytics/
│   │   │   └── page.tsx                   # Global analytics: ROAS, CTR, spend
│   │   │
│   │   └── settings/
│   │       ├── page.tsx                   # Redirect → /settings/workspace
│   │       ├── workspace/page.tsx         # Name, slug, Meta OAuth connect
│   │       ├── members/page.tsx           # Invite, roles, remove
│   │       ├── billing/page.tsx           # Plan, credits, invoices
│   │       ├── api-keys/page.tsx          # Generate, revoke keys
│   │       └── notifications/page.tsx     # Email + app preferences
│   │
│   └── editor/
│       └── [id]/
│           ├── layout.tsx                 # Full-screen shell — ZERO chrome
│           └── page.tsx                  # NLE: timeline, preview, panels
│
├── components/
│   ├── layout/
│   │   ├── app-shell.tsx                  # Sidebar + topbar composition
│   │   ├── app-sidebar.tsx                # Nav tree + workspace switcher
│   │   ├── top-bar.tsx                    # Breadcrumb + notif bell + user menu
│   │   ├── breadcrumb-nav.tsx
│   │   ├── nav-main.tsx
│   │   ├── nav-user.tsx
│   │   └── workspace-switcher.tsx
│   │
│   ├── auth/
│   │   ├── login-form.tsx
│   │   ├── register-form.tsx
│   │   └── reset-password-form.tsx
│   │
│   ├── campaigns/
│   │   ├── campaign-card.tsx
│   │   ├── campaign-list.tsx
│   │   ├── campaign-status-badge.tsx
│   │   ├── create-campaign-wizard.tsx
│   │   └── launch-campaign-dialog.tsx
│   │
│   ├── scripts/
│   │   ├── script-card.tsx
│   │   ├── script-editor.tsx              # Textarea + hook list + AI generate button
│   │   ├── hook-scorer.tsx                # Renders hook score results
│   │   └── script-generate-dialog.tsx
│   │
│   ├── videos/
│   │   ├── video-grid.tsx
│   │   ├── video-card.tsx
│   │   ├── video-status-poller.tsx        # Encapsulates polling logic
│   │   ├── video-preview-modal.tsx
│   │   └── render-progress-bar.tsx
│   │
│   ├── actors/
│   │   ├── actor-grid.tsx
│   │   ├── actor-card.tsx
│   │   └── clone-actor-dialog.tsx
│   │
│   ├── batch/
│   │   ├── batch-job-list.tsx
│   │   ├── batch-job-row.tsx
│   │   └── batch-progress-card.tsx
│   │
│   ├── brand-kit/
│   │   ├── brand-kit-form.tsx
│   │   ├── color-palette-picker.tsx
│   │   ├── font-uploader.tsx
│   │   └── logo-uploader.tsx
│   │
│   ├── analytics/
│   │   ├── kpi-card.tsx
│   │   ├── roas-chart.tsx
│   │   ├── ctr-chart.tsx
│   │   ├── spend-chart.tsx
│   │   └── insights-panel.tsx
│   │
│   ├── billing/
│   │   ├── plan-card.tsx
│   │   ├── credit-ledger.tsx
│   │   └── invoice-table.tsx
│   │
│   ├── editor/
│   │   ├── nle-canvas.tsx                 # Remotion Player wrapper
│   │   ├── timeline-ruler.tsx
│   │   ├── timeline-track.tsx
│   │   ├── timeline-clip.tsx
│   │   ├── inspector-panel.tsx
│   │   ├── asset-panel.tsx
│   │   ├── actor-selector.tsx
│   │   └── export-dialog.tsx
│   │
│   ├── notifications/
│   │   ├── notif-bell.tsx
│   │   ├── notif-dropdown.tsx
│   │   └── notif-item.tsx
│   │
│   └── shared/
│       ├── async-boundary.tsx             # Suspense + ErrorBoundary composition
│       ├── confirm-dialog.tsx
│       ├── copy-button.tsx
│       ├── credit-badge.tsx
│       ├── empty-state.tsx
│       ├── file-drop-zone.tsx
│       ├── full-page-loader.tsx
│       ├── page-header.tsx
│       ├── plan-gate.tsx                  # Render children only if plan allows
│       ├── quota-alert.tsx
│       ├── status-dot.tsx
│       └── workspace-guard.tsx            # Redirect if no active workspace
│
├── hooks/
│   ├── api/                               # One file per domain
│   │   ├── use-auth.ts
│   │   ├── use-workspaces.ts
│   │   ├── use-campaigns.ts
│   │   ├── use-scripts.ts
│   │   ├── use-videos.ts
│   │   ├── use-actors.ts
│   │   ├── use-batch.ts
│   │   ├── use-brand-kit.ts
│   │   ├── use-analytics.ts
│   │   ├── use-billing.ts
│   │   ├── use-notifications.ts
│   │   └── use-editor.ts
│   │
│   └── ui/                                # Pure UI/interaction hooks
│       ├── use-async-action.ts            # Wraps mutations with toast feedback
│       ├── use-clipboard.ts
│       ├── use-debounce.ts
│       ├── use-interval.ts                # Typed setInterval with cleanup
│       ├── use-key-binding.ts
│       ├── use-local-storage.ts
│       ├── use-media-query.ts
│       ├── use-previous.ts
│       └── use-workspace-param.ts         # Read workspaceId from URL/context
│
├── lib/
│   ├── api-client.ts                      # Typed ky/fetch wrapper
│   ├── query-client.ts                    # TanStack QueryClient singleton + defaults
│   ├── query-keys.ts                      # Centralized query key factory
│   ├── validators/                        # Zod schemas for all forms
│   │   ├── auth.schema.ts
│   │   ├── campaign.schema.ts
│   │   ├── script.schema.ts
│   │   ├── brand-kit.schema.ts
│   │   └── workspace.schema.ts
│   └── utils/
│       ├── cn.ts                          # clsx + twMerge
│       ├── format.ts                      # Date, currency, number formatters
│       └── error.ts                       # API error shape → readable message
│
├── stores/                                # Zustand — client-only ephemeral state
│   ├── editor.store.ts                    # NLE timeline state (clips, playhead)
│   ├── notification.store.ts              # Unread count, optimistic mark-read
│   └── workspace.store.ts                 # Active workspace ID
│
├── types/
│   └── api.ts                             # Response types (extend from packages/types)
│
├── public/
│   ├── icons/
│   └── og/
│
├── next.config.mjs
├── middleware.ts                          # Route protection: redirect unauthed users
├── components.json
├── postcss.config.mjs
├── eslint.config.js
└── tsconfig.json
```

---

## 3. Data Layer Architecture

### Query Key Factory — the most underrated pattern

Every team eventually has cache invalidation bugs because query keys are string literals scattered everywhere. Never do that.

```ts
// lib/query-keys.ts
export const qk = {
  auth: {
    me: () => ['auth', 'me'] as const,
    apiKeys: () => ['auth', 'api-keys'] as const,
  },
  workspaces: {
    all: () => ['workspaces'] as const,
    detail: (id: string) => ['workspaces', id] as const,
    members: (id: string) => ['workspaces', id, 'members'] as const,
  },
  campaigns: {
    all: (workspaceId: string) => ['campaigns', workspaceId] as const,
    detail: (id: string) => ['campaigns', 'detail', id] as const,
  },
  videos: {
    all: (workspaceId: string) => ['videos', workspaceId] as const,
    detail: (id: string) => ['videos', 'detail', id] as const,
    status: (id: string) => ['videos', 'detail', id, 'status'] as const,
  },
  batch: {
    all: (workspaceId: string) => ['batch', workspaceId] as const,
    detail: (id: string) => ['batch', 'detail', id] as const,
  },
  // ... rest of domains
} as const
```

When you cancel a batch job, you call `queryClient.invalidateQueries({ queryKey: qk.batch.detail(id) })`. No magic strings. TypeScript catches a renamed key instantly.

### Hook anatomy — every domain hook follows this contract

```ts
// hooks/api/use-videos.ts
export function useVideos(workspaceId: string) {
  return useQuery({
    queryKey: qk.videos.all(workspaceId),
    queryFn: () => api.get(`/videos`).json<Video[]>(),
    staleTime: 30_000,
  })
}

export function useVideo(id: string) {
  return useQuery({
    queryKey: qk.videos.detail(id),
    queryFn: () => api.get(`/videos/${id}`).json<VideoDetail>(),
  })
}

export function useGenerateVideo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.post(`/videos/${id}/generate`).json<void>(),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: qk.videos.detail(id) })
    },
  })
}
```

One file per domain. Queries and mutations together. No god-file hooks.

### Polling — for async job status

`videos/:id/status` and `batch/:id` need polling, but only while the job is in-flight. The pattern:

```ts
export function useVideoStatus(id: string) {
  return useQuery({
    queryKey: qk.videos.status(id),
    queryFn: () => api.get(`/videos/${id}`).json<VideoDetail>(),
    refetchInterval: (query) => {
      const status = query.state.data?.status
      if (status === 'RENDERING' || status === 'QUEUED') return 3_000
      return false  // Stop polling when terminal state reached
    },
  })
}
```

This is self-terminating polling. You don't need a useEffect or a manual interval anywhere.

---

## 4. State Management Boundaries

This is the discipline that separates senior engineers from everyone else. Three layers, strict rules on what lives where:

| Layer                      | Tool                  | What lives here                                                                             |
| -------------------------- | --------------------- | ------------------------------------------------------------------------------------------- |
| **Server state**     | TanStack Query        | Everything from the API. Campaigns, scripts, videos, billing. Never copy this into Zustand. |
| **Client ephemeral** | Zustand               | NLE timeline clips, playhead position, unread notification count, active workspace ID       |
| **Form state**       | React Hook Form + Zod | Every form. Never useState for form fields.                                                 |

The failure mode to avoid: people put API response data into Zustand because "it's easier". Then you have two sources of truth and cache invalidation bugs you can never find. If it came from the server, TanStack Query owns it. Period.

### Zustand stores — keep them small

```ts
// stores/editor.store.ts
interface EditorState {
  composition: CompositionState | null
  playheadMs: number
  selectedClipId: string | null
  isPlaying: boolean
  setComposition: (c: CompositionState) => void
  setPlayhead: (ms: number) => void
  selectClip: (id: string | null) => void
  togglePlay: () => void
}
```

```ts
// stores/workspace.store.ts
interface WorkspaceState {
  activeWorkspaceId: string | null
  setActiveWorkspace: (id: string) => void
}
```

The editor store only holds what can't live in the server — the live timeline scrubbing state. The actual composition data that gets saved comes from the API hook.

---

## 5. Component Design Philosophy

### The three-file rule

Every feature-level component lives in its own folder if it has more than one concern:

```
components/scripts/script-editor/
├── index.tsx            # Public surface — what pages import
├── script-editor.tsx    # The actual component
└── use-script-editor.ts # Local state logic extracted to a hook
```

This isn't mandatory for leaf components like `StatusDot` — only for anything complex enough to have its own state.

### The `AsyncBoundary` wrapper — use it everywhere

```tsx
// components/shared/async-boundary.tsx
export function AsyncBoundary({ 
  children, 
  fallback,
  errorFallback 
}: AsyncBoundaryProps) {
  return (
    <ErrorBoundary fallback={errorFallback ?? <ErrorState />}>
      <Suspense fallback={fallback ?? <SkeletonLoader />}>
        {children}
      </Suspense>
    </ErrorBoundary>
  )
}
```

Usage in pages:

```tsx
// app/(dashboard)/campaigns/page.tsx
export default function CampaignsPage() {
  return (
    <PageHeader title="Campaigns" />
    <AsyncBoundary>
      <CampaignList />
    </AsyncBoundary>
  )
}
```

`CampaignList` calls `useSuspenseQuery` internally — it throws a Promise when loading, throws an Error when failed. The boundary catches both. No `isLoading` checks scattered in components. No `if (error) return <ErrorUI>` everywhere.

### The `PlanGate` component — the most skipped thing in SaaS

Every feature gated by plan needs a single point of enforcement in the UI, not scattered `if (plan === 'PRO')` checks:

```tsx
// components/shared/plan-gate.tsx
export function PlanGate({ 
  requires, 
  children, 
  fallback 
}: PlanGateProps) {
  const { data: subscription } = useBillingSubscription()
  
  if (!meetsRequirement(subscription?.plan, requires)) {
    return fallback ?? <UpgradePrompt requiredPlan={requires} />
  }
  
  return <>{children}</>
}
```

```tsx
// Usage
<PlanGate requires="AGENCY">
  <BatchProcessingPanel />
</PlanGate>
```

---

## 6. Routing & Middleware

### `middleware.ts` — route protection at the edge

```ts
// middleware.ts
export function middleware(request: NextRequest) {
  const token = request.cookies.get('session')?.value
  const { pathname } = request.nextUrl

  const isAuthRoute = pathname.startsWith('/(auth)') || 
                      pathname.startsWith('/login') || 
                      pathname.startsWith('/register')
  
  if (!token && !isAuthRoute) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (token && isAuthRoute) {
    return NextResponse.redirect(new URL('/home', request.url))
  }
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|public).*)'],
}
```

Never do auth redirects inside page components. It creates flash-of-wrong-content. Do it at middleware, before the render even starts.

### Workspace guard — second layer

After global auth, workspace scope is enforced by a component, not middleware, because it needs API data:

```tsx
// components/shared/workspace-guard.tsx
export function WorkspaceGuard({ children }: { children: ReactNode }) {
  const { activeWorkspaceId } = useWorkspaceStore()
  const { data: workspaces } = useWorkspaces()

  if (workspaces?.length === 0) {
    return <CreateWorkspacePrompt />
  }

  if (!activeWorkspaceId) {
    return <WorkspaceSelectorFullscreen />
  }

  return <>{children}</>
}
```

This wraps the dashboard layout. Editor layout gets its own guard that checks video existence.

---

## 7. Form Architecture

Every form follows the same pattern: React Hook Form + Zod schema + `useAsyncAction`:

```ts
// hooks/ui/use-async-action.ts
export function useAsyncAction<T>(
  action: (data: T) => Promise<unknown>,
  options?: { successMessage?: string; errorMessage?: string }
) {
  const [isPending, setIsPending] = useState(false)
  
  const execute = async (data: T) => {
    setIsPending(true)
    try {
      await action(data)
      toast.success(options?.successMessage ?? 'Done')
    } catch (err) {
      toast.error(options?.errorMessage ?? parseApiError(err))
    } finally {
      setIsPending(false)
    }
  }

  return { execute, isPending }
}
```

```tsx
// components/campaigns/create-campaign-wizard.tsx
const form = useForm<CreateCampaignInput>({
  resolver: zodResolver(createCampaignSchema),
  defaultValues: { goal: '', targetAudience: '' }
})

const createCampaign = useCreateCampaign()
const { execute, isPending } = useAsyncAction(
  (data: CreateCampaignInput) => createCampaign.mutateAsync(data),
  { successMessage: 'Campaign created' }
)

<form onSubmit={form.handleSubmit(execute)}>
```

You write zero try/catch in component files. `useAsyncAction` owns that.

---

## 8. The Editor — special rules

The NLE editor is a completely different application that happens to share auth. It deserves its own architectural rules.

**The editor layout must:**

* Set `overflow: hidden` on `<html>` and `<body>` — no page scroll
* Use `position: fixed; inset: 0` for the root panel
* Have its own keyboard shortcut system (`use-key-binding.ts`)
* Have its own Zustand store — never pollute dashboard state

**Panel system:**

```
editor/[id]/page.tsx
└── EditorShell
    ├── TopBar (export button, video title, zoom controls)
    ├── MainArea
    │   ├── AssetPanel (left — actors, scripts, media)
    │   ├── NLECanvas (center — Remotion Player)
    │   └── InspectorPanel (right — clip properties)
    └── Timeline (bottom — ruler, tracks, clips, playhead)
```

**Remotion integration contract:**

* `NLECanvas` owns the `<Player>` instance and the `playerRef`
* `Timeline` reads playhead from Zustand and writes back via `store.setPlayhead()`
* The two are never coupled directly — Zustand is the bus

**Save strategy:** Autosave on composition change with 1.5s debounce. Never a save button. Show a "Saving..." indicator in the topbar. If the PATCH fails, surface a non-dismissible banner — never silently lose work.

---

## 9. Things Most Teams Skip (but you shouldn't)

### Optimistic mutations

When a user marks a notification as read, don't wait for the server:

```ts
onMutate: async (id) => {
  await qc.cancelQueries({ queryKey: qk.notifications.all() })
  const previous = qc.getQueryData(qk.notifications.all())
  qc.setQueryData(qk.notifications.all(), (old) =>
    old?.map(n => n.id === id ? { ...n, readAt: new Date().toISOString() } : n)
  )
  return { previous }
},
onError: (_, __, ctx) => {
  qc.setQueryData(qk.notifications.all(), ctx?.previous)
}
```

This applies to: mark-read, cancel batch job, archive campaign — any mutation where the UI outcome is deterministic.

### Global error handling

```ts
// lib/query-client.ts
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status === 401) return false
        if (error instanceof ApiError && error.status === 403) return false
        return failureCount < 2
      },
    },
    mutations: {
      onError: (error) => {
        if (error instanceof ApiError && error.status === 401) {
          window.location.href = '/login'
        }
      }
    }
  }
})
```

You never write 401 handling in individual components. It's one place.

### TypeScript — no `any`, no exceptions

In your `tsconfig.json`:

```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true
  }
}
```

`noUncheckedIndexedAccess` is the one most people don't enable. It forces you to handle the `undefined` case on every array access and object property access. Catches entire classes of runtime errors at compile time.

### Absolute imports

```json
// tsconfig.json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./*"]
    }
  }
}
```

Never `../../../components/shared/plan-gate` again. Always `@/components/shared/plan-gate`.

### `loading.tsx` and `error.tsx` per route segment

Next.js App Router supports these as automatic Suspense/ErrorBoundary wrappers per segment. Use them:

```
app/(dashboard)/campaigns/
├── page.tsx
├── loading.tsx    # Skeleton that matches the campaign list shape
└── error.tsx      # "Failed to load campaigns" with a retry button
```

This gives you streaming SSR and per-route error isolation for free, without any manual Suspense wrappers in page components.

### `next/font` for your custom typeface

Whatever font you're using — load it through `next/font`, not a `<link>` tag. It eliminates layout shift, self-hosts the font, and applies the CSS variable automatically. Set it on `<html>` in `app/layout.tsx` and reference the variable in your Tailwind config.

### `@tanstack/react-query-devtools` — dev only

```tsx
// app/providers.tsx
const ReactQueryDevtools = process.env.NODE_ENV === 'development'
  ? (await import('@tanstack/react-query-devtools')).ReactQueryDevtools
  : () => null
```

Lazy import so it's tree-shaken from production. Being able to inspect cache state, invalidate queries manually, and see refetch intervals in the devtools panel saves hours of debugging.

---

## 10. What "Production-Grade" Actually Means Here

**Accessibility:** Every interactive element has a `aria-label` or visible label. Every async state has an `aria-busy`. Every dialog traps focus. This isn't optional — screen readers are real users.

**No prop drilling past two levels.** If you're passing a prop through more than two component layers, extract a context or move it to Zustand. Prop drilling is a maintenance debt that compounds.

**No barrel exports in `components/`.** Barrel files (`index.ts` that re-exports everything) cause circular dependency issues and slow down HMR significantly. Import directly from the file.

**Feature flags from day one.** You'll want to ship incomplete features behind a flag. A minimal implementation:

```ts
// lib/flags.ts
export const flags = {
  batchProcessing: process.env.NEXT_PUBLIC_FLAG_BATCH === 'true',
  metaOAuth: process.env.NEXT_PUBLIC_FLAG_META === 'true',
} as const
```

**Viewport meta and no `user-scalable=no`.** Never block pinch zoom. Accessibility requirement.

**All user-facing text in constants or i18n from the start** — even if you never go multi-language. It forces you to write clear copy instead of inline strings, and the discipline prevents inconsistent button labels across the app.

---

## 11. Page-by-Page Implementation Priority

Build in this order. Each phase is independently shippable:

**Phase 1 — Auth + Shell**
Auth forms → middleware → dashboard layout with empty states → workspace create/switch

**Phase 2 — Campaign Core Flow**
Campaign list → create wizard → script generator → hook scorer → script lock

**Phase 3 — Video Pipeline**
Actor catalog → video create → generate trigger → status polling → render preview

**Phase 4 — Editor**
Composition load → Remotion player → timeline ruler + tracks → inspector panel → export

**Phase 5 — Meta Launch + Analytics**
Meta OAuth → campaign launch flow → analytics charts → insights panel

**Phase 6 — Batch + Billing**
Batch create + progress → billing plan cards → credit ledger → API key management

**Phase 7 — Polish**
Brand kit editor → notification preferences → optimistic mutations → empty states → loading skeletons everywhere
