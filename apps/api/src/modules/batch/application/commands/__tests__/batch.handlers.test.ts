import { describe, it, expect, mock, beforeEach } from "bun:test";
import "reflect-metadata";
import { container } from "tsyringe";
import { CreateBatchJobHandler } from "../batch.handlers.js";
import { BatchItemLimitExceededError } from "../../../domain/batch.errors.js";
import { TOKENS } from "../../../../../shared/tokens.js";

// ── Mocks ─────────────────────────────────────────────────────────────────────

function makePrisma(batchJobResult: unknown) {
  return {
    batchJob: {
      create: mock(async () => batchJobResult),
    },
    video: {
      createMany: mock(async () => ({})),
    },
    batchItem: {
      update: mock(async () => ({})),
    },
  };
}

function makeQueue() {
  return { addBulk: mock(async () => []) };
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("CreateBatchJobHandler", () => {
  beforeEach(() => container.clearInstances());

  it("throws BatchItemLimitExceededError when > 500 items", async () => {
    const prisma = makePrisma(null);
    const queue = makeQueue();
    container.registerInstance(TOKENS.PrismaClient, prisma);
    container.registerInstance(TOKENS.VideoGenerationQueue, queue);

    const handler = container.resolve(CreateBatchJobHandler);
    const items = Array.from({ length: 501 }, (_, i) => ({
      actorId: `actor-${i}`,
      scriptData: { scriptId: "script-1" },
    }));

    await expect(handler.execute({
      workspaceId: "ws-1",
      campaignId: "camp-1",
      name: "Test Batch",
      createdBy: "user-1",
      items,
    })).rejects.toBeInstanceOf(BatchItemLimitExceededError);

    expect(prisma.batchJob.create).not.toHaveBeenCalled();
  });

  it("enqueues exactly N jobs for N items", async () => {
    const fakeItems = [
      { id: "item-1", actorId: "actor-1" },
      { id: "item-2", actorId: "actor-2" },
      { id: "item-3", actorId: "actor-3" },
    ];
    const fakeJob = { id: "batch-1", name: "Test", batchItems: fakeItems };
    const prisma = makePrisma(fakeJob);
    const queue = makeQueue();
    container.registerInstance(TOKENS.PrismaClient, prisma);
    container.registerInstance(TOKENS.VideoGenerationQueue, queue);

    const handler = container.resolve(CreateBatchJobHandler);
    await handler.execute({
      workspaceId: "ws-1",
      campaignId: "camp-1",
      name: "Test Batch",
      createdBy: "user-1",
      items: fakeItems.map((i) => ({ actorId: i.actorId, scriptData: { scriptId: "s-1" } })),
    });

    expect(queue.addBulk).toHaveBeenCalledTimes(1);
    const calls = (queue.addBulk as ReturnType<typeof mock>).mock.calls;
    expect((calls[0]![0] as unknown[]).length).toBe(3);
  });

  it("creates Video records (1 per item) before enqueuing", async () => {
    const fakeItems = [{ id: "item-1", actorId: "actor-1" }];
    const fakeJob = { id: "batch-1", name: "Test", batchItems: fakeItems };
    const prisma = makePrisma(fakeJob);
    const queue = makeQueue();
    container.registerInstance(TOKENS.PrismaClient, prisma);
    container.registerInstance(TOKENS.VideoGenerationQueue, queue);

    const handler = container.resolve(CreateBatchJobHandler);
    await handler.execute({
      workspaceId: "ws-1",
      campaignId: "camp-1",
      name: "Test Batch",
      createdBy: "user-1",
      items: [{ actorId: "actor-1", scriptData: { scriptId: "s-1" } }],
    });

    expect(prisma.video.createMany).toHaveBeenCalledTimes(1);
  });
});
