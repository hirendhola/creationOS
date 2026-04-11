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
  scripts: {
    all: (workspaceId: string) => ['scripts', workspaceId] as const,
    detail: (id: string) => ['scripts', 'detail', id] as const,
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
  actors: {
    all: (workspaceId: string) => ['actors', workspaceId] as const,
  },
  brandKit: {
    detail: (workspaceId: string) => ['brand-kit', workspaceId] as const,
  }
} as const;
