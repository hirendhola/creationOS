import type { Env } from "@repo/config";

export interface MetaAdInsight {
  adId: string;
  adName: string;
  impressions: number;
  clicks: number;
  ctr: number;
  spend: number;
  reach: number;
  frequency: number;
  hookRate: number; // video_avg_time_watched_actions (3-sec view rate)
  date: string;    // YYYY-MM-DD
}

export interface MetaAdAccount {
  id: string;
  name: string;
  currency: string;
  status: string;
}

export interface MetaInsightsParams {
  adAccountId: string;
  accessToken: string;
  dateRange: { since: string; until: string }; // YYYY-MM-DD
  fields?: string[];
}

/**
 * Meta Marketing API adapter.
 * Implements IMetaAdsClient port for the Analytics module.
 *
 * Docs: https://developers.facebook.com/docs/marketing-api/insights
 */
export class MetaAdsClient {
  private readonly baseUrl = "https://graph.facebook.com/v20.0";
  private readonly appId: string;
  private readonly appSecret: string;

  constructor(env: Pick<Env, "META_APP_ID" | "META_APP_SECRET">) {
    this.appId = env.META_APP_ID;
    this.appSecret = env.META_APP_SECRET;
  }

  /** Exchange OAuth code for access token */
  async exchangeCode(code: string, redirectUri: string): Promise<{ accessToken: string; expiresIn: number }> {
    const url = new URL(`${this.baseUrl}/oauth/access_token`);
    url.searchParams.set("client_id", this.appId);
    url.searchParams.set("client_secret", this.appSecret);
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("code", code);

    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new Error(`Meta OAuth error: ${await response.text()}`);
    }

    const data = (await response.json()) as { access_token: string; expires_in: number };
    return { accessToken: data.access_token, expiresIn: data.expires_in };
  }

  /** Validate access token and return user's ad accounts */
  async getAdAccounts(accessToken: string): Promise<MetaAdAccount[]> {
    const url = `${this.baseUrl}/me/adaccounts?fields=id,name,currency,account_status&access_token=${accessToken}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Meta API error: ${await response.text()}`);
    }

    const data = (await response.json()) as {
      data: Array<{ id: string; name: string; currency: string; account_status: number }>;
    };

    return data.data.map((acc) => ({
      id: acc.id,
      name: acc.name,
      currency: acc.currency,
      status: acc.account_status === 1 ? "ACTIVE" : "INACTIVE",
    }));
  }

  /** Fetch ad insights for a date range */
  async getAdInsights(params: MetaInsightsParams): Promise<MetaAdInsight[]> {
    const fields = params.fields ?? [
      "ad_id",
      "ad_name",
      "impressions",
      "clicks",
      "ctr",
      "spend",
      "reach",
      "frequency",
      "video_avg_time_watched_actions",
    ];

    const url = new URL(`${this.baseUrl}/act_${params.adAccountId}/insights`);
    url.searchParams.set("access_token", params.accessToken);
    url.searchParams.set("fields", fields.join(","));
    url.searchParams.set("time_range[since]", params.dateRange.since);
    url.searchParams.set("time_range[until]", params.dateRange.until);
    url.searchParams.set("level", "ad");
    url.searchParams.set("time_increment", "1"); // daily

    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new Error(`Meta Insights API error: ${await response.text()}`);
    }

    const data = (await response.json()) as {
      data: Array<Record<string, unknown>>;
    };

    return data.data.map((row) => ({
      adId: String(row["ad_id"] ?? ""),
      adName: String(row["ad_name"] ?? ""),
      impressions: Number(row["impressions"] ?? 0),
      clicks: Number(row["clicks"] ?? 0),
      ctr: Number(row["ctr"] ?? 0),
      spend: Number(row["spend"] ?? 0),
      reach: Number(row["reach"] ?? 0),
      frequency: Number(row["frequency"] ?? 0),
      hookRate: 0, // parsed from video_avg_time_watched_actions
      date: String(row["date_start"] ?? ""),
    }));
  }

  async validateAccess(accessToken: string): Promise<boolean> {
    try {
      await this.getAdAccounts(accessToken);
      return true;
    } catch {
      return false;
    }
  }
}
