import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedTemplates() {
  try {
    console.log('🌱 Seeding contract templates...');

    // Get the admin org
    const membership = await prisma.orgMembership.findFirst({
      where: {
        user: {
          email: 'admin@heavenlead.local',
        },
      },
    });

    if (!membership) {
      console.error('❌ Admin user not found');
      return;
    }

    const orgId = membership.orgId;
    console.log(`✓ Using org: ${orgId}`);

    // Template 1: Standard Finder Agreement (CRE)
    await prisma.contract.upsert({
      where: { orgId_name: { orgId, name: 'Standard Finder Agreement (CRE)' } },
      update: {},
      create: {
        orgId,
        name: 'Standard Finder Agreement (CRE)',
        description: 'Standard finder agreement for commercial real estate introductions',
        lane: 'CRE',
        isTemplate: true,
        content: `FINDER AGREEMENT - COMMERCIAL REAL ESTATE

This Finder Agreement ("Agreement") is entered into as of {{signDate}} between {{finderName}} ("Finder") and {{recipientName}} ("Receiver").

WHEREAS, the Finder agrees to introduce potential business opportunities in the commercial real estate sector to the Receiver;

NOW, THEREFORE, in consideration of the mutual covenants and agreements herein:

1. INTRODUCTION OF OPPORTUNITIES
The Finder shall introduce commercial real estate opportunities to the Receiver that the Finder believes may be of interest to the Receiver.

2. COMPENSATION STRUCTURE
For each successful transaction resulting from an introduction by the Finder:
- Commission Rate: {{commissionPct}}% of total transaction value
- OR Flat Fee: {{commissionAmount}} (whichever applies)
- Payment Due: Within 30 days of transaction close

3. TRANSACTION DEFINITION
A "successful transaction" means any commercial real estate transaction (purchase, sale, lease, or development) that:
(a) Results from a Finder introduction
(b) Is completed within 24 months of introduction date
(c) Meets minimum transaction value of {{minimumDeal}}

4. CONFIDENTIALITY
Both parties agree to maintain strict confidentiality regarding business information, financial details, and transaction terms disclosed during this relationship.

5. TERM & TERMINATION
This Agreement remains in effect for twelve (12) months from the date of execution, with automatic renewal unless terminated by either party with 30 days notice.

6. GOVERNING LAW
This Agreement is governed by the laws of the State of {{state}}.

IN WITNESS WHEREOF:

Finder: _________________________ Date: _______
        {{finderName}}

Receiver: _________________________ Date: _______
          {{recipientName}}`,
        variables: {
          commissionPct: 2.5,
          commissionAmount: 0,
          minimumDeal: 500000,
          signDate: new Date().toLocaleDateString(),
        },
      },
    });

    // Template 2: Revenue Share Agreement (B2B)
    await prisma.contract.upsert({
      where: { orgId_name: { orgId, name: 'Revenue Share Agreement (B2B)' } },
      update: {},
      create: {
        orgId,
        name: 'Revenue Share Agreement (B2B)',
        description: 'Revenue sharing model for B2B introductions and partnerships',
        lane: 'B2B',
        isTemplate: true,
        content: `REVENUE SHARE AGREEMENT - BUSINESS TO BUSINESS

This Revenue Share Agreement ("Agreement") is entered into between {{finderName}} ("Partner") and {{recipientName}} ("Company").

1. PARTNERSHIP OVERVIEW
Partner agrees to introduce qualified business opportunities to Company in exchange for a revenue share of generated business.

2. REVENUE SHARE TERMS
- Revenue Share Percentage: {{commissionPct}}% of gross revenue
- Minimum Annual Commitment: {{minimumDeal}}
- Payment Schedule: {{paymentSchedule}} (Monthly/Quarterly/Annually)
- Payment Due: Within {{paymentDays}} days of invoice

3. QUALIFYING INTRODUCTIONS
Introductions qualify for revenue share when:
(a) Client/opportunity is introduced by Partner
(b) Business is completed within 18 months
(c) Annual value exceeds {{minimumDeal}}

4. REPORTING & TRANSPARENCY
Company shall provide Partner with monthly reports detailing:
- Client name and engagement details
- Revenue generated
- Payment calculations
- Projected revenue

5. INTELLECTUAL PROPERTY
All client relationships and business information remain the property of Company. Partner may not solicit clients directly.

6. TERM
This Agreement is effective for {{term}} years from the date of signing and automatically renews unless terminated.

7. CONFIDENTIALITY & COMPLIANCE
Both parties maintain confidentiality and comply with all applicable laws and regulations.

Signed:
Partner: _________________________ Date: _______
Company: _________________________ Date: _______`,
        variables: {
          commissionPct: 15,
          minimumDeal: 50000,
          paymentSchedule: 'Monthly',
          paymentDays: 30,
          term: 1,
        },
      },
    });

    // Template 3: Commission-Based Referral (RIA)
    await prisma.contract.upsert({
      where: { orgId_name: { orgId, name: 'Commission-Based Referral (RIA)' } },
      update: {},
      create: {
        orgId,
        name: 'Commission-Based Referral (RIA)',
        description: 'Commission-based referral agreement for wealth management and RIA referrals',
        lane: 'RIA',
        isTemplate: true,
        content: `REFERRAL COMMISSION AGREEMENT - REGISTERED INVESTMENT ADVISOR

This Referral Commission Agreement ("Agreement") is entered into between {{finderName}} ("Referrer") and {{recipientName}} ("RIA").

RECITALS:
Referrer agrees to refer qualified high-net-worth individuals and institutional clients to RIA in exchange for referral commissions.

1. REFERRAL PROCESS
Referrer shall identify and refer potential clients to RIA. Referral is complete when:
- Client is formally introduced
- Client information is shared with RIA
- Referrer provides written notice of referral

2. COMMISSION STRUCTURE
- Commission Rate: {{commissionPct}}% of first-year AUM (Assets Under Management)
- OR One-Time Fee: {{commissionAmount}} per qualified referral
- Minimum AUM for Commission: {{minimumDeal}}
- Payment Frequency: {{paymentSchedule}}

3. ELIGIBLE REFERRALS
Referrals must meet these criteria:
(a) New clients not previously serviced by RIA
(b) Minimum investable assets of {{minimumDeal}}
(c) Referred within {{referralPeriod}} calendar days
(d) Client signed by RIA within {{signPeriod}} days of referral

4. PAYMENT TERMS
- Commission paid {{paymentSchedule}}
- Due within {{paymentDays}} days of client funding
- Detailed statements provided monthly

5. RESTRICTIONS
Referrer shall not:
- Solicit clients away from RIA
- Represent themselves as RIA employee
- Make investment recommendations

6. TERM & RENEWAL
This Agreement is valid for {{term}} years and renews automatically unless terminated with 60 days notice.

Signed:
Referrer: _________________________ Date: _______
RIA: _________________________ Date: _______`,
        variables: {
          commissionPct: 0.25,
          commissionAmount: 5000,
          minimumDeal: 250000,
          paymentSchedule: 'Annually',
          referralPeriod: 90,
          signPeriod: 30,
          paymentDays: 15,
          term: 2,
        },
      },
    });

    // Template 4: Flat Fee Referral (Multi-Industry)
    await prisma.contract.upsert({
      where: { orgId_name: { orgId, name: 'Flat Fee Referral Agreement' } },
      update: {},
      create: {
        orgId,
        name: 'Flat Fee Referral Agreement',
        description: 'Simple flat fee per successful referral',
        isTemplate: true,
        content: `FLAT FEE REFERRAL AGREEMENT

This Referral Agreement ("Agreement") is between {{finderName}} ("Referrer") and {{recipientName}} ("Business").

1. REFERRAL FEE
Referrer shall receive a flat fee of {{commissionAmount}} for each qualified referral that results in a successful engagement or transaction.

2. QUALIFICATION CRITERIA
A referral qualifies for payment when:
(a) Prospect is new to Business
(b) Engagement/transaction is completed
(c) All contract terms are satisfied
(d) Referral is introduced within {{referralPeriod}} days of request

3. PAYMENT CONDITIONS
- Fee Amount: {{commissionAmount}} per referral
- Referrals Completed: Unlimited (as of {{startDate}})
- Payment Due: {{paymentDays}} days after engagement completion
- Payment Method: {{paymentMethod}}

4. REFERRAL PROCESS
Referrer shall provide:
- Contact information
- Background/context about prospect
- Any relevant opportunity details
- Authorization from prospect to share information

5. PERFORMANCE EXPECTATIONS
Referrals should be:
- Qualified and suitable for Business
- Good faith opportunities
- Free of conflicts of interest

6. TERM
This Agreement is effective for {{term}} year(s) and continues until termination by either party with 30 days notice.

7. EXCLUSIVITY & RESTRICTIONS
This is a non-exclusive arrangement. Referrer may refer opportunities to other parties.

Authorized By:
Business: _________________________ Date: _______
Referrer: _________________________ Date: _______`,
        variables: {
          commissionAmount: 2500,
          referralPeriod: 60,
          paymentDays: 30,
          paymentMethod: 'ACH Transfer',
          startDate: new Date().toLocaleDateString(),
          term: 1,
        },
      },
    });

    // Template 5: Performance-Based Agreement (Multi-Industry)
    await prisma.contract.upsert({
      where: { orgId_name: { orgId, name: 'Performance-Based Agreement' } },
      update: {},
      create: {
        orgId,
        name: 'Performance-Based Agreement',
        description: 'Performance-based compensation tied to specific metrics',
        isTemplate: true,
        content: `PERFORMANCE-BASED REFERRAL AGREEMENT

This Performance Agreement ("Agreement") is entered into between {{finderName}} ("Finder") and {{recipientName}} ("Client").

WHEREAS, Finder will provide introductions and business development services to Client;

1. SCOPE OF SERVICES
Finder shall:
- Identify and qualify business opportunities
- Make introductions to prospective customers/partners
- Support deal closure and client onboarding
- Provide periodic status updates

2. COMPENSATION STRUCTURE
Base Fee: {{commissionAmount}} per month
Performance Bonus: {{commissionPct}}% of new revenue generated
- Minimum monthly threshold: {{minimumDeal}}
- Bonus calculation period: Monthly
- Payment timing: {{paymentSchedule}}

3. PERFORMANCE METRICS
Success is measured by:
(a) Number of qualified introductions: _____ per month
(b) Deal closure rate: {{closureRate}}% of introductions
(c) Contract value: Minimum {{minimumDeal}} per deal
(d) Client satisfaction: To be mutually evaluated

4. PAYMENT SCHEDULE
- Base Fee: {{paymentSchedule}} ({{paymentDays}} days of invoice)
- Performance Bonus: Quarterly true-up (30 days after quarter end)
- Advances: Available upon request, applied to earned bonuses

5. RENEWAL & ADJUSTMENT
Agreement reviews quarterly for performance evaluation. Fees may be adjusted based on:
- Performance against targets
- Market conditions
- Mutual agreement

6. TERM
This Agreement is effective for {{term}} months from {{startDate}}, auto-renewing monthly unless terminated.

7. TERMINATION
Either party may terminate with 30 days written notice. Upon termination, Finder receives earned fees through end date.

Executed as of {{signDate}}:

Finder: _________________________ Date: _______
Client: _________________________ Date: _______`,
        variables: {
          commissionAmount: 5000,
          commissionPct: 10,
          minimumDeal: 100000,
          closureRate: 20,
          paymentSchedule: 'Monthly',
          paymentDays: 15,
          term: 12,
          startDate: new Date().toLocaleDateString(),
          signDate: new Date().toLocaleDateString(),
        },
      },
    });

    console.log('✅ Contract templates seeded successfully!');
    console.log('\nAvailable Templates:');
    console.log('1. Standard Finder Agreement (CRE)');
    console.log('2. Revenue Share Agreement (B2B)');
    console.log('3. Commission-Based Referral (RIA)');
    console.log('4. Flat Fee Referral Agreement');
    console.log('5. Performance-Based Agreement');
  } catch (error) {
    console.error('❌ Error seeding templates:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

seedTemplates();
