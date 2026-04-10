import { describe, it, expect } from "bun:test";
import { QUEUE_NAMES } from "@repo/events";

/**
 * Queue name contract tests.
 *
 * These ensure the canonical queue names in @repo/events match what
 * both the API producers and Worker consumers use.
 * A name change here means a breaking change — tests catch it immediately.
 */
describe("QUEUE_NAMES contract", () => {
  it("has all 7 required queue names", () => {
    expect(Object.keys(QUEUE_NAMES)).toHaveLength(7);
  });

  it("video-generation name is stable", () => {
    expect(QUEUE_NAMES.VIDEO_GENERATION).toBe("video-generation");
  });

  it("export-render name is stable", () => {
    expect(QUEUE_NAMES.EXPORT_RENDER).toBe("export-render");
  });

  it("caption-generation name is stable", () => {
    expect(QUEUE_NAMES.CAPTION_GENERATION).toBe("caption-generation");
  });

  it("meta-sync name is stable", () => {
    expect(QUEUE_NAMES.META_SYNC).toBe("meta-sync");
  });

  it("actor-catalog-sync name is stable", () => {
    expect(QUEUE_NAMES.ACTOR_CATALOG_SYNC).toBe("actor-catalog-sync");
  });

  it("batch-export-zip name is stable", () => {
    expect(QUEUE_NAMES.BATCH_EXPORT_ZIP).toBe("batch-export-zip");
  });

  it("email name is stable", () => {
    expect(QUEUE_NAMES.EMAIL).toBe("email");
  });

  it("all values are non-empty strings", () => {
    for (const name of Object.values(QUEUE_NAMES)) {
      expect(typeof name).toBe("string");
      expect(name.length).toBeGreaterThan(0);
    }
  });

  it("no duplicate queue names", () => {
    const values = Object.values(QUEUE_NAMES);
    const unique = new Set(values);
    expect(unique.size).toBe(values.length);
  });
});
