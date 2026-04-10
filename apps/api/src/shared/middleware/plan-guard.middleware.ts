import type { MiddlewareHandler } from "hono";
import { container } from "tsyringe";
import type { AppContextVariables } from "../types/context.js";
import { TOKENS } from "../tokens.js";

/**
 * Plan feature limits — matches PLAN_LIMITS from billing module.
 */
const PLAN_FEATURES = {
  FREE:    { batchMode: false, metaConnect: false, analytics: false, brandKit: false },
  STARTER: { batchMode: true,  metaConnect: false, analytics: false, brandKit: true  },
  PRO:     { batchMode: true,  metaConnect: true,  analytics: true,  brandKit: true  },
  AGENCY:  { batchMode: true,  metaConnect: true,  analytics: true,  brandKit: true  },
} as const;

type PlanFeature = keyof (typeof PLAN_FEATURES)[keyof typeof PLAN_FEATURES];

/**
 * Middleware: Plan Guard — C4
 *
 * Gates a route by plan feature flag.
 * Returns 403 Plan Restricted if the user's plan doesn't include the feature.
 *
 * Usage:
 *   router.post("/batch", auth, planGuard("batchMode"), handler)
 */
export const planGuard = (feature: PlanFeature): MiddlewareHandler<{ Variables: AppContextVariables }> => {
  return async (c, next) => {
    const { plan } = c.get("user");

    const planKey = plan as keyof typeof PLAN_FEATURES;
    const features = PLAN_FEATURES[planKey] ?? PLAN_FEATURES.FREE;

    if (!features[feature]) {
      const logger = container.resolve<import("@repo/logger").Logger>(TOKENS.Logger);
      logger.warn({ plan, feature }, "Plan feature not available");

      return c.json(
        {
          error: {
            code: "PLAN_FEATURE_NOT_AVAILABLE",
            message: `Feature '${feature}' is not available on your current plan (${plan}). Please upgrade.`,
          },
        },
        403,
      );
    }

    return next();
  };
};
