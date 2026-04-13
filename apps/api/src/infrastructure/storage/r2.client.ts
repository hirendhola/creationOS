import { S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import {
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import type { Env } from "@repo/config";

/**
 * Cloudflare R2 client adapter.
 * R2 is S3-compatible, so we use the AWS SDK with a custom endpoint.
 *
 * Storage prefixes (from spec §5.4):
 *   videos/raw/{videoId}              — Private, signed URLs 2h
 *   videos/exports/{exportJobId}      — Private, signed URLs 24h
 *   videos/batch-zips/{batchJobId}    — Private, signed URLs 24h
 *   brand-kit/{workspaceId}/logos/    — Private, signed URLs 7d
 *   actors/{actorId}/preview          — Public CDN (no auth)
 *   editor/audio/{videoId}            — Private, deleted after captions
 */
export class R2StorageClient {
  private readonly s3: S3Client;
  private readonly bucket: string;
  private readonly publicUrl?: string;

  constructor(env: Pick<Env, "R2_ACCOUNT_ID" | "R2_ACCESS_KEY_ID" | "R2_SECRET_ACCESS_KEY" | "R2_BUCKET_NAME" | "R2_PUBLIC_URL">) {
    this.bucket = env.R2_BUCKET_NAME;
    this.publicUrl = env.R2_PUBLIC_URL;

    this.s3 = new S3Client({
      region: "auto",
      endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: env.R2_ACCESS_KEY_ID,
        secretAccessKey: env.R2_SECRET_ACCESS_KEY,
      },
    });
  }

  /** Upload a buffer to R2 at the given key. */
  async upload(key: string, body: Buffer, contentType: string): Promise<void> {
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      })
    );
  }

  /** Generate a pre-signed download URL for a private object. */
  async getSignedUrl(key: string, expiresInSeconds: number): Promise<string> {
    const command = new GetObjectCommand({ Bucket: this.bucket, Key: key });
    return getSignedUrl(this.s3, command, { expiresIn: expiresInSeconds });
  }

  /** Generate a pre-signed upload (PUT) URL for direct browser-to-R2 uploads. */
  async getUploadSignedUrl(key: string, contentType: string, expiresIn = 300): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: contentType,
    });
    return getSignedUrl(this.s3, command, { expiresIn });
  }

  /** Delete an object from R2. */
  async delete(key: string): Promise<void> {
    await this.s3.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key })
    );
  }

  /** Returns a public CDN URL for publicly-readable objects (actor previews). */
  getPublicUrl(key: string): string {
    if (!this.publicUrl) {
      throw new Error("R2_PUBLIC_URL is not configured. Cannot generate public URLs.");
    }
    return `${this.publicUrl}/${key}`;
  }

  // ── Key builders ───────────────────────────────────────────────────────────

  static keys = {
    rawVideo: (videoId: string) => `videos/raw/${videoId}`,
    exportedVideo: (exportJobId: string) => `videos/exports/${exportJobId}`,
    batchZip: (batchJobId: string) => `videos/batch-zips/${batchJobId}`,
    brandKitLogo: (workspaceId: string, variant: string) =>
      `brand-kit/${workspaceId}/logos/${variant}`,
    actorPreview: (actorId: string) => `actors/${actorId}/preview`,
    editorAudio: (videoId: string) => `editor/audio/${videoId}`,
  };
}
