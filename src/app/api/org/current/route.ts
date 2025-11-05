import { getServerSession } from "next-auth/next";
import { prisma } from "@/lib/prisma";
import { authConfig } from "@/lib/auth";

/**
 * GET /api/org/current
 * Get or create the current user's organization
 */
export async function GET() {
  try {
    const session = await getServerSession(authConfig);

    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    // Try to find existing org membership
    const membership = await prisma.orgMembership.findFirst({
      where: { userId: user.id },
    });

    if (membership) {
      const org = await prisma.org.findUnique({
        where: { id: membership.orgId },
      });
      return Response.json(org);
    }

    // Create default org for user
    const org = await prisma.org.create({
      data: {
        name: `${user.name || "User"}'s Organization`,
        memberships: {
          create: {
            userId: user.id,
            role: "OWNER",
          },
        },
      },
    });

    return Response.json(org);
  } catch (error) {
    console.error("Get current org error:", error);
    return Response.json(
      { error: "Failed to get organization" },
      { status: 500 }
    );
  }
}
