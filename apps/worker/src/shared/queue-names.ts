/**
 * Worker queue names — re-exported from @repo/events (single source of truth).
 * All processors should import from this file, not from @repo/events directly,
 * to keep the worker's import surface consistent.
 */
export { QUEUE_NAMES, type QueueName } from "@repo/events";
