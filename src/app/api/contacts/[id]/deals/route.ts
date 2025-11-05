import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Schema for creating/updating deal logs
const CreateDealLogSchema = z.object({
  status: z.enum(['PENDING', 'WON', 'LOST', 'CANCELLED']).default('PENDING'),
  lane: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  recipientName: z.string().optional().nullable(),
  recipientEmail: z.string().email().optional().nullable(),
  dealAmount: z.number().optional().nullable(),
  commission: z.number().optional().nullable(),
  commissionPct: z.number().optional().nullable(),
  notes: z.string().optional().nullable(),
  haloLinkId: z.string().optional().nullable(),
});

// GET /api/contacts/[id]/deals - List all deals from a contact
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getServerSession();
    if (!session?.user?.email) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = session.user as { id: string; email: string };

    // Get user's org
    const membership = await prisma.orgMembership.findFirst({
      where: { userId: user.id },
    });

    if (!membership) {
      return Response.json({ error: 'No org found' }, { status: 404 });
    }

    const orgId = membership.orgId;

    // Verify contact belongs to user's org
    const contact = await prisma.contact.findUnique({
      where: { id },
    });

    if (!contact || contact.orgId !== orgId) {
      return Response.json({ error: 'Contact not found' }, { status: 404 });
    }

    // Get all deal logs for this contact
    const dealLogs = await prisma.dealLog.findMany({
      where: { contactId: id },
      orderBy: { createdAt: 'desc' },
    });

    // Calculate totals
    const totals = {
      totalDeals: dealLogs.length,
      totalWon: dealLogs.filter((d: any) => d.status === 'WON').length,
      totalLost: dealLogs.filter((d: any) => d.status === 'LOST').length,
      totalPending: dealLogs.filter((d: any) => d.status === 'PENDING').length,
      totalRevenue: dealLogs
        .filter((d: any) => d.status === 'WON')
        .reduce((sum: number, d: any) => sum + (d.commission || 0), 0),
      totalDealsValue: dealLogs.reduce((sum: number, d: any) => sum + (d.dealAmount || 0), 0),
      averageCommission: dealLogs.length > 0
        ? dealLogs.filter((d: any) => d.commission).reduce((sum: number, d: any) => sum + (d.commission || 0), 0) /
          (dealLogs.filter((d: any) => d.commission).length || 1)
        : 0,
    };

    return Response.json({
      deals: dealLogs,
      totals,
    });
  } catch (error) {
    console.error('Error fetching deal logs:', error);
    return Response.json({ error: 'Failed to fetch deal logs' }, { status: 500 });
  }
}

// POST /api/contacts/[id]/deals - Create a new deal log
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getServerSession();
    if (!session?.user?.email) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = session.user as { id: string; email: string };

    // Get user's org
    const membership = await prisma.orgMembership.findFirst({
      where: { userId: user.id },
    });

    if (!membership) {
      return Response.json({ error: 'No org found' }, { status: 404 });
    }

    const orgId = membership.orgId;

    // Verify contact belongs to user's org
    const contact = await prisma.contact.findUnique({
      where: { id },
    });

    if (!contact || contact.orgId !== orgId) {
      return Response.json({ error: 'Contact not found' }, { status: 404 });
    }

    // Validate request body
    const body = await request.json();
    const validated = CreateDealLogSchema.parse(body);

    // Create deal log
    const dealLog = await prisma.dealLog.create({
      data: {
        contactId: id,
        orgId,
        status: validated.status,
        lane: validated.lane,
        state: validated.state,
        recipientName: validated.recipientName,
        recipientEmail: validated.recipientEmail,
        dealAmount: validated.dealAmount,
        commission: validated.commission,
        commissionPct: validated.commissionPct,
        notes: validated.notes,
        haloLinkId: validated.haloLinkId,
      },
    });

    // Log audit trail
    await prisma.auditLog.create({
      data: {
        orgId,
        userId: user.id,
        action: 'DEAL_LOG_CREATED',
        meta: {
          contactId: id,
          dealLogId: dealLog.id,
          status: validated.status,
        },
      },
    });

    return Response.json(dealLog, { status: 201 });
  } catch (error) {
    console.error('Error creating deal log:', error);
    if (error instanceof z.ZodError) {
      return Response.json({ error: 'Invalid request data' }, { status: 400 });
    }
    return Response.json({ error: 'Failed to create deal log' }, { status: 500 });
  }
}
