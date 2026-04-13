import { injectable, inject } from "tsyringe";
import { TOKENS } from "../../../shared/tokens.js";
import type { PrismaClient } from "@prisma/client";
import type { Stripe } from "stripe";

// ─── CreateCheckoutSession ────────────────────────────────────────────────────

export interface CreateCheckoutSessionCommand {
  workspaceId: string;
  userId: string;
  planId: "PRO" | "AGENCY";
  successUrl: string;
  cancelUrl: string;
}

/**
 * Creates a Stripe Embedded Checkout Session.
 * The frontend uses the returned clientSecret with <EmbeddedCheckout>.
 *
 * Metadata: workspaceId is attached so the webhook can locate the workspace
 * when fulfilling the subscription (see HandleStripeWebhookHandler).
 */
@injectable()
export class CreateCheckoutSessionHandler {
  constructor(
    @inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient,
    @inject(TOKENS.StripeClient) private readonly stripe: Stripe,
  ) {}

  async execute(cmd: CreateCheckoutSessionCommand): Promise<{ clientSecret: string }> {
    // Derive Stripe price ID from plan name
    const priceId = cmd.planId === "AGENCY"
      ? process.env["STRIPE_AGENCY_PRICE_ID"] ?? ""
      : process.env["STRIPE_PRO_PRICE_ID"] ?? "";

    // Get or create Stripe customer for this workspace
    const workspace = await this.prisma.workspace.findUniqueOrThrow({
      where: { id: cmd.workspaceId },
      select: { stripeCustomerId: true, name: true },
    });

    let customerId = workspace.stripeCustomerId;

    if (!customerId) {
      const user = await this.prisma.user.findUniqueOrThrow({
        where: { id: cmd.userId },
        select: { email: true, name: true },
      });

      const customer = await this.stripe.customers.create({
        email: user.email,
        name: workspace.name,
        metadata: { workspaceId: cmd.workspaceId, userId: cmd.userId },
      });

      customerId = customer.id;

      await this.prisma.workspace.update({
        where: { id: cmd.workspaceId },
        data: { stripeCustomerId: customerId },
      });
    }

    // Create embedded checkout session
    const session = await this.stripe.checkout.sessions.create({
      ui_mode: "embedded",
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      return_url: cmd.successUrl,
      metadata: { workspaceId: cmd.workspaceId, plan: cmd.planId },
    });

    if (!session.client_secret) {
      throw new Error("Stripe did not return a client_secret for embedded checkout.");
    }

    return { clientSecret: session.client_secret };
  }
}
