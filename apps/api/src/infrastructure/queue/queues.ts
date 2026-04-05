import { Queue, type ConnectionOptions } from "bullmq";

/**
 * Queue names — single source of truth.
 * Referenced by both producers (API) and consumers (Worker) via @repo/types (or import).
 */
export const QUEUE_NAMES = {
  VIDEO_GENERATION: "video-generation",
  EXPORT_RENDER: "export-render",
  CAPTION_GENERATION: "caption-generation",
  META_SYNC: "meta-sync",
  ACTOR_CATALOG_SYNC: "actor-catalog-sync",
  BATCH_EXPORT_ZIP: "batch-export-zip",
  EMAIL: "email",
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];

// ── Job payload types ─────────────────────────────────────────────────────────

export interface VideoGenerationJobPayload {
  videoId: string;
}

export interface ExportRenderJobPayload {
  exportJobId: string;
}

export interface CaptionGenerationJobPayload {
  videoId: string;
}

export interface MetaSyncJobPayload {
  workspaceId: string;
  adAccountId: string;
  dateRange: { since: string; until: string };
}

export interface ActorCatalogSyncJobPayload {
  provider: "heygen" | "did";
}

export interface BatchExportZipJobPayload {
  batchJobId: string;
  workspaceId: string;
}

export interface EmailJobPayload {
  to: string;
  subject: string;
  template: string;
  variables: Record<string, unknown>;
}

// ── Queue factories ───────────────────────────────────────────────────────────

export function createQueues(connection: ConnectionOptions) {
  return {
    videoGeneration: new Queue<VideoGenerationJobPayload>(
      QUEUE_NAMES.VIDEO_GENERATION,
      {
        connection,
        defaultJobOptions: {
          attempts: 3,
          backoff: { type: "exponential", delay: 30_000 },
          removeOnComplete: { count: 1000 },
          removeOnFail: false, // keep in DLQ
        },
      }
    ),
    exportRender: new Queue<ExportRenderJobPayload>(QUEUE_NAMES.EXPORT_RENDER, {
      connection,
      defaultJobOptions: {
        attempts: 2,
        backoff: { type: "fixed", delay: 60_000 },
        removeOnComplete: { count: 500 },
        removeOnFail: false,
      },
    }),
    captionGeneration: new Queue<CaptionGenerationJobPayload>(
      QUEUE_NAMES.CAPTION_GENERATION,
      {
        connection,
        defaultJobOptions: {
          attempts: 2,
          backoff: { type: "fixed", delay: 30_000 },
          removeOnComplete: { count: 1000 },
          removeOnFail: false,
        },
      }
    ),
    metaSync: new Queue<MetaSyncJobPayload>(QUEUE_NAMES.META_SYNC, {
      connection,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "fixed", delay: 300_000 }, // 5 min
        removeOnComplete: { count: 100 },
        removeOnFail: false,
      },
    }),
    actorCatalogSync: new Queue<ActorCatalogSyncJobPayload>(
      QUEUE_NAMES.ACTOR_CATALOG_SYNC,
      {
        connection,
        defaultJobOptions: {
          attempts: 2,
          removeOnComplete: { count: 50 },
          removeOnFail: false,
        },
      }
    ),
    batchExportZip: new Queue<BatchExportZipJobPayload>(
      QUEUE_NAMES.BATCH_EXPORT_ZIP,
      {
        connection,
        defaultJobOptions: {
          attempts: 1,
          removeOnComplete: { count: 200 },
          removeOnFail: false,
        },
      }
    ),
    email: new Queue<EmailJobPayload>(QUEUE_NAMES.EMAIL, {
      connection,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "fixed", delay: 10_000 },
        removeOnComplete: { count: 2000 },
        removeOnFail: false,
      },
    }),
  };
}

export type AppQueues = ReturnType<typeof createQueues>;
