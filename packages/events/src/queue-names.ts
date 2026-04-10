/**
 * @repo/events — Queue Names
 *
 * Single source of truth for all BullMQ queue names.
 * Imported by both apps/api (producers) and apps/worker (consumers).
 * Changing a name here automatically updates both sides.
 */
export const QUEUE_NAMES = {
  VIDEO_GENERATION:    "video-generation",
  EXPORT_RENDER:       "export-render",
  CAPTION_GENERATION:  "caption-generation",
  META_SYNC:           "meta-sync",
  ACTOR_CATALOG_SYNC:  "actor-catalog-sync",
  BATCH_EXPORT_ZIP:    "batch-export-zip",
  EMAIL:               "email",
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];
