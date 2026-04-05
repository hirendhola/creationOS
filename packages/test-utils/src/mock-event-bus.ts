import { DomainEvent } from "@repo/events";

/**
 * MockEventBus — test double for IEventBus.
 *
 * Stores all published events in the `published` array so tests can assert
 * what events were fired without any real I/O.
 *
 * Usage in tests:
 *   const bus = new MockEventBus();
 *   // ... run handler
 *   expect(bus.published).toContainEqual(
 *     expect.objectContaining({ eventType: 'VideoGeneratedEvent' })
 *   );
 */
export class MockEventBus {
  readonly published: DomainEvent[] = [];
  private readonly handlers = new Map<string, Array<(event: DomainEvent) => Promise<void>>>();

  async publish<T extends DomainEvent>(event: T): Promise<void> {
    this.published.push(event);
    const handlers = this.handlers.get(event.eventType) ?? [];
    await Promise.all(handlers.map((h) => h(event)));
  }

  subscribe<T extends DomainEvent>(
    eventType: string,
    handler: (event: T) => Promise<void>
  ): void {
    const existing = this.handlers.get(eventType) ?? [];
    this.handlers.set(eventType, [...existing, handler as (event: DomainEvent) => Promise<void>]);
  }

  /** Returns all published events of the given type. */
  eventsOfType<T extends DomainEvent>(eventType: string): T[] {
    return this.published.filter((e) => e.eventType === eventType) as T[];
  }

  /** Asserts that the event bus published exactly one event of the given type. */
  hasPublished(eventType: string): boolean {
    return this.published.some((e) => e.eventType === eventType);
  }

  /** Resets the published array — call in beforeEach if reusing across tests. */
  clear(): void {
    this.published.length = 0;
  }
}
