import { Worker, type Job } from "bullmq";
import type { Redis } from "ioredis";
import type { PrismaClient } from "@prisma/client";
import type { Logger } from "@repo/logger";
import type { Env } from "@repo/config";
import { QUEUE_NAMES } from "../shared/queue-names.js";

export interface EmailJobData {
  to: string;
  subject: string;
  template: "WELCOME" | "VERIFY_EMAIL" | "RESET_PASSWORD" | "VIDEO_READY" | "INVITE_MEMBER";
  variables: Record<string, string>;
}

export function createEmailProcessor(deps: {
  redis: Redis;
  env: Env;
  logger: Logger;
}): Worker {
  const { redis, env, logger } = deps;

  const worker = new Worker<EmailJobData>(
    QUEUE_NAMES.EMAIL,
    async (job: Job<EmailJobData>) => {
      const { to, subject, template, variables } = job.data;
      logger.info({ to, template, jobId: job.id }, "Sending email");

      const html = renderTemplate(template, variables);

      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: env.EMAIL_FROM ?? "noreply@creationos.com",
          to,
          subject,
          html,
        }),
      });

      if (!res.ok) {
        const body = await res.text();
        throw new Error(`Resend API error ${res.status}: ${body}`);
      }

      const result = await res.json() as { id: string };
      logger.info({ to, template, emailId: result.id }, "Email sent");
      return result;
    },
    {
      connection: redis,
      concurrency: 10,
    },
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "EmailProcessor job failed");
  });

  return worker;
}

// ─── Template renderer ────────────────────────────────────────────────────────

function renderTemplate(
  template: EmailJobData["template"],
  vars: Record<string, string>,
): string {
  const templates: Record<EmailJobData["template"], string> = {
    WELCOME: `
      <h1>Welcome to CreationOS, ${vars["name"] ?? ""}!</h1>
      <p>Your account has been created. Start building AI-powered ad creatives today.</p>
      <a href="${vars["loginUrl"] ?? "#"}">Get Started</a>
    `,
    VERIFY_EMAIL: `
      <h1>Verify your email</h1>
      <p>Click the link below to verify your email address:</p>
      <a href="${vars["verifyUrl"] ?? "#"}">Verify Email</a>
      <p>This link expires in 24 hours.</p>
    `,
    RESET_PASSWORD: `
      <h1>Reset your password</h1>
      <p>Click the link below to reset your password:</p>
      <a href="${vars["resetUrl"] ?? "#"}">Reset Password</a>
      <p>This link expires in 1 hour. If you didn't request this, ignore this email.</p>
    `,
    VIDEO_READY: `
      <h1>Your video is ready! 🎬</h1>
      <p>Your video "<strong>${vars["videoTitle"] ?? ""}</strong>" has finished generating.</p>
      <a href="${vars["videoUrl"] ?? "#"}">View Video</a>
    `,
    INVITE_MEMBER: `
      <h1>You've been invited to ${vars["workspaceName"] ?? "a workspace"}</h1>
      <p>${vars["inviterName"] ?? "Someone"} invited you to join their CreationOS workspace.</p>
      <a href="${vars["inviteUrl"] ?? "#"}">Accept Invitation</a>
      <p>This invitation expires in 7 days.</p>
    `,
  };

  return templates[template] ?? `<p>${JSON.stringify(vars)}</p>`;
}
