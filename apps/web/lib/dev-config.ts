// ─── Dev Configuration ────────────────────────────────────────────────────────
// Controls development mode features. Never leaks into production.

export const DEV = process.env.NODE_ENV === 'development'

export const BYPASS_AUTH =
  DEV && process.env.NEXT_PUBLIC_DEV_BYPASS_AUTH === 'true'

export const DEBUG_MODE =
  DEV && process.env.NEXT_PUBLIC_DEBUG === 'true'

// Fake session injected when BYPASS_AUTH is true.
// Lets you navigate every page without a running backend.
export const DEV_SESSION = {
  id: 'dev-user-id',
  email: 'dev@creationos.local',
  name: 'Dev User',
  avatarUrl: null as string | null,
}

export const DEV_WORKSPACE = {
  id: 'dev-workspace-id',
  name: 'Dev Workspace',
  slug: 'dev-workspace',
}
