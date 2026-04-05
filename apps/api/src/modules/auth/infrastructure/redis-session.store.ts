import { injectable, inject } from "tsyringe";
import { TOKENS } from "../../../shared/tokens.js";
import type { ISessionStore, SessionPayload } from "../domain/session.store.interface.js";
import type { RedisClient } from "../../../infrastructure/cache/redis.client.js";

const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days
const KEY_PREFIX = "session:";
const USER_SESSION_SET = (userId: string) => `user_sessions:${userId}`;

/**
 * RedisSessionStore — ISessionStore backed by Redis.
 *
 * Storage layout:
 *   session:<sessionId>    → JSON SessionPayload (TTL: 30d)
 *   user_sessions:<userId> → Set of sessionIds (for bulk revocation)
 */
@injectable()
export class RedisSessionStore implements ISessionStore {
  constructor(
    @inject(TOKENS.RedisClient)
    private readonly redis: RedisClient,
  ) {}

  async set(
    sessionId: string,
    payload: SessionPayload,
    ttlSeconds = SESSION_TTL_SECONDS,
  ): Promise<void> {
    const key = `${KEY_PREFIX}${sessionId}`;
    const pipe = this.redis.pipeline();
    pipe.set(key, JSON.stringify(payload), "EX", ttlSeconds);
    pipe.sadd(USER_SESSION_SET(payload.userId), sessionId);
    pipe.expire(USER_SESSION_SET(payload.userId), ttlSeconds);
    await pipe.exec();
  }

  async get(sessionId: string): Promise<SessionPayload | null> {
    const raw = await this.redis.get(`${KEY_PREFIX}${sessionId}`);
    if (!raw) return null;

    try {
      return JSON.parse(raw) as SessionPayload;
    } catch {
      return null;
    }
  }

  async delete(sessionId: string): Promise<void> {
    const session = await this.get(sessionId);
    const pipe = this.redis.pipeline();
    pipe.del(`${KEY_PREFIX}${sessionId}`);
    if (session) {
      pipe.srem(USER_SESSION_SET(session.userId), sessionId);
    }
    await pipe.exec();
  }

  async refresh(sessionId: string, ttlSeconds: number): Promise<void> {
    await this.redis.expire(`${KEY_PREFIX}${sessionId}`, ttlSeconds);
  }

  async deleteAllForUser(userId: string): Promise<void> {
    const sessionIds = await this.redis.smembers(USER_SESSION_SET(userId));
    if (!sessionIds.length) return;

    const pipe = this.redis.pipeline();
    for (const id of sessionIds) {
      pipe.del(`${KEY_PREFIX}${id}`);
    }
    pipe.del(USER_SESSION_SET(userId));
    await pipe.exec();
  }
}
