# CreationOS Development Changelog

All notable changes to the CreationOS platform will be documented in this log.

## [Unreleased] - Ongoing (Frontend Implementation Phase)

### Added (Planned / In Progress)
- [ ] Shadcn UI components setup in `@workspace/ui`
- [ ] Frontend page routing architecture
- [ ] Core layouts (Sidebar navigation, Workspace toggler)

## [2026-04-10] - Backend Hardening & Finalization

### Fixed & Resolved
- Fixed unhandled Prisma/Redis double connection lifecycle in container initialization.
- Resolved server crashes by converting `authMiddleware` logger dependency to optional and exporting `createAuth()` macro.
- Standardized BullMQ queue names to eliminate mismatch typos between `apps/api` and `apps/worker` via `@repo/events`.
- Fixed missing `pino-pretty` dependencies causing the worker development server to crash on boot.
- Fixed strictly-typed TypeScript linting errors across `api` test suites. 46 tests now successfully pass.

### Added (Security & Backend Scaling)
- Added `quotaGuard()` middleware to `POST /videos/:id/generate` and `POST /batch` to enforce credit limits.
- Validated atomic increment of `VideoCredit.usedCredits` inside `GenerateVideoHandler` during AI video triggering.
- Drafted Meta Ads OAuth integration layout inside the `workspace` module (`buildMetaAuthUrl`, `MetaOAuthCallbackHandler`).
- Implemented global `.dockerignore` to secure Docker container builds.
- Refactored `CreateBatchJobHandler` to iterate arrays safely, enqueueing isolated `video-generation` BullMQ jobs for concurrent execution.
- Configured secure server HTTP headers and global `128KB` JSON body limits.
- Built explicit Plan Guarding middleware (`planGuard`) to block FREE users from using `batchMode` routing endpoints.
