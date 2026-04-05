/**
 * Domain event base class.
 *
 * All domain events extend this class. Events are immutable after creation —
 * no setters. The event bus dispatches them by `eventType` string.
 */
export abstract class DomainEvent {
  readonly occurredAt: Date;
  abstract readonly eventType: string;

  constructor() {
    this.occurredAt = new Date();
  }
}
