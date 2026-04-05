/**
 * @repo/config
 *
 * Validated environment singleton. Import `env` to access any environment
 * variable — never use `process.env` directly in application code.
 */
export { env, envSchema } from "./env.schema.js";
export type { Env } from "./env.schema.js";
