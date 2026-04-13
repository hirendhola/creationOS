// ─── Query Key Factory ────────────────────────────────────────────────────────
// Single source of truth for all TanStack Query cache keys.
// Never use inline string arrays — always use this factory.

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
    analytics: (id: string) => ['campaigns', 'detail', id, 'analytics'] as const,
  },

  scripts: {
    all: (workspaceId: string) => ['scripts', workspaceId] as const,
    detail: (id: string) => ['scripts', 'detail', id] as const,
  },

  videos: {
    all: (workspaceId: string) => ['videos', workspaceId] as const,
    detail: (id: string) => ['videos', 'detail', id] as const,
    status: (id: string) => ['videos', 'detail', id, 'status'] as const,
  },

  actors: {
    all: (workspaceId: string) => ['actors', workspaceId] as const,
    detail: (id: string) => ['actors', 'detail', id] as const,
  },

  batch: {
    all: (workspaceId: string) => ['batch', workspaceId] as const,
    detail: (id: string) => ['batch', 'detail', id] as const,
  },

  brandKit: {
    detail: (workspaceId: string) => ['brand-kit', workspaceId] as const,
  },

  analytics: {
    performance: (workspaceId: string) => ['analytics', 'performance', workspaceId] as const,
    insights: (workspaceId: string) => ['analytics', 'insights', workspaceId] as const,
  },

  notifications: {
    all: () => ['notifications'] as const,
    preferences: () => ['notifications', 'preferences'] as const,
  },

  billing: {
    subscription: () => ['billing', 'subscription'] as const,
    credits: () => ['billing', 'credits'] as const,
    quota: () => ['billing', 'quota'] as const,
    invoices: () => ['billing', 'invoices'] as const,
  },

  editor: {
    composition: (videoId: string) => ['editor', 'composition', videoId] as const,
    exportJobs: () => ['editor', 'export-jobs'] as const,
    exportJob: (id: string) => ['editor', 'export-jobs', id] as const,
  },
} as const
