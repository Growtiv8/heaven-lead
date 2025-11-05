import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";

const CreateContactSchema = z.object({
  name: z.string().min(1).max(255),
  email: z.string().email(),
  phone: z.string().min(1).max(20),
  company: z.string().max(255).optional(),
  title: z.string().max(255).optional(),
  photoUrl: z.string().url().optional(),
});

/**
 * GET /api/contacts
 * List all contacts for the current user's org
 */
export async function GET() {
  try {
    const session = await getServerSession();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = session.user as { id: string; email: string };

    // Get user's org
    const membership = await prisma.orgMembership.findFirst({
      where: { userId: user.id },
    });

    if (!membership) {
      return Response.json({ error: "No org found" }, { status: 404 });
    }

    // Get all contacts for this org
    const contacts = await prisma.contact.findMany({
      where: { orgId: membership.orgId },
      orderBy: { createdAt: "desc" },
    });

    return Response.json(contacts);
  } catch (error) {
    console.error("Get contacts error:", error);
    return Response.json(
      { error: "Failed to fetch contacts" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/contacts
 * Create a new contact
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = session.user as { id: string; email: string };
    const body = await request.json();
    const input = CreateContactSchema.parse(body);

    // Get user's org
    const membership = await prisma.orgMembership.findFirst({
      where: { userId: user.id },
    });

    if (!membership) {
      return Response.json({ error: "No org found" }, { status: 404 });
    }

    // Check if contact already exists (unique constraint: orgId + email)
    const existing = await prisma.contact.findUnique({
      where: {
        orgId_email: {
          orgId: membership.orgId,
          email: input.email,
        },
      },
    });

    if (existing) {
      return Response.json(
        { error: "Contact with this email already exists" },
        { status: 409 }
      );
    }

    // Create contact
    const contact = await prisma.contact.create({
      data: {
        orgId: membership.orgId,
        name: input.name,
        email: input.email,
        phone: input.phone,
        company: input.company,
        title: input.title,
        photoUrl: input.photoUrl,
      },
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        orgId: membership.orgId,
        userId: user.id,
        action: "CONTACT_CREATED",
        meta: { contactId: contact.id, contactEmail: contact.email },
      },
    }).catch(() => {
      // Ignore audit failures
    });

    return Response.json(contact, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Validation failed", issues: error.issues },
        { status: 400 }
      );
    }
    console.error("Create contact error:", error);
    return Response.json(
      { error: "Failed to create contact" },
      { status: 500 }
    );
  }
}
