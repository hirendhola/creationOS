import { describe, it, expect, mock } from "bun:test";
import { authMiddleware } from "../auth.middleware.js";
import * as jose from "jose";
import { WorkspacePlan, WorkspaceMemberRole } from "@repo/types";

// ── Helpers ───────────────────────────────────────────────────────────────────

async function generateTestKeyPair() {
  return jose.generateKeyPair("RS256");
}

async function signToken(payload: Record<string, unknown>, privateKey: jose.KeyLike): Promise<string> {
  return new jose.SignJWT(payload)
    .setProtectedHeader({ alg: "RS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(privateKey);
}

async function exportPublicKeyBase64(publicKey: jose.KeyLike): Promise<string> {
  const pem = await jose.exportSPKI(publicKey);
  return Buffer.from(pem).toString("base64");
}

function makeRequest(authHeader: string | undefined) {
  return { header: (name: string) => (name === "Authorization" ? authHeader : undefined) };
}

function makeContext(authHeader?: string) {
  let _user: unknown = null;
  const c = {
    req: makeRequest(authHeader),
    get: () => _user,
    set: (_: string, val: unknown) => { _user = val; },
  };
  return { c, getUser: () => _user };
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("authMiddleware", () => {
  it("rejects missing Authorization header", async () => {
    const { privateKey, publicKey } = await generateTestKeyPair();
    const pubKeyB64 = await exportPublicKeyBase64(publicKey);
    const middleware = authMiddleware({ jwtPublicKey: pubKeyB64, apiKeyLookup: async () => null });
    const { c } = makeContext(undefined);
    await expect(middleware(c as never, async () => {})).rejects.toThrow("Authorization header is required");
  });

  it("rejects non-Bearer scheme", async () => {
    const { publicKey } = await generateTestKeyPair();
    const pubKeyB64 = await exportPublicKeyBase64(publicKey);
    const middleware = authMiddleware({ jwtPublicKey: pubKeyB64, apiKeyLookup: async () => null });
    const { c } = makeContext("Basic dXNlcjpwYXNz");
    await expect(middleware(c as never, async () => {})).rejects.toThrow("Unsupported auth scheme");
  });

  it("populates user context on valid JWT", async () => {
    const { privateKey, publicKey } = await generateTestKeyPair();
    const pubKeyB64 = await exportPublicKeyBase64(publicKey);
    const token = await signToken({
      sub: "user-123",
      workspaceId: "ws-456",
      email: "test@example.com",
      plan: "PRO",
      role: "ADMIN",
    }, privateKey);

    const middleware = authMiddleware({ jwtPublicKey: pubKeyB64, apiKeyLookup: async () => null });
    const { c, getUser } = makeContext(`Bearer ${token}`);
    await middleware(c as never, async () => {});

    const user = getUser() as { userId: string; workspaceId: string; plan: string };
    expect(user.userId).toBe("user-123");
    expect(user.workspaceId).toBe("ws-456");
    expect(user.plan).toBe("PRO");
  });

  it("rejects expired JWT", async () => {
    const { privateKey, publicKey } = await generateTestKeyPair();
    const pubKeyB64 = await exportPublicKeyBase64(publicKey);
    // Sign with expiry in the past
    const token = await new jose.SignJWT({ sub: "user-1", workspaceId: "ws-1", email: "a@b.com", plan: "FREE", role: "EDITOR" })
      .setProtectedHeader({ alg: "RS256" })
      .setIssuedAt(Math.floor(Date.now() / 1000) - 7200)
      .setExpirationTime(Math.floor(Date.now() / 1000) - 3600)
      .sign(privateKey);

    const middleware = authMiddleware({ jwtPublicKey: pubKeyB64, apiKeyLookup: async () => null });
    const { c } = makeContext(`Bearer ${token}`);
    await expect(middleware(c as never, async () => {})).rejects.toThrow("expired");
  });

  it("resolves API key via lookup", async () => {
    const { publicKey } = await generateTestKeyPair();
    const pubKeyB64 = await exportPublicKeyBase64(publicKey);
    const fakeUser = { userId: "u-api", workspaceId: "ws-api", email: "", plan: WorkspacePlan.FREE, role: WorkspaceMemberRole.EDITOR, apiKeyScopes: [], isApiKey: true };
    const lookup = mock(async () => fakeUser as never);
    const middleware = authMiddleware({ jwtPublicKey: pubKeyB64, apiKeyLookup: lookup });
    const { c, getUser } = makeContext("Bearer cros_test_key_abc123");
    await middleware(c as never, async () => {});
    expect(lookup).toHaveBeenCalledTimes(1);
    expect((getUser() as { isApiKey: boolean }).isApiKey).toBe(true);
  });

  it("rejects invalid API key (not found)", async () => {
    const { publicKey } = await generateTestKeyPair();
    const pubKeyB64 = await exportPublicKeyBase64(publicKey);
    const middleware = authMiddleware({ jwtPublicKey: pubKeyB64, apiKeyLookup: async () => null });
    const { c } = makeContext("Bearer cros_invalid_key");
    await expect(middleware(c as never, async () => {})).rejects.toThrow("Invalid or revoked API key");
  });
});
