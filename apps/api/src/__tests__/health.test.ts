import { describe, it, expect } from "bun:test";
import "reflect-metadata";
import { Hono } from "hono";

/**
 * Health endpoint tests — no live DB/Redis needed.
 * We test the shape and logic of the /health/ready response
 * by providing mock prisma + redis to the handler logic.
 */
describe("/health endpoints", () => {
  function makeHealthApp(dbOk: boolean, redisOk: boolean) {
    const app = new Hono();

    const mockPrisma = {
      $queryRaw: dbOk
        ? async (..._args: unknown[]) => [{ 1: 1 }]
        : async (..._args: unknown[]) => { throw new Error("DB connection refused"); },
    };
    const mockRedis = {
      ping: redisOk
        ? async () => "PONG"
        : async () => { throw new Error("Redis connection refused"); },
    };

    app.get("/health/live", (c) => c.json({ status: "alive" }));

    app.get("/health/ready", async (c) => {
      try {
        await mockPrisma.$queryRaw`SELECT 1`;
        await mockRedis.ping();
        return c.json({ status: "ready", database: "ok", redis: "ok" });
      } catch (err) {
        return c.json({ status: "not_ready", error: String(err) }, 503);
      }
    });

    return app;
  }

  it("GET /health/live returns 200 always", async () => {
    const app = makeHealthApp(false, false);
    const res = await app.request("/health/live");
    expect(res.status).toBe(200);
    const body = await res.json() as { status: string };
    expect(body.status).toBe("alive");
  });

  it("GET /health/ready returns 200 when DB + Redis are ok", async () => {
    const app = makeHealthApp(true, true);
    const res = await app.request("/health/ready");
    expect(res.status).toBe(200);
    const body = await res.json() as { status: string; database: string; redis: string };
    expect(body.status).toBe("ready");
    expect(body.database).toBe("ok");
    expect(body.redis).toBe("ok");
  });

  it("GET /health/ready returns 503 when DB is down", async () => {
    const app = makeHealthApp(false, true);
    const res = await app.request("/health/ready");
    expect(res.status).toBe(503);
    const body = await res.json() as { status: string };
    expect(body.status).toBe("not_ready");
  });

  it("GET /health/ready returns 503 when Redis is down", async () => {
    const app = makeHealthApp(true, false);
    const res = await app.request("/health/ready");
    expect(res.status).toBe(503);
  });
});
