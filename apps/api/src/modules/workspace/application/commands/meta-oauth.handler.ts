import { injectable, inject } from "tsyringe";
import { TOKENS } from "../../../../shared/tokens.js";
import type { PrismaClient } from "@prisma/client";
import { NotFoundError } from "@repo/errors";

// ── Meta OAuth Handler — B5 ───────────────────────────────────────────────────

export interface MetaConnectQuery {
  workspaceId: string;
  metaAppId: string;
  metaRedirectUri: string;
}

/**
 * Returns the Meta OAuth authorization URL.
 * The frontend redirects to this URL to start the OAuth flow.
 */
export function buildMetaAuthUrl(query: MetaConnectQuery): string {
  const params = new URLSearchParams({
    client_id: query.metaAppId,
    redirect_uri: query.metaRedirectUri,
    scope: "ads_read,ads_management,business_management,read_insights",
    response_type: "code",
    state: query.workspaceId, // used to identify workspace on callback
  });
  return `https://www.facebook.com/v19.0/dialog/oauth?${params.toString()}`;
}

// ── Meta OAuth Callback Handler ────────────────────────────────────────────────

export interface MetaCallbackCommand {
  code: string;
  state: string; // workspaceId
  metaAppId: string;
  metaAppSecret: string;
  metaRedirectUri: string;
}

@injectable()
export class MetaOAuthCallbackHandler {
  constructor(
    @inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient,
  ) {}

  async execute(cmd: MetaCallbackCommand): Promise<{ workspaceId: string }> {
    // Exchange code for access token
    const tokenUrl = new URL("https://graph.facebook.com/v19.0/oauth/access_token");
    tokenUrl.searchParams.set("client_id", cmd.metaAppId);
    tokenUrl.searchParams.set("client_secret", cmd.metaAppSecret);
    tokenUrl.searchParams.set("redirect_uri", cmd.metaRedirectUri);
    tokenUrl.searchParams.set("code", cmd.code);

    const res = await fetch(tokenUrl.toString());
    if (!res.ok) {
      const err = await res.json() as { error?: { message?: string } };
      throw new Error(`Meta OAuth token exchange failed: ${err.error?.message ?? res.statusText}`);
    }

    const { access_token } = await res.json() as { access_token: string };

    // Fetch the ad accounts for this token
    const adsRes = await fetch(
      `https://graph.facebook.com/v19.0/me/adaccounts?fields=id,name,account_id&access_token=${access_token}`,
    );
    const adsData = await adsRes.json() as { data?: Array<{ id: string; name: string; account_id: string }> };
    const adAccounts = adsData.data ?? [];

    const workspaceId = cmd.state;

    // Ensure workspace exists
    const workspace = await this.prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: { id: true, settings: true },
    });
    if (!workspace) throw new NotFoundError(`Workspace '${workspaceId}' not found`);

    // Store token + ad accounts in workspace settings
    const existing = (workspace.settings ?? {}) as Record<string, unknown>;
    await this.prisma.workspace.update({
      where: { id: workspaceId },
      data: {
        settings: {
          ...existing,
          metaAccessToken: access_token,
          metaAdAccounts: adAccounts,
          metaConnectedAt: new Date().toISOString(),
        },
      },
    });

    return { workspaceId };
  }
}
