import { describe, it, expect, mock, beforeEach } from "bun:test";
import "reflect-metadata";
import { container } from "tsyringe";
import { TOKENS } from "../../../../../shared/tokens.js";
import { VideoStatus, AspectRatio } from "@repo/types";
import { MockEventBus } from "@repo/test-utils";
import { GenerateVideoHandler } from "../video.handlers.js";

// ── Shared fixtures ───────────────────────────────────────────────────────────

const workspaceId = "ws-test";
const videoId = "video-test";

const fakeVideo = {
  id: videoId, workspaceId, actorId: "actor-1", scriptId: "script-1",
  status: VideoStatus.DRAFT, aspectRatio: AspectRatio.NINE_SIXTEEN,
  heygenTaskId: null, errorMessage: null,
};

const fakeActor = { id: "actor-1", providerId: "heygen-actor-001" };
const fakeScript = { id: "script-1", body: "Hello, world!" };

function makeMocks(overrides: { generatorFails?: boolean; wrongWorkspace?: boolean } = {}) {
  const video = overrides.wrongWorkspace ? { ...fakeVideo, workspaceId: "ws-other" } : fakeVideo;
  const videoRepo = {
    findById: mock(async () => video),
    update: mock(async (_: string, data: unknown) => ({ ...video, ...data as object })),
  };
  const actorRepo = { findById: mock(async () => fakeActor) };
  const scriptRepo = { findById: mock(async () => fakeScript) };
  const generator = {
    generateAvatar: overrides.generatorFails
      ? mock(async () => { throw new Error("HeyGen API down"); })
      : mock(async () => ({ jobId: "heygen-job-xyz" })),
  };
  const eventBus = new MockEventBus();
  const upsertMock = mock(async () => ({ usedCredits: 1 }));
  const prisma = { videoCredit: { upsert: upsertMock } };

  container.registerInstance(TOKENS.VideoRepository, videoRepo);
  container.registerInstance(TOKENS.ActorRepository, actorRepo);
  container.registerInstance(TOKENS.ScriptRepository, scriptRepo);
  container.registerInstance(TOKENS.VideoGenerator, generator);
  container.registerInstance(TOKENS.EventBus, eventBus);
  container.registerInstance(TOKENS.PrismaClient, prisma);

  return { videoRepo, actorRepo, scriptRepo, generator, eventBus, prisma, upsertMock };
}

describe("GenerateVideoHandler — credit deduction (B2)", () => {
  beforeEach(() => container.clearInstances());

  it("increments VideoCredit.usedCredits after successful generation", async () => {
    const { upsertMock } = makeMocks();
    const handler = container.resolve(GenerateVideoHandler);
    await handler.execute({ videoId, workspaceId });

    expect(upsertMock).toHaveBeenCalledTimes(1);
    const call = (upsertMock.mock.calls[0] as unknown[])[0] as {
      update: { usedCredits: { increment: number } };
    };
    expect(call.update.usedCredits.increment).toBe(1);
  });

  it("does NOT increment credit when generator throws", async () => {
    const { upsertMock } = makeMocks({ generatorFails: true });
    const handler = container.resolve(GenerateVideoHandler);
    await expect(handler.execute({ videoId, workspaceId })).rejects.toThrow();
    expect(upsertMock).not.toHaveBeenCalled();
  });

  it("throws VideoNotFoundError when video belongs to different workspace", async () => {
    makeMocks({ wrongWorkspace: true });
    const handler = container.resolve(GenerateVideoHandler);
    await expect(handler.execute({ videoId, workspaceId: "ws-attacker" })).rejects.toThrow();
  });

  it("sets video status to QUEUED after successful generation", async () => {
    const { videoRepo } = makeMocks();
    const handler = container.resolve(GenerateVideoHandler);
    await handler.execute({ videoId, workspaceId });

    const updateCall = (videoRepo.update as ReturnType<typeof mock>).mock.calls[0] as [string, { status: string }];
    expect(updateCall[1].status).toBe(VideoStatus.QUEUED);
  });

  it("emits VideoGenerationQueuedEvent on success", async () => {
    const { eventBus } = makeMocks();
    const handler = container.resolve(GenerateVideoHandler);
    await handler.execute({ videoId, workspaceId });
    expect(eventBus.published.length).toBeGreaterThan(0);
    expect(eventBus.published[0]!.eventType).toContain("VideoGeneration");
  });
});
