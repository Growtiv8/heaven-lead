import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";

const UpdateContactSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  email: z.string().email().optional(),
  phone: z.string().min(1).max(20).optional(),
  company: z.string().max(255).optional(),
  title: z.string().max(255).optional(),
  photoUrl: z.string().url().optional(),
});

/**
 * GET /api/contacts/[id]
 * Get a specific contact
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = session.user as { id: string; email: string };
    const { id } = params;

    // Get user's org
    const membership = await prisma.orgMembership.findFirst({
      where: { userId: user.id },
    });

    if (!membership) {
      return Response.json({ error: "No org found" }, { status: 404 });
    }

    // Get contact (verify it belongs to user's org)
    const contact = await prisma.contact.findFirst({
      where: {
        id,
        orgId: membership.orgId,
      },
    });

    if (!contact) {
      return Response.json({ error: "Contact not found" }, { status: 404 });
    }

    return Response.json(contact);
  } catch (error) {
    console.error("Get contact error:", error);
    return Response.json(
      { error: "Failed to fetch contact" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/contacts/[id]
 * Update a contact
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = session.user as { id: string; email: string };
    const { id } = params;
    const body = await request.json();
    const input = UpdateContactSchema.parse(body);

    // Get user's org
    const membership = await prisma.orgMembership.findFirst({
      where: { userId: user.id },
    });

    if (!membership) {
      return Response.json({ error: "No org found" }, { status: 404 });
    }

    // Verify contact exists and belongs to org
    const existing = await prisma.contact.findFirst({
      where: {
        id,
        orgId: membership.orgId,
      },
    });

    if (!existing) {
      return Response.json({ error: "Contact not found" }, { status: 404 });
    }

    // Update contact
    const contact = await prisma.contact.update({
      where: { id },
      data: input,
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        orgId: membership.orgId,
        userId: user.id,
        action: "CONTACT_UPDATED",
        meta: { contactId: contact.id, contactEmail: contact.email },
      },
    }).catch(() => {
      // Ignore audit failures
    });

    return Response.json(contact);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Validation failed", issues: error.issues },
        { status: 400 }
      );
    }
    console.error("Update contact error:", error);
    return Response.json(
      { error: "Failed to update contact" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/contacts/[id]
 * Delete a contact
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = session.user as { id: string; email: string };
    const { id } = params;

    // Get user's org
    const membership = await prisma.orgMembership.findFirst({
      where: { userId: user.id },
    });

    if (!membership) {
      return Response.json({ error: "No org found" }, { status: 404 });
    }

    // Verify contact exists and belongs to org
    const existing = await prisma.contact.findFirst({
      where: {
        id,
        orgId: membership.orgId,
      },
    });

    if (!existing) {
      return Response.json({ error: "Contact not found" }, { status: 404 });
    }

    // Delete contact
    await prisma.contact.delete({
      where: { id },
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        orgId: membership.orgId,
        userId: user.id,
        action: "CONTACT_DELETED",
        meta: { contactId: id, contactEmail: existing.email },
      },
    }).catch(() => {
      // Ignore audit failures
    });

    return Response.json({ success: true });
  } catch (error) {
    console.error("Delete contact error:", error);
    return Response.json(
      { error: "Failed to delete contact" },
      { status: 500 }
    );
  }
}
