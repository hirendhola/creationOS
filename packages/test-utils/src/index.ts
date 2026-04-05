/**
 * @repo/test-utils
 *
 * Shared test infrastructure for Performance Creative OS.
 *
 * - MockEventBus: IEventBus test double that stores published events
 * - Factory functions: buildUser(), buildWorkspace(), buildCampaign(),
 *   buildScript(), buildVideo() — sensible defaults with partial overrides
 * - uuid(): deterministic sequential ID generator (avoids randomness in tests)
 */
export { MockEventBus } from "./mock-event-bus.js";
export {
  uuid,
  buildUser,
  buildWorkspace,
  buildWorkspaceMember,
  buildCampaign,
  buildScript,
  buildVideo,
} from "./factories.js";
export type {
  TestUser,
  TestWorkspace,
  TestWorkspaceMember,
  TestCampaign,
  TestScript,
  TestVideo,
} from "./factories.js";
