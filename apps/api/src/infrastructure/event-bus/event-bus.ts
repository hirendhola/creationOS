import type { DomainEvent, IEventBus } from "@repo/events";
import type { Logger } from "@repo/logger";

type EventHandler<T extends DomainEvent> = (event: T) => Promise<void>;

/**
 * In-process typed event bus.
 *
 * Design: an EventEmitter backed by a Map of event type → handler array.
 * This implementation is designed to be swapped for Redis Streams or SQS
 * without any change to publishers or subscribers — only this class changes.
 *
 * Per spec §5.5:
 * - Domains do not call each other directly
 * - When a domain emits an event, subscribers react asynchronously
 * - This is the MVP in-process version — swap the adapter for distributed messaging later
 */
export class InProcessEventBus implements IEventBus {
  private readonly handlers = new Map<string, EventHandler<DomainEvent>[]>();

  constructor(private readonly logger: Logger) {}

  async publish<T extends DomainEvent>(event: T): Promise<void> {
    const handlers = this.handlers.get(event.eventType) ?? [];

    this.logger.info(
      { eventType: event.eventType, occurredAt: event.occurredAt, handlerCount: handlers.length },
      `[EventBus] Publishing event: ${event.eventType}`
    );

    // Run all handlers concurrently — failures are logged but do not throw
    const results = await Promise.allSettled(
      handlers.map((handler) => handler(event))
    );

    for (const result of results) {
      if (result.status === "rejected") {
        this.logger.error(
          { eventType: event.eventType, error: result.reason },
          `[EventBus] Handler failed for event: ${event.eventType}`
        );
      }
    }
  }

  subscribe<T extends DomainEvent>(
    eventType: string,
    handler: EventHandler<T>
  ): void {
    const existing = this.handlers.get(eventType) ?? [];
    this.handlers.set(eventType, [
      ...existing,
      handler as EventHandler<DomainEvent>,
    ]);

    this.logger.debug(
      { eventType, totalHandlers: existing.length + 1 },
      `[EventBus] Registered handler for: ${eventType}`
    );
  }
}
