/**
 * ISessionStore — port interface for session persistence.
 * The Redis adapter implements this interface.
 *
 * Sessions are opaque refresh tokens stored in Redis with TTL.
 * On login: create session → issue access token (short-lived JWT) + refresh token (long-lived).
 * On refresh: verify refresh token → issue new access token + rotate refresh token.
 * On logout: delete session.
 */
export interface ISessionStore {
  /**
   * Persist a session record.
   * @param sessionId - UUIDv4 session identifier
   * @param payload   - session data to store as JSON
   * @param ttlSeconds - time-to-live in seconds (default: 30 days)
   */
  set(sessionId: string, payload: SessionPayload, ttlSeconds?: number): Promise<void>;

  /**
   * Retrieve a session by ID.
   * Returns null if session doesn't exist or has expired.
   */
  get(sessionId: string): Promise<SessionPayload | null>;

  /**
   * Delete a session (logout).
   */
  delete(sessionId: string): Promise<void>;

  /**
   * Extend session TTL on active use.
   */
  refresh(sessionId: string, ttlSeconds: number): Promise<void>;

  /**
   * Delete all sessions for a given user (revoke all devices).
   */
  deleteAllForUser(userId: string): Promise<void>;
}

export interface SessionPayload {
  sessionId: string;
  userId: string;
  workspaceId: string;
  tokenHash: string;  // SHA-256 hash of raw refresh token (stored in DB for audit)
  userAgent?: string;
  ipAddress?: string;
  createdAt: string;  // ISO string
}
