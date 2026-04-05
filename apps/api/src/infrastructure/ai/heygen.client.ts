import type { Env } from "@repo/config";
import type { ExternalServiceError } from "@repo/errors";

export interface HeyGenVideoSubmitParams {
  scriptText: string;
  avatarId: string;
  voiceId: string;
  voiceSpeed?: number;
  backgroundUrl?: string;
  aspectRatio?: "16:9" | "9:16" | "1:1";
}

export interface HeyGenVideoStatus {
  state: "pending" | "processing" | "done" | "error" | "failed";
  videoUrl?: string;
  errorMessage?: string;
  progress?: number;
}

export interface HeyGenActor {
  id: string;
  name: string;
  gender: string;
  previewVideoUrl?: string;
  thumbnailUrl?: string;
}

/**
 * HeyGen API adapter.
 * Implements the raw HTTP calls to HeyGen's Video Generation API.
 * The IVideoGenerator port (in the Video module) wraps this client.
 *
 * Docs: https://docs.heygen.com/reference/video-generation
 */
export class HeyGenClient {
  private readonly baseUrl = "https://api.heygen.com";
  private readonly apiKey: string;

  constructor(env: Pick<Env, "HEYGEN_API_KEY">) {
    this.apiKey = env.HEYGEN_API_KEY;
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown
  ): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: {
        "X-Api-Key": this.apiKey,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(
        `HeyGen API error ${response.status}: ${text}`
      );
    }

    return response.json() as Promise<T>;
  }

  /** Submit a video generation job. Returns the provider job ID. */
  async submitVideo(params: HeyGenVideoSubmitParams): Promise<string> {
    const result = await this.request<{ data: { video_id: string } }>(
      "POST",
      "/v2/video/generate",
      {
        video_inputs: [
          {
            character: {
              type: "avatar",
              avatar_id: params.avatarId,
            },
            voice: {
              type: "text",
              input_text: params.scriptText,
              voice_id: params.voiceId,
              speed: params.voiceSpeed ?? 1.0,
            },
            background: params.backgroundUrl
              ? { type: "image", url: params.backgroundUrl }
              : { type: "color", value: "#FFFFFF" },
          },
        ],
        dimension: this.mapAspectRatio(params.aspectRatio ?? "9:16"),
      }
    );

    return result.data.video_id;
  }

  /** Poll job status. */
  async getVideoStatus(videoId: string): Promise<HeyGenVideoStatus> {
    const result = await this.request<{
      data: {
        status: string;
        video_url?: string;
        error?: string;
      };
    }>("GET", `/v1/video_status.get?video_id=${videoId}`);

    return {
      state: this.mapStatus(result.data.status),
      videoUrl: result.data.video_url,
      errorMessage: result.data.error,
    };
  }

  /** List available avatar actors. */
  async listAvatars(): Promise<HeyGenActor[]> {
    const result = await this.request<{
      data: { avatars: Array<{ avatar_id: string; avatar_name: string; preview_video_url?: string; preview_image_url?: string }> };
    }>("GET", "/v2/avatars");

    return result.data.avatars.map((a) => ({
      id: a.avatar_id,
      name: a.avatar_name,
      gender: "UNKNOWN",
      previewVideoUrl: a.preview_video_url,
      thumbnailUrl: a.preview_image_url,
    }));
  }

  private mapStatus(status: string): HeyGenVideoStatus["state"] {
    const map: Record<string, HeyGenVideoStatus["state"]> = {
      pending: "pending",
      processing: "processing",
      completed: "done",
      failed: "error",
      error: "error",
    };
    return map[status] ?? "pending";
  }

  private mapAspectRatio(ratio: string): { width: number; height: number } {
    const map: Record<string, { width: number; height: number }> = {
      "9:16": { width: 720, height: 1280 },
      "1:1": { width: 720, height: 720 },
      "16:9": { width: 1280, height: 720 },
    };
    return map[ratio] ?? { width: 720, height: 1280 };
  }
}
