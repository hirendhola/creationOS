import { injectable, inject } from "tsyringe";
import { TOKENS } from "../../../shared/tokens.js";
import type { PrismaClient } from "@prisma/client";
import { SubscriptionNotFoundError, QuotaExceededError, StripeWebhookError } from "../domain/billing.errors.js";
import { PLAN_LIMITS, type WorkspacePlan } from "@repo/types";

// ─── GetSubscription ──────────────────────────────────────────────────────────

export interface GetSubscriptionQuery { workspaceId: string }

@injectable()
export class GetSubscriptionHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(query: GetSubscriptionQuery) {
    const sub = await this.prisma.subscription.findUnique({
      where: { workspaceId: query.workspaceId },
    });
    if (!sub) throw new SubscriptionNotFoundError(query.workspaceId);
    return sub;
  }
}

// ─── GetVideoCredits ──────────────────────────────────────────────────────────

export interface GetVideoCreditsQuery { workspaceId: string }

@injectable()
export class GetVideoCreditsHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(query: GetVideoCreditsQuery) {
    return this.prisma.videoCredit.findUnique({ where: { workspaceId: query.workspaceId } });
  }
}

// ─── CheckQuota ───────────────────────────────────────────────────────────────

export interface CheckQuotaQuery {
  workspaceId: string;
  resource: "videos";
}

@injectable()
export class CheckQuotaHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(query: CheckQuotaQuery) {
    const workspace = await this.prisma.workspace.findUnique({
      where: { id: query.workspaceId },
      select: { plan: true },
    });

    const plan = (workspace?.plan ?? "FREE") as WorkspacePlan;
    const limits = PLAN_LIMITS[plan];

    if (query.resource === "videos") {
      const credits = await this.prisma.videoCredit.findUnique({
        where: { workspaceId: query.workspaceId },
      });

      const used = credits?.usedCredits ?? 0;
      const purchased = credits?.purchasedCredits ?? 0;
      const limit = limits.videosPerMonth === Infinity ? 999_999 : limits.videosPerMonth;
      const available = limit + purchased - used;

      if (available <= 0) {
        throw new QuotaExceededError("videos", used, limit);
      }

      return { plan, used, limit, purchased, available };
    }

    return { plan };
  }
}

// ─── HandleStripeWebhook ──────────────────────────────────────────────────────

export interface HandleStripeWebhookCommand {
  rawBody: string;
  signature: string;
  stripeSecret: string;
}

@injectable()
export class HandleStripeWebhookHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(cmd: HandleStripeWebhookCommand) {
    // Dynamic import of stripe to avoid top-level init without env
    const { default: Stripe } = await import("stripe");
    const stripe = new Stripe(process.env["STRIPE_SECRET_KEY"] ?? "");

    let event: import("stripe").Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(cmd.rawBody, cmd.signature, cmd.stripeSecret);
    } catch {
      throw new StripeWebhookError("Invalid Stripe webhook signature");
    }

    switch (event.type) {
      case "customer.subscription.updated":
      case "customer.subscription.created": {
        const sub = event.data.object as import("stripe").Stripe.Subscription;
        await this.prisma.subscription.upsert({
          where: { stripeSubscriptionId: sub.id },
          create: {
            stripeSubscriptionId: sub.id,
            stripeCustomerId: sub.customer as string,
            workspaceId: sub.metadata["workspaceId"] ?? "",
            plan: (sub.metadata["plan"] ?? "FREE") as never,
            status: sub.status.toUpperCase() as never,
            currentPeriodStart: new Date((sub.current_period_start ?? 0) * 1000),
            currentPeriodEnd: new Date((sub.current_period_end ?? 0) * 1000),
            cancelAtPeriodEnd: sub.cancel_at_period_end,
          },
          update: {
            status: sub.status.toUpperCase() as never,
            plan: (sub.metadata["plan"] ?? "FREE") as never,
            currentPeriodStart: new Date((sub.current_period_start ?? 0) * 1000),
            currentPeriodEnd: new Date((sub.current_period_end ?? 0) * 1000),
            cancelAtPeriodEnd: sub.cancel_at_period_end,
          },
        });
        break;
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object as import("stripe").Stripe.Subscription;
        await this.prisma.subscription.updateMany({
          where: { stripeSubscriptionId: sub.id },
          data: { status: "CANCELED" as never },
        });
        break;
      }

      case "invoice.paid": {
        const invoice = event.data.object as import("stripe").Stripe.Invoice;
        const workspaceId = invoice.metadata?.["workspaceId"];
        if (workspaceId) {
          await this.prisma.invoice.create({
            data: {
              workspaceId,
              stripeInvoiceId: invoice.id ?? "",
              amount: invoice.amount_paid,
              currency: invoice.currency,
              status: "paid",
              pdfUrl: invoice.invoice_pdf ?? null,
            },
          });
        }
        break;
      }
    }

    return { received: true, type: event.type };
  }
}

// ─── GetInvoices ──────────────────────────────────────────────────────────────

export interface ListInvoicesQuery {
  workspaceId: string;
  limit?: number;
  offset?: number;
}

@injectable()
export class ListInvoicesHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(query: ListInvoicesQuery) {
    return this.prisma.invoice.findMany({
      where: { workspaceId: query.workspaceId },
      orderBy: { createdAt: "desc" },
      take: query.limit ?? 20,
      skip: query.offset ?? 0,
    });
  }
}
