import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedDemo() {
  try {
    console.log('🌱 Seeding demo data...');

    // Get the admin org (from first admin user)
    const membership = await prisma.orgMembership.findFirst({
      where: {
        user: {
          email: 'admin@heavenlead.local',
        },
      },
    });

    if (!membership) {
      console.error('❌ Admin user not found. Run seed.ts first.');
      return;
    }

    const orgId = membership.orgId;
    console.log(`✓ Using org: ${orgId}`);

    // Create demo contacts (finders)
    const contacts = await Promise.all([
      prisma.contact.upsert({
        where: { id: 'contact-john-smith' },
        update: {},
        create: {
          id: 'contact-john-smith',
          orgId,
          name: 'John Smith',
          email: 'john.smith@capitalpartners.com',
          phone: '+1 (555) 234-5678',
          company: 'Capital Partners Inc',
          title: 'Senior Vice President',
        },
      }),
      prisma.contact.upsert({
        where: { id: 'contact-sarah-johnson' },
        update: {},
        create: {
          id: 'contact-sarah-johnson',
          orgId,
          name: 'Sarah Johnson',
          email: 'sarah.johnson@abcventures.com',
          phone: '+1 (555) 345-6789',
          company: 'ABC Ventures LLC',
          title: 'Managing Partner',
        },
      }),
      prisma.contact.upsert({
        where: { id: 'contact-mike-davis' },
        update: {},
        create: {
          id: 'contact-mike-davis',
          orgId,
          name: 'Mike Davis',
          email: 'mike.davis@techfund.io',
          phone: '+1 (555) 456-7890',
          company: 'Tech Fund Ventures',
          title: 'Investment Manager',
        },
      }),
      prisma.contact.upsert({
        where: { id: 'contact-jennifer-lee' },
        update: {},
        create: {
          id: 'contact-jennifer-lee',
          orgId,
          name: 'Jennifer Lee',
          email: 'jennifer.lee@realestatecorp.com',
          phone: '+1 (555) 567-8901',
          company: 'RealEstate Corp',
          title: 'VP of Acquisitions',
        },
      }),
      prisma.contact.upsert({
        where: { id: 'contact-david-wilson' },
        update: {},
        create: {
          id: 'contact-david-wilson',
          orgId,
          name: 'David Wilson',
          email: 'david.wilson@legaleagle.law',
          phone: '+1 (555) 678-9012',
          company: 'Legal Eagle Law Firm',
          title: 'Partner',
        },
      }),
    ]);

    console.log(`✓ Created ${contacts.length} demo contacts`);

    // Create demo HaloLinks
    const haloLinks = await Promise.all([
      prisma.haloLink.upsert({
        where: { slug: 'demo-cre-001' },
        update: {},
        create: {
          slug: 'demo-cre-001',
          lane: 'CRE',
          state: 'CA',
          receiverOrgId: orgId,
          finderDisplay: 'Capital Partners - John Smith',
          recipientName: 'Downtown Properties LLC',
          recipientEmail: 'contact@downtownprops.com',
          recipientPhone: '+1 (555) 111-2222',
          finderName: 'John Smith',
          finderEmail: 'john.smith@capitalpartners.com',
          finderPhone: '+1 (555) 234-5678',
          finderCompany: 'Capital Partners Inc',
          finderTitle: 'Senior Vice President',
          termsJson: { accepted: true },
          status: 'ACCEPTED',
          sendWarmIntro: true,
          signedAt: new Date('2025-11-01T10:30:00Z'),
          signerEmail: 'contact@downtownprops.com',
          publicLink: 'https://example.com/link/demo-cre-001',
        },
      }),
      prisma.haloLink.upsert({
        where: { slug: 'demo-b2b-001' },
        update: {},
        create: {
          slug: 'demo-b2b-001',
          lane: 'B2B',
          state: 'NY',
          receiverOrgId: orgId,
          finderDisplay: 'ABC Ventures - Sarah Johnson',
          recipientName: 'TechStart NYC',
          recipientEmail: 'deals@techstart.com',
          recipientPhone: '+1 (555) 222-3333',
          finderName: 'Sarah Johnson',
          finderEmail: 'sarah.johnson@abcventures.com',
          finderPhone: '+1 (555) 345-6789',
          finderCompany: 'ABC Ventures LLC',
          finderTitle: 'Managing Partner',
          termsJson: { accepted: true },
          status: 'ACCEPTED',
          sendWarmIntro: true,
          signedAt: new Date('2025-10-28T14:15:00Z'),
          signerEmail: 'deals@techstart.com',
          publicLink: 'https://example.com/link/demo-b2b-001',
        },
      }),
      prisma.haloLink.upsert({
        where: { slug: 'demo-cre-002' },
        update: {},
        create: {
          slug: 'demo-cre-002',
          lane: 'CRE',
          state: 'TX',
          receiverOrgId: orgId,
          finderDisplay: 'Tech Fund - Mike Davis',
          recipientName: 'Austin Development Co',
          recipientEmail: 'info@austindev.com',
          recipientPhone: '+1 (555) 333-4444',
          finderName: 'Mike Davis',
          finderEmail: 'mike.davis@techfund.io',
          finderPhone: '+1 (555) 456-7890',
          finderCompany: 'Tech Fund Ventures',
          finderTitle: 'Investment Manager',
          termsJson: { accepted: true },
          status: 'SENT',
          sendWarmIntro: true,
          publicLink: 'https://example.com/link/demo-cre-002',
        },
      }),
      prisma.haloLink.upsert({
        where: { slug: 'demo-ria-001' },
        update: {},
        create: {
          slug: 'demo-ria-001',
          lane: 'RIA',
          state: 'FL',
          receiverOrgId: orgId,
          finderDisplay: 'RealEstate Corp - Jennifer',
          recipientName: 'Miami Wealth Management',
          recipientEmail: 'contact@miamiwealth.com',
          recipientPhone: '+1 (555) 444-5555',
          finderName: 'Jennifer Lee',
          finderEmail: 'jennifer.lee@realestatecorp.com',
          finderPhone: '+1 (555) 567-8901',
          finderCompany: 'RealEstate Corp',
          finderTitle: 'VP of Acquisitions',
          termsJson: { accepted: true },
          status: 'SENT',
          sendWarmIntro: true,
          publicLink: 'https://example.com/link/demo-ria-001',
        },
      }),
    ]);

    console.log(`✓ Created ${haloLinks.length} demo HaloLinks`);

    // Create demo DealLogs
    const dealLogs = await Promise.all([
      // John Smith's deals
      prisma.dealLog.create({
        data: {
          contactId: 'contact-john-smith',
          orgId,
          haloLinkId: haloLinks[0].id,
          status: 'WON',
          lane: 'CRE',
          state: 'CA',
          recipientName: 'Downtown Properties LLC',
          recipientEmail: 'contact@downtownprops.com',
          dealAmount: 5000000,
          commission: 125000,
          commissionPct: 0.025,
          notes: 'Large commercial property development deal. Client very happy.',
          sentAt: new Date('2025-10-15T09:00:00Z'),
          wonAt: new Date('2025-11-01T15:30:00Z'),
        },
      }),
      prisma.dealLog.create({
        data: {
          contactId: 'contact-john-smith',
          orgId,
          status: 'WON',
          lane: 'CRE',
          state: 'CA',
          recipientName: 'Sunset Plaza Investments',
          recipientEmail: 'deals@sunsetplaza.com',
          dealAmount: 3500000,
          commission: 87500,
          commissionPct: 0.025,
          notes: 'Office building acquisition in Los Angeles.',
          sentAt: new Date('2025-09-28T10:15:00Z'),
          wonAt: new Date('2025-10-18T11:00:00Z'),
        },
      }),
      prisma.dealLog.create({
        data: {
          contactId: 'contact-john-smith',
          orgId,
          status: 'PENDING',
          lane: 'CRE',
          state: 'CA',
          recipientName: 'Silicon Valley Properties',
          recipientEmail: 'contact@svprops.com',
          dealAmount: 7500000,
          commissionPct: 0.03,
          notes: 'Tech park development in Palo Alto. Waiting on final approval.',
          sentAt: new Date('2025-10-28T13:45:00Z'),
        },
      }),
      prisma.dealLog.create({
        data: {
          contactId: 'contact-john-smith',
          orgId,
          status: 'LOST',
          lane: 'CRE',
          state: 'CA',
          recipientName: 'Bay Area Corp',
          recipientEmail: 'info@bayareacorp.com',
          dealAmount: 2000000,
          commissionPct: 0.025,
          notes: 'Deal fell through due to financing issues.',
          sentAt: new Date('2025-09-10T08:30:00Z'),
          wonAt: new Date('2025-10-05T14:00:00Z'),
        },
      }),

      // Sarah Johnson's deals
      prisma.dealLog.create({
        data: {
          contactId: 'contact-sarah-johnson',
          orgId,
          haloLinkId: haloLinks[1].id,
          status: 'WON',
          lane: 'B2B',
          state: 'NY',
          recipientName: 'TechStart NYC',
          recipientEmail: 'deals@techstart.com',
          dealAmount: 2500000,
          commission: 62500,
          commissionPct: 0.025,
          notes: 'Series A funding round for NYC-based tech company.',
          sentAt: new Date('2025-10-08T11:00:00Z'),
          wonAt: new Date('2025-10-28T16:45:00Z'),
        },
      }),
      prisma.dealLog.create({
        data: {
          contactId: 'contact-sarah-johnson',
          orgId,
          status: 'WON',
          lane: 'B2B',
          state: 'NY',
          recipientName: 'Manhattan Analytics',
          recipientEmail: 'partnerships@manhatananalytics.com',
          dealAmount: 1800000,
          commission: 54000,
          commissionPct: 0.03,
          notes: 'Strategic partnership for data analytics platform.',
          sentAt: new Date('2025-09-30T09:15:00Z'),
          wonAt: new Date('2025-10-20T13:20:00Z'),
        },
      }),
      prisma.dealLog.create({
        data: {
          contactId: 'contact-sarah-johnson',
          orgId,
          status: 'PENDING',
          lane: 'B2B',
          state: 'NY',
          recipientName: 'Brooklyn SaaS Co',
          recipientEmail: 'contact@brooklynsaas.com',
          dealAmount: 4000000,
          commissionPct: 0.025,
          notes: 'Growth investment. Awaiting board approval.',
          sentAt: new Date('2025-11-01T10:30:00Z'),
        },
      }),

      // Mike Davis's deals
      prisma.dealLog.create({
        data: {
          contactId: 'contact-mike-davis',
          orgId,
          status: 'PENDING',
          lane: 'CRE',
          state: 'TX',
          recipientName: 'Austin Development Co',
          recipientEmail: 'info@austindev.com',
          dealAmount: 6000000,
          commissionPct: 0.02,
          notes: 'Large mixed-use development in downtown Austin.',
          sentAt: new Date('2025-11-02T14:00:00Z'),
        },
      }),
      prisma.dealLog.create({
        data: {
          contactId: 'contact-mike-davis',
          orgId,
          status: 'WON',
          lane: 'B2B',
          state: 'TX',
          recipientName: 'Dallas Tech Park',
          recipientEmail: 'deals@dallastechpark.com',
          dealAmount: 3200000,
          commission: 96000,
          commissionPct: 0.03,
          notes: 'Tech hub development project.',
          sentAt: new Date('2025-09-15T10:00:00Z'),
          wonAt: new Date('2025-10-22T12:30:00Z'),
        },
      }),

      // Jennifer Lee's deals
      prisma.dealLog.create({
        data: {
          contactId: 'contact-jennifer-lee',
          orgId,
          status: 'WON',
          lane: 'RIA',
          state: 'FL',
          recipientName: 'Miami Wealth Management',
          recipientEmail: 'contact@miamiwealth.com',
          dealAmount: 4500000,
          commission: 112500,
          commissionPct: 0.025,
          notes: 'High-net-worth residential portfolio acquisition.',
          sentAt: new Date('2025-10-05T08:00:00Z'),
          wonAt: new Date('2025-10-25T15:15:00Z'),
        },
      }),
      prisma.dealLog.create({
        data: {
          contactId: 'contact-jennifer-lee',
          orgId,
          status: 'PENDING',
          lane: 'RESIDENTIAL_RE',
          state: 'FL',
          recipientName: 'Jupiter Homes',
          recipientEmail: 'info@jupiterhomes.com',
          dealAmount: 2200000,
          commissionPct: 0.03,
          notes: 'Luxury residential development. Still in negotiation.',
          sentAt: new Date('2025-11-01T11:00:00Z'),
        },
      }),

      // David Wilson's deals
      prisma.dealLog.create({
        data: {
          contactId: 'contact-david-wilson',
          orgId,
          status: 'LOST',
          lane: 'LAW',
          state: 'CA',
          recipientName: 'SF Legal Services',
          recipientEmail: 'contact@sflegal.com',
          dealAmount: 500000,
          commissionPct: 0.05,
          notes: 'Opportunity fell through due to conflict of interest.',
          sentAt: new Date('2025-10-10T09:00:00Z'),
          wonAt: new Date('2025-10-20T10:00:00Z'),
        },
      }),
    ]);

    console.log(`✓ Created ${dealLogs.length} demo DealLogs`);

    // Print summary
    console.log('\n📊 Demo Data Summary:');
    console.log('─'.repeat(50));

    for (const contact of contacts) {
      const deals = dealLogs.filter((d) => d.contactId === contact.id);
      const wonDeals = deals.filter((d) => d.status === 'WON');
      const revenue = wonDeals.reduce((sum, d) => sum + (d.commission || 0), 0);

      console.log(`\n👤 ${contact.name}`);
      console.log(`   Email: ${contact.email}`);
      console.log(`   Company: ${contact.company}`);
      console.log(`   Deals Sent: ${deals.length}`);
      console.log(`   Deals Won: ${wonDeals.length}`);
      console.log(`   Total Revenue: $${revenue.toLocaleString()}`);
    }

    console.log('\n' + '─'.repeat(50));
    console.log(`✅ Demo data seeded successfully!`);
    console.log(`\n🚀 You can now:`);
    console.log(`   1. Go to /contacts to see all contacts`);
    console.log(`   2. Click "Details" on any contact to see their deals`);
    console.log(`   3. Go to /halo-links to see the demo links`);
    console.log(`   4. Create new links using the demo contacts`);
  } catch (error) {
    console.error('❌ Error seeding demo data:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

seedDemo();
