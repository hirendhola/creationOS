/**
 * @repo/events
 *
 * Domain event base class. All domain events across every module extend
 * DomainEvent. Events are immutable after creation — no setters.
 */
export { DomainEvent } from "./domain-event.base.js";

/**
 * Typed event bus interface.
 * The in-process implementation lives in apps/api infrastructure layer.
 * The same interface can be backed by Redis Streams, SQS, etc. later.
 */
export interface IEventBus {
  publish<T extends import("./domain-event.base.js").DomainEvent>(
    event: T
  ): Promise<void>;
  subscribe<T extends import("./domain-event.base.js").DomainEvent>(
    eventType: string,
    handler: (event: T) => Promise<void>
  ): void;
}

/**
 * BullMQ queue names — single source of truth shared between API and Worker.
 */
export { QUEUE_NAMES, type QueueName } from "./queue-names.js";
