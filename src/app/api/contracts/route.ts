import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { NextRequest } from 'next/server';

// Schema for creating/updating contracts
const CreateContractSchema = z.object({
  name: z.string().min(1, 'Contract name is required'),
  description: z.string().optional().nullable(),
  content: z.string().min(1, 'Contract content is required'),
  lane: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
});

// GET /api/contracts - List all contracts for org
export async function GET(request: NextRequest) {
  try {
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

    // Get all contracts for org
    const contracts = await prisma.contract.findMany({
      where: { orgId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        description: true,
        lane: true,
        state: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return Response.json(contracts);
  } catch (error) {
    console.error('Error fetching contracts:', error);
    return Response.json({ error: 'Failed to fetch contracts' }, { status: 500 });
  }
}

// POST /api/contracts - Create a new contract
export async function POST(request: NextRequest) {
  try {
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

    // Validate request body
    const body = await request.json();
    const validated = CreateContractSchema.parse(body);

    // Check for duplicate contract name in org
    const existing = await prisma.contract.findUnique({
      where: { orgId_name: { orgId, name: validated.name } },
    });

    if (existing) {
      return Response.json(
        { error: 'Contract with this name already exists' },
        { status: 400 }
      );
    }

    // Create contract
    const contract = await prisma.contract.create({
      data: {
        orgId,
        name: validated.name,
        description: validated.description,
        content: validated.content,
        lane: validated.lane,
        state: validated.state,
      },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        orgId,
        userId: user.id,
        action: 'CONTRACT_CREATED',
        meta: {
          contractId: contract.id,
          name: contract.name,
        },
      },
    });

    return Response.json(contract, { status: 201 });
  } catch (error) {
    console.error('Error creating contract:', error);
    if (error instanceof z.ZodError) {
      return Response.json({ error: 'Invalid request data' }, { status: 400 });
    }
    return Response.json({ error: 'Failed to create contract' }, { status: 500 });
  }
}
