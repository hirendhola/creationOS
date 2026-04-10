import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { container } from "tsyringe";
import type { AppContextVariables } from "../../../shared/types/context.js";
import { createAuth } from "../../../shared/utils/create-auth.js";
import { quotaGuard } from "../../../shared/middleware/quota-guard.middleware.js";
import { planGuard } from "../../../shared/middleware/plan-guard.middleware.js";
import { bodyLimit } from "hono/body-limit";
import { CreateBatchJobHandler, CancelBatchJobHandler } from "../application/commands/batch.handlers.js";
import { GetBatchJobHandler, ListBatchJobsHandler } from "../application/queries/batch.queries.js";
import { BatchJobStatus } from "@repo/types";
import type { Env } from "@repo/config";
import type { RedisClient } from "../../../infrastructure/cache/redis.client.js";

const createSchema = z.object({
  campaignId: z.string().uuid(),
  name: z.string().min(1).max(200),
  items: z.array(z.object({
    actorId: z.string().uuid(),
    scriptData: z.record(z.unknown()),
  })).min(1).max(500),
});

const listSchema = z.object({
  campaignId: z.string().uuid().optional(),
  status: z.nativeEnum(BatchJobStatus).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export function createBatchRouter(deps: { env: Env; redis: RedisClient }): Hono<{ Variables: AppContextVariables }> {
  const router = new Hono<{ Variables: AppContextVariables }>();
  const auth = createAuth(deps.env);
  const wid = (c: Parameters<typeof auth>[0]) => c.get("user").workspaceId;
  const uid = (c: Parameters<typeof auth>[0]) => c.get("user").userId;

  // GET /batch — list batch jobs
  router.get("/", auth, zValidator("query", listSchema), async (c) => {
    const h = container.resolve(ListBatchJobsHandler);
    return c.json({ batchJobs: await h.execute({ workspaceId: wid(c), ...c.req.valid("query") }) });
  });

  // POST /batch — create + dispatch batch job
  // Guards: auth → planGuard(batchMode) → quotaGuard → bodyLimit(512KB) → handler
  router.post(
    "/",
    auth,
    planGuard("batchMode"),   // C4: FREE plan blocked
    quotaGuard(),              // B1: 0 remaining credits blocked
    bodyLimit({                // C3 override: batch payloads can be larger
      maxSize: 512 * 1024,    // 512KB for batch
      onError: (c) =>
        c.json(
          { error: { code: "PAYLOAD_TOO_LARGE", message: "Batch payload exceeds 512KB limit." } },
          413,
        ),
    }),
    zValidator("json", createSchema),
    async (c) => {
      const h = container.resolve(CreateBatchJobHandler);
      return c.json(await h.execute({ workspaceId: wid(c), createdBy: uid(c), ...c.req.valid("json") }), 201);
    },
  );

  // GET /batch/:id
  router.get("/:id", auth, async (c) => {
    const h = container.resolve(GetBatchJobHandler);
    return c.json(await h.execute({ batchJobId: c.req.param("id"), workspaceId: wid(c) }));
  });

  // POST /batch/:id/cancel
  router.post("/:id/cancel", auth, async (c) => {
    const h = container.resolve(CancelBatchJobHandler);
    await h.execute({ batchJobId: c.req.param("id"), workspaceId: wid(c) });
    return c.json({ success: true });
  });

  return router;
}
