import type { MiddlewareHandler } from "hono";
import { container } from "tsyringe";
import type { AppContextVariables } from "../types/context.js";
import type { PrismaClient } from "@prisma/client";
import { TOKENS } from "../tokens.js";

/**
 * Middleware: Quota Guard — B1
 *
 * Checks that the authenticated workspace has remaining VideoCredit before
 * allowing video generation or batch job creation.
 *
 * Returns 402 Payment Required if the quota is exhausted, with remaining/limit in body.
 *
 * Usage:
 *   router.post("/generate", auth, quotaGuard(), handler)
 */
export const quotaGuard = (): MiddlewareHandler<{ Variables: AppContextVariables }> => {
  return async (c, next) => {
    const { workspaceId } = c.get("user");
    const prisma = container.resolve<PrismaClient>(TOKENS.PrismaClient);

    const credit = await prisma.videoCredit.findUnique({
      where: { workspaceId },
      select: {
        totalCredits: true,
        purchasedCredits: true,
        usedCredits: true,
      },
    });

    // If no credit record exists, workspace gets plan default — allow (handler creates on demand)
    if (!credit) return next();

    const available = credit.totalCredits + credit.purchasedCredits - credit.usedCredits;
    if (available <= 0) {
      return c.json(
        {
          error: {
            code: "QUOTA_EXCEEDED",
            message: "Video generation quota exceeded. Upgrade your plan or purchase additional credits.",
            details: {
              used: credit.usedCredits,
              total: credit.totalCredits + credit.purchasedCredits,
              remaining: 0,
            },
          },
        },
        402,
      );
    }

    return next();
  };
};
