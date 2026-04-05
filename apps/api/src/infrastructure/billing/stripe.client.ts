import Stripe from "stripe";
import type { Env } from "@repo/config";

/**
 * Stripe client singleton factory.
 * Injected via DI into the Billing module.
 */
export function createStripeClient(
  env: Pick<Env, "STRIPE_SECRET_KEY">
): Stripe {
  return new Stripe(env.STRIPE_SECRET_KEY, {
    apiVersion: "2025-02-24.acacia",
    typescript: true,
  });
}

export type { Stripe };
