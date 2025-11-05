import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { NextRequest } from 'next/server';

// Schema for updating contracts
const UpdateContractSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  content: z.string().min(1).optional(),
  lane: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
});

// GET /api/contracts/[id] - Get a specific contract
export async function GET(
  request: NextRequest,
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

    // Get contract and verify ownership
    const contract = await prisma.contract.findUnique({
      where: { id },
    });

    if (!contract || contract.orgId !== orgId) {
      return Response.json({ error: 'Contract not found' }, { status: 404 });
    }

    return Response.json(contract);
  } catch (error) {
    console.error('Error fetching contract:', error);
    return Response.json({ error: 'Failed to fetch contract' }, { status: 500 });
  }
}

// PUT /api/contracts/[id] - Update a contract
export async function PUT(
  request: NextRequest,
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

    // Verify contract exists and belongs to org
    const contract = await prisma.contract.findUnique({
      where: { id },
    });

    if (!contract || contract.orgId !== orgId) {
      return Response.json({ error: 'Contract not found' }, { status: 404 });
    }

    // Validate request body
    const body = await request.json();
    const validated = UpdateContractSchema.parse(body);

    // Check for name conflict if name is being updated
    if (validated.name && validated.name !== contract.name) {
      const existing = await prisma.contract.findUnique({
        where: { orgId_name: { orgId, name: validated.name } },
      });

      if (existing) {
        return Response.json(
          { error: 'Contract with this name already exists' },
          { status: 400 }
        );
      }
    }

    // Update contract
    const updated = await prisma.contract.update({
      where: { id },
      data: {
        ...(validated.name && { name: validated.name }),
        ...(validated.description !== undefined && {
          description: validated.description,
        }),
        ...(validated.content && { content: validated.content }),
        ...(validated.lane !== undefined && { lane: validated.lane }),
        ...(validated.state !== undefined && { state: validated.state }),
      },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        orgId,
        userId: user.id,
        action: 'CONTRACT_UPDATED',
        meta: {
          contractId: id,
          name: updated.name,
        },
      },
    });

    return Response.json(updated);
  } catch (error) {
    console.error('Error updating contract:', error);
    if (error instanceof z.ZodError) {
      return Response.json({ error: 'Invalid request data' }, { status: 400 });
    }
    return Response.json({ error: 'Failed to update contract' }, { status: 500 });
  }
}

// DELETE /api/contracts/[id] - Delete a contract
export async function DELETE(
  request: NextRequest,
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

    // Verify contract exists and belongs to org
    const contract = await prisma.contract.findUnique({
      where: { id },
    });

    if (!contract || contract.orgId !== orgId) {
      return Response.json({ error: 'Contract not found' }, { status: 404 });
    }

    // Delete contract (will cascade to HaloLinks due to onDelete: SetNull)
    await prisma.contract.delete({
      where: { id },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        orgId,
        userId: user.id,
        action: 'CONTRACT_DELETED',
        meta: {
          contractId: id,
          name: contract.name,
        },
      },
    });

    return Response.json({ success: true });
  } catch (error) {
    console.error('Error deleting contract:', error);
    return Response.json({ error: 'Failed to delete contract' }, { status: 500 });
  }
}
