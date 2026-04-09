/**
 * Queue names — must match exactly what's used in apps/api/src/infrastructure/queue/queues.ts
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
