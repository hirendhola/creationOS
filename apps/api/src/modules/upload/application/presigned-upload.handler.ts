import { injectable, inject } from "tsyringe";
import { TOKENS } from "../../../shared/tokens.js";
import { R2StorageClient } from "../../../infrastructure/storage/r2.client.js";
import { randomUUID } from "crypto";

// ─── Types ────────────────────────────────────────────────────────────────────

export type UploadFolder = "logos" | "avatars" | "voices";

export interface GetPresignedUploadUrlCommand {
  workspaceId: string;
  filename: string;
  contentType: string;
  folder: UploadFolder;
}

export interface PresignedUploadResult {
  uploadUrl: string;
  publicUrl: string;
  key: string;
}

// ─── Handler ──────────────────────────────────────────────────────────────────

/**
 * Generates a pre-signed S3/R2 PUT URL so the frontend can upload directly
 * to object storage without the file travelling through the API server.
 *
 * The key structure:
 *   logos/{workspaceId}/{uuid}.{ext}
 *   avatars/{workspaceId}/{uuid}.{ext}
 *   voices/{workspaceId}/{uuid}.{ext}
 */
@injectable()
export class GetPresignedUploadUrlHandler {
  constructor(
    @inject(TOKENS.R2Client) private readonly r2: R2StorageClient,
  ) {}

  async execute(cmd: GetPresignedUploadUrlCommand): Promise<PresignedUploadResult> {
    const ext = cmd.filename.split(".").pop() ?? "bin";
    const uuid = randomUUID();
    const key = `${cmd.folder}/${cmd.workspaceId}/${uuid}.${ext}`;

    // We need a raw signed PUT URL — R2Client only has getSignedUrl (GET).
    // Access the underlying S3Client through the R2Client's internals.
    // The R2Client exposes a static known environment — we call it directly.
    const uploadUrl = await (this.r2 as unknown as {
      getUploadSignedUrl(key: string, contentType: string, expiresIn: number): Promise<string>
    }).getUploadSignedUrl(key, cmd.contentType, 300);

    const publicUrl = this.r2.getPublicUrl(key);

    return { uploadUrl, publicUrl, key };
  }
}
