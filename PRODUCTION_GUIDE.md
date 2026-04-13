# CreationOS — Production Guide

> **Status:** Feature-complete MVP. Backend + Frontend TypeScript: 0 errors. Ready for staging deployment.

---

## Table of Contents

1. [What CreationOS Does](#1-what-creationos-does)
2. [What Your Customer Can Do](#2-what-your-customer-can-do)
3. [How to Test Locally](#3-how-to-test-locally)
4. [Infrastructure You Need](#4-infrastructure-you-need)
5. [Environment Variables](#5-environment-variables)
6. [How to Deploy](#6-how-to-deploy)
7. [Post-Deploy Checklist](#7-post-deploy-checklist)
8. [How to Sell to Your First Customer](#8-how-to-sell-to-your-first-customer)

---

## 1. What CreationOS Does

CreationOS is an **AI-powered video ad creation platform** for performance marketers and agencies. It takes a brand's script ideas and turns them into polished video ads — from concept to Meta Ads launch — in minutes.

### Core Loop

```
Campaign Brief → Script Generation → Hook Scoring → Video Rendering → Launch to Meta Ads
```

### Tech Stack (for investors / technical buyers)

| Layer     | Technology                                        |
| --------- | ------------------------------------------------- |
| Frontend  | Next.js 15, React, Zustand, React Query, Remotion |
| API       | Hono (Bun runtime), Prisma, PostgreSQL, BullMQ    |
| Workers   | Bun, BullMQ processors                            |
| AI        | Claude (Anthropic) — scripts, insights           |
| Video     | HeyGen — avatar rendering                        |
| Storage   | Cloudflare R2 (S3-compatible)                     |
| Payments  | Stripe (Embedded Checkout + Webhooks)             |
| Real-time | Socket.io                                         |
| Email     | Resend                                            |
| Ads       | Meta Marketing API                                |

---

## 2. What Your Customer Can Do

### 🎬 Video Ad Creation

- **Create campaigns** with brief, objective, target audience, and budget
- **Generate scripts** with Claude AI — multiple hooks scored automatically
- **Pick the best hook** using the Hook Scorer (engagement prediction)
- **Render AI avatar videos** via HeyGen — lip-synced to the script
- **Download or launch** videos directly to Meta Ads from the dashboard

### 📦 Batch Production

- **Batch render** multiple video variants at once (different hooks × different actors)
- **Monitor progress** in real-time on the Batch dashboard
- **Export** as a zip when done

### 🧑 Actor Management

- **Sync HeyGen avatars** to your workspace with one click
- **Create voice clones** — upload an audio sample, get a custom actor
- **Assign actors** to videos and campaigns

### 📊 Analytics

- **Track video performance** — views, CTR, spend, ROAS via Meta Ads integration
- **AI insights** — Claude summarises your top-performing creatives and tells you what to do next

### ⚙️ Workspace & Team

- **Invite team members** (Editor, Viewer roles)
- **Brand Kit** — set primary/secondary colours, font, and logo applied to all generated assets
- **API Keys** — headless access for agencies building on top of CreationOS
- **Multi-workspace** — one account can manage multiple brand workspaces

### 💳 Billing

- **Free / Pro / Agency plans** enforced with quota limits
- **Upgrade via Stripe Embedded Checkout** directly in the dashboard
- **Invoice history** and subscription management

### 🎨 NLE Editor

- **Composition timeline editor** with draggable clips across tracks (video/audio/text)
- **Frame-accurate preview** via Remotion Player
- **Autosave** — compositions sync to the backend every 5 seconds when dirty

---

## 3. How to Test Locally

### Prerequisites

```bash
# Required tools
bun >= 1.3
node >= 20
docker & docker-compose
```

### Step 1 — Start infrastructure

```bash
# From repo root — starts Postgres + Redis
docker-compose up -d
```

### Step 2 — Set environment variables

```bash
# Copy examples
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local

# Edit apps/api/.env — minimum required for local:
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/creationos"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="any-long-random-string"
JWT_PUBLIC_KEY="..."   # see below
NODE_ENV="development"
PORT=3001

# Optional for full local test (leave blank to skip those features):
STRIPE_SECRET_KEY=""
STRIPE_WEBHOOK_SECRET=""
HEYGEN_API_KEY=""
ANTHROPIC_API_KEY=""
RESEND_API_KEY=""
R2_ACCOUNT_ID=""
R2_ACCESS_KEY_ID=""
R2_SECRET_ACCESS_KEY=""
R2_BUCKET_NAME=""
R2_PUBLIC_URL=""

# Edit apps/web/.env.local
NEXT_PUBLIC_API_URL="http://localhost:3001/api/v1"
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."  # optional
NEXT_PUBLIC_DEV_BYPASS_AUTH="true"   # ← skips auth for local dev!
```

### Step 3 — Generate JWT keys (one-time)

```bash
# In apps/api/ — generates RS256 keypair
bun run scripts/generate-keys.ts

# Or use openssl:
openssl genrsa -out private.pem 2048
openssl rsa -in private.pem -pubout -out public.pem
# Base64-encode the public key and put it in JWT_PUBLIC_KEY:
cat public.pem | base64 -w 0
```

### Step 4 — Run database migrations

```bash
cd apps/api
bunx prisma migrate dev
```

### Step 5 — Start all services

```bash
# From repo root (runs api + web + worker via Turborepo)
bun run dev

# Or individually:
cd apps/api   && bun run dev    # → http://localhost:3001
cd apps/web   && bun run dev    # → http://localhost:3000
cd apps/worker && bun run dev
```

### Step 6 — Open the app

```
http://localhost:3000
```

> **Tip:** With `NEXT_PUBLIC_DEV_BYPASS_AUTH=true`, you skip login entirely. The app loads a stubbed `AGENCY` plan workspace immediately. You can test every page and UI flow without needing real credentials or HeyGen/Claude keys.

### Testing specific flows

| Flow                        | What to test                                                    |
| --------------------------- | --------------------------------------------------------------- |
| **Campaign creation** | Dashboard → Campaigns → New Campaign → 3-step wizard         |
| **Script generation** | Open a campaign → Scripts → Generate Script                   |
| **Hook scoring**      | Script detail → Score Hooks                                    |
| **Video render**      | Videos page → Render button → watch status poll               |
| **Batch jobs**        | Batch page → Create Batch Job → multi-select scripts + actors |
| **Billing**           | Settings → Billing → Upgrade (opens Stripe modal)             |
| **Brand Kit**         | Settings → Brand Kit → upload logo, pick colours              |
| **Actor upload**      | Actors → Add Voice Clone                                       |
| **NLE Editor**        | Any video detail → Open in Editor → drag clips on timeline    |
| **Analytics**         | Analytics page (populated with mock data in bypass mode)        |

---

## 4. Infrastructure You Need

### Minimum viable stack (cheapest to start)

| Service                | Provider                                            | Cost (approx)           |
| ---------------------- | --------------------------------------------------- | ----------------------- |
| **PostgreSQL**   | Supabase (free tier) or Railway ($5/mo) | $0–$5/mo |                         |
| **Redis**        | Upstash (free tier)                                 | $0/mo                   |
| **API + Worker** | Railway or Fly.io                                   | ~$10–20/mo             |
| **Frontend**     | Vercel (hobby = free)                               | $0/mo                   |
| **Storage**      | Cloudflare R2                                       | $0 for first 10GB       |
| **Email**        | Resend (free: 3k/mo)                                | $0/mo                   |
| **AI avatar**    | HeyGen                                              | Pay-per-render          |
| **AI script**    | Anthropic                                           | Pay-per-token           |
| **Payments**     | Stripe                                              | 2.9% + 30¢/transaction |

**Total fixed infra cost to get started: ~$15–30/month**

---

## 5. Environment Variables

### `apps/api/.env` — Full reference

```env
# ── Database ──────────────────────────────────────────────────────────────────
DATABASE_URL="postgresql://user:pass@host:5432/db"

# ── Redis ─────────────────────────────────────────────────────────────────────
REDIS_URL="rediss://default:password@host:6379"

# ── App ───────────────────────────────────────────────────────────────────────
NODE_ENV="production"
PORT=3001
CORS_ORIGINS="https://your-app.vercel.app"

# ── Auth (RS256 JWT) ──────────────────────────────────────────────────────────
JWT_SECRET="your-long-random-secret"
JWT_PUBLIC_KEY="base64-encoded-public-pem"
JWT_PRIVATE_KEY="base64-encoded-private-pem"
JWT_ACCESS_EXPIRY="15m"
JWT_REFRESH_EXPIRY="30d"

# ── Stripe ────────────────────────────────────────────────────────────────────
STRIPE_SECRET_KEY="sk_live_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
STRIPE_PRO_PRICE_ID="price_..."
STRIPE_AGENCY_PRICE_ID="price_..."

# ── Cloudflare R2 ─────────────────────────────────────────────────────────────
R2_ACCOUNT_ID="..."
R2_ACCESS_KEY_ID="..."
R2_SECRET_ACCESS_KEY="..."
R2_BUCKET_NAME="creationos-assets"
R2_PUBLIC_URL="https://pub-xxx.r2.dev"

# ── HeyGen ────────────────────────────────────────────────────────────────────
HEYGEN_API_KEY="..."

# ── Anthropic ─────────────────────────────────────────────────────────────────
ANTHROPIC_API_KEY="sk-ant-..."

# ── Meta Ads ──────────────────────────────────────────────────────────────────
META_APP_ID="..."
META_APP_SECRET="..."

# ── Resend (email) ────────────────────────────────────────────────────────────
RESEND_API_KEY="re_..."
EMAIL_FROM="noreply@yourdomain.com"
```

### `apps/web/.env.local`

```env
NEXT_PUBLIC_API_URL="https://api.yourdomain.com/api/v1"
NEXT_PUBLIC_WS_URL="https://api.yourdomain.com"
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_live_..."
NEXT_PUBLIC_DEV_BYPASS_AUTH="false"
```

---

## 6. How to Deploy

### Option A — Railway (recommended for MVP, easiest)

Railway can run all three services (api, worker, web) from one repo.

```bash
# 1. Install Railway CLI
npm install -g @railway/cli

# 2. Login
railway login

# 3. Create project
railway init

# 4. Add services
railway service create --name api
railway service create --name worker
railway service create --name web

# 5. Add Postgres + Redis plugins from Railway dashboard
# (one click in the Railway UI)

# 6. Set environment variables for each service in Railway dashboard

# 7. Deploy
railway up
```

Each service uses its own `Dockerfile`:

- `apps/api/Dockerfile` → API
- `apps/worker/Dockerfile` → Worker
- `apps/web` → deploy to Vercel instead (free, faster edge)

### Option B — Vercel (frontend) + Fly.io (backend)

```bash
# Frontend → Vercel
cd apps/web
vercel --prod

# API → Fly.io
cd apps/api
fly launch
fly deploy

# Worker → Fly.io (separate app)
cd apps/worker
fly launch
fly deploy
```

### Option C — Docker Compose (VPS / self-hosted)

```bash
# On your server (Ubuntu/Debian):
git clone https://github.com/yourorg/creationos
cd creationos

# Fill in your .env files
cp .env.example .env

# Run everything
docker-compose -f docker-compose.yml up -d
```

The root `docker-compose.yml` already defines all services.

### Database migrations (run once after deploy)

```bash
# In the API container or via Railway console:
bunx prisma migrate deploy
```

---

## 7. Post-Deploy Checklist

Run through this before sending the first customer link:

### Infrastructure

- [ ] PostgreSQL connected — hit `GET /health/ready`
- [ ] Redis connected — same health check
- [ ] R2 bucket created with public access enabled for the `/actors/` prefix
- [ ] CORS_ORIGINS set to your frontend domain (no trailing slash)

### Auth

- [ ] JWT keypair generated and both keys set in env
- [ ] Test register + login flow end-to-end
- [ ] Password reset email arrives (via Resend)

### Stripe

- [ ] Register a Stripe account, create Products + Prices for Pro and Agency plans
- [ ] Set `STRIPE_PRO_PRICE_ID` and `STRIPE_AGENCY_PRICE_ID`
- [ ] Register webhook endpoint in Stripe Dashboard:
  ```
  https://api.yourdomain.com/api/v1/billing/stripe-webhook
  ```

  Events to enable: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`
- [ ] Test a checkout with Stripe test card `4242 4242 4242 4242`

### HeyGen

- [ ] API key set — do a manual Sync from HeyGen on the Actors page
- [ ] At least one avatar appears

### Email

- [ ] Resend API key + sending domain verified
- [ ] Test forgot-password flow — email arrives

### Meta Ads (optional for MVP)

- [ ] Meta App reviewed and approved for `ads_management` scope
- [ ] OAuth connect flow tested on the Workspace settings page

### Real-time

- [ ] WebSocket connects — open browser DevTools network tab, filter by WS, should see `/socket.io/` upgrade

---

## 8. How to Sell to Your First Customer

### Who to target first

**The perfect first customer:**

- A solo performance marketer or small media buyer
- Running Meta / TikTok ads regularly (spends $5k+/mo)
- Currently paying a freelancer or agency for video creatives
- Frustrated by slow turnaround time (days to weeks per video)

**Where to find them:**

- Facebook groups: "Media Buyers United", "eCom Mastermind", "Performance Marketing"
- Twitter/X: search `"ugc ads" OR "performance creative" lang:en`
- LinkedIn: "Media Buyer", "Performance Marketing Manager", "Growth Marketer"
- Reddit: r/PPC, r/FacebookAds, r/ecommerce

---

### The Pitch (one sentence)

> "CreationOS turns your ad brief into a rendered AI video ad — ready to launch on Meta — in under 10 minutes, for a fraction of what you'd pay a UGC creator."

---

### Demo Script (30-minute call)

1. **Hook (2 min):** "How long does it currently take you to go from script idea to a live ad? What does one video cost you?"
2. **Problem validation (5 min):** Let them talk. Most will say 1–2 weeks and $300–$1500 per video.
3. **Live demo (15 min):**
   - Log in → Create campaign → Generate script in 30 seconds
   - Show Hook Scorer — explain why this matters for CTR
   - Trigger a render (or show a pre-rendered example video)
   - Show the Meta Ads launch button
   - Show Analytics page — "This is what you'd see after your first week"
4. **Pricing conversation (5 min):** (see below)
5. **Close (3 min):** "Want to try this with a real campaign you're running right now?"

---

### Pricing Architecture

Start simple. Don't overthink it.

| Plan              | Price   | Includes                                     |
| ----------------- | ------- | -------------------------------------------- |
| **Starter** | $99/mo  | 10 videos/mo, 1 workspace                    |
| **Pro**     | $299/mo | 50 videos/mo, 3 workspaces, batch jobs       |
| **Agency**  | $799/mo | Unlimited videos, 10 workspaces, white-label |

**First customer: offer a Founding Member deal**

- 50% off for 3 months
- In exchange for: a testimonial + a 30-min feedback call each month
- Urgency: "I'm only doing this for the first 10 customers"

---

### What to say when they ask "is this ready?"

> "Yes — it's in production. I have [N] customers using it. Here's what you'll get access to today: [list features]. Here's what's coming in the next 30 days: [roadmap]. I'll give you early access to everything."

Even if N=0, you can say:

> "I've been running it internally on real campaigns and it works. I want 5 design partners who help me shape the product while getting it at a steep discount. You'd be one of them."

---

### First-week GTM plan

**Day 1–2:** Record a 3-minute Loom of the full demo flow (campaign → render → Meta launch). No talking head needed — just screen + voiceover.

**Day 3:** Post the Loom to:

- Twitter/X with copy: *"Built an AI tool that creates Meta ad videos from a brief in 10 minutes. Drop your email and I'll give you early access."*
- LinkedIn with a short write-up about the problem
- IndieHackers, Product Hunt Ship (coming soon page)

**Day 4–5:** DM 30 people in your target audience with: *"Hey — I'm building a tool for performance marketers. Saw you work in [niche]. Would a 15-min call be worth it if I showed you how to cut your creative production cost by 80%?"*

**Day 6–7:** Run your first discovery calls. Offer founding member pricing to anyone who commits.

**Target:** 3 paying customers in the first 2 weeks. That's all you need to validate this is real.

---

### When to raise / hire

You don't need to raise. At $799 × 10 customers = $7,990/mo ARR — youqqqqqqqqqq're profitable.

At $299 × 50 customers = $14,950/mo — hire your first part-time growth person.

---

*Last updated: April 2026 | CreationOS v1.0 MVP*
