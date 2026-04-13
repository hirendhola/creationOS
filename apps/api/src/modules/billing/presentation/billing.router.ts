import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { container } from "tsyringe";
import type { AppContextVariables } from "../../../shared/types/context.js";
import { authMiddleware } from "../../../shared/middleware/auth.middleware.js";
import { TOKENS } from "../../../shared/tokens.js";
import {
  GetSubscriptionHandler, GetVideoCreditsHandler,
  CheckQuotaHandler, HandleStripeWebhookHandler, ListInvoicesHandler,
} from "../application/billing.handlers.js";
import { CreateCheckoutSessionHandler } from "../application/checkout-session.handler.js";
import type { IUserRepository } from "../../auth/domain/user.repository.interface.js";
import type { Env } from "@repo/config";
import type { RedisClient } from "../../../infrastructure/cache/redis.client.js";

export function createBillingRouter(deps: { env: Env; redis: RedisClient }): Hono<{ Variables: AppContextVariables }> {
  const router = new Hono<{ Variables: AppContextVariables }>();

  const auth = authMiddleware({
    jwtPublicKey: deps.env.JWT_PUBLIC_KEY,
    logger: undefined as never,
    apiKeyLookup: async (keyHash) => {
      const users = container.resolve<IUserRepository>(TOKENS.UserRepository);
      const key = await users.findApiKeyByHash(keyHash);
      if (!key || key.deletedAt) return null;
      return {
        userId: key.userId, workspaceId: key.workspaceId, email: "",
        plan: "FREE" as import("@repo/types").WorkspacePlan,
        role: "EDITOR" as import("@repo/types").WorkspaceMemberRole,
        apiKeyScopes: key.scopes, isApiKey: true,
      };
    },
  });

  const wid = (c: Parameters<typeof auth>[0]) => c.get("user").workspaceId;

  // GET /billing/subscription
  router.get("/subscription", auth, async (c) => {
    const h = container.resolve(GetSubscriptionHandler);
    return c.json(await h.execute({ workspaceId: wid(c) }));
  });

  // GET /billing/credits
  router.get("/credits", auth, async (c) => {
    const h = container.resolve(GetVideoCreditsHandler);
    return c.json(await h.execute({ workspaceId: wid(c) }));
  });

  // GET /billing/quota — check current usage vs plan limits
  router.get("/quota", auth, async (c) => {
    const h = container.resolve(CheckQuotaHandler);
    return c.json(await h.execute({ workspaceId: wid(c), resource: "videos" }));
  });

  // GET /billing/invoices
  router.get("/invoices", auth, zValidator("query", z.object({
    limit: z.coerce.number().int().min(1).max(50).optional(),
    offset: z.coerce.number().int().min(0).optional(),
  })), async (c) => {
    const h = container.resolve(ListInvoicesHandler);
    return c.json({ invoices: await h.execute({ workspaceId: wid(c), ...c.req.valid("query") }) });
  });

  // POST /billing/stripe-webhook — no auth, secured by Stripe signature
  router.post("/stripe-webhook", async (c) => {
    const rawBody = await c.req.text();
    const signature = c.req.header("stripe-signature") ?? "";
    const h = container.resolve(HandleStripeWebhookHandler);
    return c.json(await h.execute({
      rawBody,
      signature,
      stripeSecret: deps.env.STRIPE_WEBHOOK_SECRET,
    }));
  });

  // POST /billing/checkout-session — create Stripe Embedded Checkout session
  router.post("/checkout-session", auth, zValidator("json", z.object({
    planId: z.enum(["PRO", "AGENCY"]),
  })), async (c) => {
    const { planId } = c.req.valid("json");
    const user = c.get("user");
    const h = container.resolve(CreateCheckoutSessionHandler);
    const origin = c.req.header("origin") ?? deps.env.CORS_ORIGINS.split(",")[0]?.trim();
    return c.json(await h.execute({
      workspaceId: user.workspaceId,
      userId: user.userId,
      planId,
      successUrl: `${origin}/dashboard/settings/billing?checkout=success`,
      cancelUrl: `${origin}/dashboard/settings/billing`,
    }));
  });

  return router;
}
