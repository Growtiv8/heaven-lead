# Heaven Lead MVP — Complete Developer Guide

## 📋 What's Been Built

### Infrastructure Tier ✓ Complete

```
✓ Prisma Data Model (8 models)        src/types/rules.ts
✓ Rules Engine (Traffic-Light)         src/lib/rules.ts
✓ Core API Endpoints (6 routes)        src/app/api/*
✓ Library Utilities (4 stubs)          src/lib/*.ts
✓ Test Suite (20+ fixtures)            src/lib/rules.test.ts
✓ Component Stubs (2)                  src/components/
✓ Environment Configuration            .env, .env.local
✓ Database Schema → PostgreSQL          prisma/schema.prisma
✓ Full Documentation                   docs/, QUICKSTART.md, etc.
```

### What You Can Do Now

1. **Run the Rules Engine**
   ```bash
   pnpm test src/lib/rules.test.ts
   ```

2. **Call API Endpoints** (after DB setup)
   ```bash
   curl http://localhost:3000/api/health
   curl -X POST http://localhost:3000/api/rules/evaluate \
     -H "Content-Type: application/json" \
     -d '{"lane":"CRE","state":"CA"}'
   ```

3. **Review Full Architecture**
   - Read: `docs/COPILOT_OVERVIEW.md` (700+ lines)
   - See: Data model in `prisma/schema.prisma`
   - Explore: Type safety in `src/types/rules.ts`

## 🎯 Next Steps (Priority Order)

### Week 1: Core Dashboard

**Goal**: Users can see deals and upload evidence

**Tasks**:
1. `app/(dashboard)/deals/[id]/page.tsx` — Detail page
   - Show deal status, timeline, lane, terms
   - Render `<RecordOnlyBanner>` if record-only
   - Render `<EvidenceUploader>` for file management
   - Show payout status and amount

2. `app/(dashboard)/halo-links/page.tsx` — List page
   - Create form (lane, state, finderDisplay, terms)
   - POST to `/api/halo/create`
   - Show links with expiry + share CTA
   - Status badges (SENT, ACCEPTED, EXPIRED)

3. Update NextAuth for orgs
   - `src/lib/auth.ts`: Update session to include org
   - Org signup flow (create OrgMembership)
   - Team invite form

**Deliverables**:
```
src/app/(dashboard)/deals/[id]/page.tsx
src/app/(dashboard)/halo-links/page.tsx
src/app/(dashboard)/settings/page.tsx (minimal)
src/lib/auth.ts (updated)
src/components/DealsList.tsx (new)
```

### Week 2: Public Accept & Auth

**Goal**: Public intro link → e-sign → reveal finder

**Tasks**:
1. `app/h/[slug]/page.tsx` — Accept screen
   - Fetch HaloLink by slug
   - Show finder display (not real name)
   - Show lane, state, terms
   - CTA: "Review & Sign Terms" → opens HL link
   - After webhook: reveal finder contact + email

2. Org onboarding
   - Signup page → create User + Org + OrgMembership
   - Invite team members
   - Stripe billing setup (Starter/Pro/Enterprise)

3. Email notifications
   - Deal created → Finder email
   - Document signed → Receiver email
   - Payout initiated → Finder email

**Deliverables**:
```
src/app/h/[slug]/page.tsx
src/app/(auth)/signup/page.tsx
src/components/OrgOnboarding.tsx (new)
src/lib/email.ts (new - stub)
```

### Week 3: Stripe & Full Integration

**Goal**: Real payouts and complete compliance flow

**Tasks**:
1. Replace Stripe stub → real SDK
   ```typescript
   // src/lib/stripe.ts
   import Stripe from "stripe";
   const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
   export async function createPayout(options) {
     return stripe.transfers.create({...});
   }
   ```

2. Supabase Storage integration
   ```typescript
   // src/lib/storage.ts
   import { createClient } from "@supabase/supabase-js";
   export async function uploadFile(options) {
     const supabase = createClient(url, key);
     return supabase.storage.from(bucket).upload(...);
   }
   ```

3. HighLevel webhook verification
   ```typescript
   // src/lib/halo.ts
   export function verifyWebhookSignature(body, signature, secret) {
     const hmac = crypto.createHmac("sha256", secret);
     return hmac.update(body).digest("hex") === signature;
   }
   ```

4. Webhook receivers
   - POST `/api/webhooks/stripe` → Payout completion
   - POST `/api/webhooks/hl` → Document signed
   - Verify signatures + log

**Deliverables**:
```
src/lib/stripe.ts (full)
src/lib/storage.ts (full)
src/lib/halo.ts (full)
src/app/api/webhooks/stripe/route.ts (new)
src/app/api/webhooks/hl/route.ts (new)
```

### Phase 4: Disputes & Analytics (Post-MVP)

- `app/(dashboard)/disputes/page.tsx`
- Dispute resolution workflow
- Analytics dashboard (conversion, payout velocity)
- Tax reporting (1099 generation)

## 🔍 How to Use Each File

### Types & Validation

**src/types/rules.ts**
```typescript
import type { Lane, TrafficMode, RulesInput, RulesResult } from "@/src/types/rules";

// Use in API endpoints for type safety
const input: RulesInput = { lane: "CRE", state: "CA" };
const result: RulesResult = evaluateRules(input);
```

### Rules Engine

**src/lib/rules.ts**
```typescript
import { evaluateRules, isRecordOnly, isEligibleForPayout } from "@/src/lib/rules";

const result = evaluateRules({ lane: "RESIDENTIAL_RE", licensedPair: true });

if (isRecordOnly(result)) {
  // No payout
} else if (isEligibleForPayout(result)) {
  // Can payout via Stripe
}
```

### Database

**src/lib/prisma.ts**
```typescript
import { prisma } from "@/src/lib/prisma";

// Always use singleton
const deal = await prisma.deal.findUnique({ where: { id } });
await prisma.auditLog.create({ data: { action, ... } });
```

### API Pattern

**All endpoints follow this pattern:**
```typescript
import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/src/lib/prisma";

const InputSchema = z.object({ /* ... */ });

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const input = InputSchema.parse(body);
    
    // Your logic
    const result = await prisma.model.create({ data: input });
    
    // Audit log
    await prisma.auditLog.create({
      data: { action: "ACTION_NAME", meta: { ... } }
    });
    
    return Response.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Validation failed", issues: error.issues },
        { status: 400 }
      );
    }
    console.error("Error:", error);
    return Response.json({ error: "Failed" }, { status: 500 });
  }
}
```

### Components

**RecordOnlyBanner**
```tsx
import { RecordOnlyBanner } from "@/src/components/RecordOnlyBanner";

<RecordOnlyBanner result={rulesResult} dealId={dealId} />
```

**EvidenceUploader**
```tsx
import { EvidenceUploader } from "@/src/components/EvidenceUploader";

<EvidenceUploader 
  dealId={dealId}
  onUploadSuccess={(file) => console.log("Uploaded", file)}
/>
```

## 🧪 Testing Strategy

### Unit Tests

```bash
# Run all
pnpm test

# Watch mode
pnpm test --watch

# Specific file
pnpm test src/lib/rules.test.ts

# UI mode
pnpm test:ui
```

### API Testing

Use curl or Postman:
```bash
# Health check
curl http://localhost:3000/api/health

# Evaluate rules
curl -X POST http://localhost:3000/api/rules/evaluate \
  -H "Content-Type: application/json" \
  -d '{"lane":"CRE","state":"CA"}'

# Create Halo Link
curl -X POST http://localhost:3000/api/halo/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"lane":"CRE",...}'
```

### E2E Tests (TODO)

Use Playwright:
```bash
pnpm add -D @playwright/test

# tests/e2e/full-flow.spec.ts
```

## 🚀 Deployment Checklist

### Pre-Deployment

- [ ] All env vars in production
- [ ] PostgreSQL on production (Supabase/Neon)
- [ ] Stripe live mode keys
- [ ] HL production template ID
- [ ] Supabase production project
- [ ] Sentry error tracking
- [ ] SMTP for email (SendGrid/AWS SES)

### Build & Deploy

```bash
# Build locally
pnpm build

# Deploy to Vercel (recommended)
vercel --prod

# Or deploy to another host
npm run build
npm run start
```

### Post-Deployment

- [ ] Test health endpoint: `/api/health`
- [ ] Test rules evaluation
- [ ] Monitor Sentry for errors
- [ ] Check database migrations applied
- [ ] Verify Stripe webhooks configured
- [ ] Test HL webhook delivery

## 📊 Database Queries Reference

### Get Deal with All Related Data

```typescript
const deal = await prisma.deal.findUnique({
  where: { id: dealId },
  include: {
    haloLink: true,
    finderOrg: { include: { billing: true } },
    receiverOrg: true,
    evidence: true,
    auditLogs: true,
  },
});
```

### Get Org with Membership

```typescript
const org = await prisma.org.findUnique({
  where: { id: orgId },
  include: {
    memberships: { include: { user: true } },
    receiverProfile: true,
    billing: true,
  },
});
```

### Create Deal with Audit

```typescript
const deal = await prisma.deal.create({
  data: {
    code: `DL-${Date.now()}`,
    lane: "CRE",
    state: "CA",
    receiverOrgId,
    finderOrgId,
    status: "INTRO_SUBMITTED",
    compModel: "SUCCESS",
    compParams: { commissionPct: 10, cap: 50000 },
    rulesEvaluation: JSON.stringify(rulesResult),
  },
});

await prisma.auditLog.create({
  data: {
    dealId: deal.id,
    orgId: receiverOrgId,
    action: "DEAL_CREATED",
    meta: { lane: deal.lane, finder: finderOrgId },
  },
});
```

## 🐛 Common Issues & Fixes

### Issue: "Cannot find module '@/src/lib/rules'"

**Cause**: TypeScript path resolution issue  
**Fix**: Rebuild TypeScript
```bash
pnpm prisma generate
pnpm build
```

### Issue: "Database connection refused"

**Cause**: PostgreSQL not running or wrong credentials  
**Fix**: 
```bash
# Verify DATABASE_URL
echo $DATABASE_URL
# Or test connection
psql $DATABASE_URL -c "SELECT 1"
```

### Issue: Foreign key constraint error

**Cause**: Cascading delete not configured  
**Fix**: Check Prisma schema for proper `onDelete: Cascade`

### Issue: Prisma client out of sync

**Cause**: Schema changed but client not regenerated  
**Fix**:
```bash
pnpm prisma generate
pnpm prisma migrate dev
```

## 📚 Documentation Map

| Doc | Purpose | For Whom |
|-----|---------|----------|
| `README_HEAVEN_LEAD.md` | Project overview | Everyone |
| `docs/COPILOT_OVERVIEW.md` | Full architecture | Architects, engineers |
| `QUICKSTART.md` | Setup & tasks | New developers |
| `DATABASE_MIGRATION.md` | SQLite → PostgreSQL | DevOps, setup |
| `IMPLEMENTATION_SUMMARY.md` | Status & roadmap | Project managers |
| Inline comments | Code context | Code reviewers |

## 🎓 Learning Path

1. **Start**: Read `README_HEAVEN_LEAD.md` (10 min)
2. **Understand**: Review `prisma/schema.prisma` (15 min)
3. **Dive Deep**: Study `docs/COPILOT_OVERVIEW.md` (30 min)
4. **Code**: Follow `QUICKSTART.md` to setup (20 min)
5. **Test**: Run `pnpm test` (5 min)
6. **Build**: Pick a task from "Next Steps" above

## 🔗 Key Patterns

### Server Components → API Routes
```tsx
// app/(dashboard)/deals/page.tsx
async function DealsPage() {
  const deals = await fetch("/api/deals", { 
    headers: { Authorization: `Bearer ${session.token}` } 
  }).then(r => r.json());
  return <DealsList deals={deals} />;
}
```

### API Route → Prisma → AuditLog
```typescript
// app/api/deals/create/route.ts
export async function POST(req: NextRequest) {
  const deal = await prisma.deal.create({ data });
  await prisma.auditLog.create({ data: { action: "DEAL_CREATED", dealId: deal.id } });
  return Response.json(deal);
}
```

### Rules Evaluation → UI Branching
```tsx
const result = evaluateRules(input);

if (isRecordOnly(result)) {
  return <RecordOnlyBanner result={result} />;
} else if (requiresBrokerCDA(result)) {
  return <CDAREquiredBanner />;
} else if (isEligibleForPayout(result)) {
  return <PayoutButton dealId={dealId} />;
}
```

---

**Status**: MVP Infrastructure ✓  
**Next Checkpoint**: Dashboard UI (Week 1)  
**Deployed**: Vercel + PostgreSQL + Stripe  

**Questions?** See docs/ folder or run tests to understand behavior.
