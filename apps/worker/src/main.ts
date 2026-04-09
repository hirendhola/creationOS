import "reflect-metadata";
import { createWorkerContainer } from "./container.js";
import { createLogger } from "@repo/logger";
import { env } from "@repo/config";
import { startProcessors } from "./processors/index.js";

const logger = createLogger({ name: "worker" });

logger.info("⚙️  CreationOS Worker starting...");

const container = createWorkerContainer(env, logger);

startProcessors(container, env, logger);

logger.info("✅  All processors registered and listening.");
