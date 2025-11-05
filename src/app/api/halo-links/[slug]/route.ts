import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/halo-links/[slug]
 * Fetch a HaloLink by slug for public display
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const { slug } = params;

    if (!slug || typeof slug !== "string") {
      return Response.json({ error: "Invalid slug" }, { status: 400 });
    }

    const haloLink = await prisma.haloLink.findUnique({
      where: { slug },
      select: {
        id: true,
        slug: true,
        lane: true,
        state: true,
        finderDisplay: true,
        finderName: true,
        finderEmail: true,
        finderPhone: true,
        finderCompany: true,
        finderTitle: true,
        termsJson: true,
        status: true,
        hlDocumentId: true,
        publicLink: true,
        expiresAt: true,
      },
    });

    if (!haloLink) {
      return Response.json(
        { error: "Link not found" },
        { status: 404 }
      );
    }

    // Check if expired
    if (haloLink.expiresAt && new Date() > new Date(haloLink.expiresAt)) {
      return Response.json(
        { error: "Link expired", status: "EXPIRED" },
        { status: 410 }
      );
    }

    // Log audit event for view (optional - can comment out if too noisy)
    await prisma.auditLog.create({
      data: {
        action: "HALO_LINK_VIEWED",
        meta: { slug },
      },
    }).catch(() => {
      // Ignore audit failures
    });

    return Response.json(haloLink);
  } catch (error) {
    console.error("Halo link fetch error:", error);
    return Response.json(
      { error: "Failed to fetch link" },
      { status: 500 }
    );
  }
}
