# Heaven Lead MVP — Copilot Overview

## Quick Start

Heaven Lead is a compliance-first intro platform that turns name-only introductions into enforceable payouts (where legal) and record-only attribution (where prohibited).

### Core Concept: Accept-Before-Reveal

1. **Finder** (or receiver) creates a **Halo Link** with:
   - Lane: CRE, B2B, LAW, RIA, RESIDENTIAL_RE, OTHER
   - Receiver org
   - Finder display name
   
2. **Receiver** (payer) shares the link publicly. A **Receiver** (at the public accept screen) digitally signs terms via HighLevel e-sign before we reveal the Finder's contact.

3. Rules engine evaluates compliance:
   - **GREEN (PAID)**: payout via Stripe ACH
   - **YELLOW (BROKER_SPLIT)**: licensed-only split via CDA  
   - **RED (RECORD_ONLY)**: RESPA/healthcare/unregistered securities → attribution only

## Architecture

### Tech Stack
- **Frontend/Backend**: Next.js 15 (TypeScript, App Router)
- **DB/ORM**: PostgreSQL + Prisma
- **Auth**: NextAuth v4 (email/Google) + Org membership
- **Payments**: Stripe (ACH/CC) — platform never custodies
- **E-Sign**: GoHighLevel (HighLevel) Documents & Contracts
- **Storage**: Supabase for CDA/invoices/evidence
- **Observability**: Sentry + AuditLog table

### Key Models

```
User ↔ OrgMembership ↔ Org
                       ├─ ReceiverProfile (lanes, state, policy flags)
                       ├─ HaloLink (public intro links)
                       ├─ Deal (transactions)
                       │  ├─ Evidence (vault)
                       │  └─ AuditLog
                       └─ BillingAccount (Stripe)
```

## Compliance Rules (Traffic-Light System)

### RED (RECORD_ONLY) — No Payout

- **RESPA**: Settlement service referrals (§8)
- **Healthcare**: Anti-Kickback Statute, Stark law
- **Securities**: Unregistered success-based (no broker-dealer)
- **Residential RE**: Unlicensed finder

→ *Result*: Attribution badges, leaderboards, $0 payout

### YELLOW (BROKER_SPLIT) — Licensed-Only Split

- **Residential RE** with licensed broker↔broker pair
- Requires CDA proof of split disbursement
- Finder = $0 if unlicensed

### GREEN (PAID) — Payout Allowed

- **CRE, B2B**: Success-based compensation
- **LAW**: With client consent guard
- **RIA**: With promoter disclosure guard

→ *Result*: Stripe payout, AuditLog entry

## API Endpoints

### Health & Rules

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/health` | GET | DB connectivity check |
| `/api/rules/evaluate` | POST | Evaluate lane/state → traffic-light |

### Halo Links & Deals

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/halo/create` | POST | Create intro link + HL doc |
| `/api/ghl/doc-signed` | POST | HL webhook: doc signed → deal accepted |
| `/api/deals/[id]/evidence` | POST | Upload CDA/invoice/receipt |
| `/api/payouts/stripe` | POST | Initiate payout or suggest Mark-Paid |

### Example Request: Create Halo Link

```bash
POST /api/halo/create

{
  "lane": "CRE",
  "state": "CA",
  "receiverOrgId": "org_123",
  "finderDisplay": "John's Team @ ABC Ventures",
  "terms": {
    "commission_pct": "10",
    "cap": "50000"
  },
  "hlTemplateId": "tpl_xyz"
}

Response:
{
  "slug": "abc1d2e3f4",
  "publicLink": "https://documents.gohighlevel.com/...",
  "expiresAt": "2025-12-03T..."
}
```

## Pages & Flows

### Public Accept Screen (`/h/[slug]`)

- Receiver lands on intro page
- Shows: Finder display name (obscured), lane, terms
- CTA: "Review & Sign Terms" → HighLevel link
- On signature (HL webhook) → deal accepted → Finder contact revealed

### Dashboard (`/(dashboard)`)

- **Halo Links**: Create, view, share
- **Deals**: Timeline, status, evidence, actions
- **Settings**: Org config, billing, team

## Environment Setup

```
DATABASE_URL=postgres://user:pass@host/db
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=<random>

STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...

HL_API_KEY=<your_key>
HL_LOCATION_ID=<your_location>

SUPABASE_URL=https://...
SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_KEY=...
```

## Development Checklist

- [ ] Database migration (PostgreSQL required)
- [ ] Prisma generate & seed
- [ ] NextAuth org onboarding flow
- [ ] Stripe test account setup
- [ ] HighLevel template & webhook config
- [ ] Supabase storage bucket creation
- [ ] Rules engine unit tests
- [ ] Evidence uploader component
- [ ] Payout flow e2e test

## Coding Patterns

### Zod Validation + Type Safety

```typescript
const schema = z.object({
  lane: z.enum(["CRE", "B2B", "LAW", "RIA", "RESIDENTIAL_RE", "OTHER"]),
  state: z.string().min(2).max(2),
});

const input = schema.parse(body);
```

### Rules Evaluation

```typescript
const result = evaluateRules({
  lane: "CRE",
  state: "CA",
  isRespa: false,
  isHealthcare: false,
});

if (isRecordOnly(result)) {
  // No payout
} else if (requiresBrokerCDA(result)) {
  // Mark-Paid flow
} else if (isEligibleForPayout(result)) {
  // Stripe payout
}
```

### Audit Logging

```typescript
await prisma.auditLog.create({
  data: {
    dealId: deal.id,
    orgId: deal.receiverOrgId,
    action: "PAYOUT_INITIATED",
    meta: { amount, payoutId, stripeAccountId },
  },
});
```

## Compliance Notes

1. **Never custodies funds**: Stripe ACH transfers directly to Finder
2. **Evidence-first**: CDA required before mark-paid
3. **Audit trail**: Every action logged with context
4. **Traffic-light defaults to RED**: Unknown cases → record-only
5. **State-aware**: Future: per-state regulatory overrides

## Next Steps (Post-MVP)

1. Disputes: 14-day window, admin arbitration
2. Batch payouts: Weekly runs for efficiency
3. Leaderboards: Record-only attribution gamification
4. Referrer networks: Multi-hop intro chains
5. Analytics: Conversion, payout velocity, compliance dashboard

---

**Build philosophy**: Compliance by default. Opinionated lanes. Tight, testable rules. Evidence-first payments. Minimal dependencies. Expand only after MVP proves "payouts completed" and dispute rate < 2%.
