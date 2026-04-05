import type { Env } from "@repo/config";

export interface ResendEmailParams {
  to: string | string[];
  subject: string;
  html: string;
  from?: string;
  replyTo?: string;
}

/**
 * Resend email adapter.
 * Used by the Notification module via the IEmailPort interface.
 * Notifications are sent via event subscriptions — this adapter is never
 * called directly from domain handlers.
 */
export class ResendEmailClient {
  private readonly baseUrl = "https://api.resend.com";
  private readonly apiKey: string;
  private readonly defaultFrom: string;

  constructor(env: Pick<Env, "RESEND_API_KEY" | "EMAIL_FROM" | "EMAIL_FROM_NAME">) {
    this.apiKey = env.RESEND_API_KEY;
    this.defaultFrom = `${env.EMAIL_FROM_NAME} <${env.EMAIL_FROM}>`;
  }

  async send(params: ResendEmailParams): Promise<{ id: string }> {
    const response = await fetch(`${this.baseUrl}/emails`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: params.from ?? this.defaultFrom,
        to: params.to,
        subject: params.subject,
        html: params.html,
        reply_to: params.replyTo,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Resend API error ${response.status}: ${error}`);
    }

    return response.json() as Promise<{ id: string }>;
  }
}
