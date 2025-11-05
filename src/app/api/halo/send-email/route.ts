import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";

/**
 * POST /api/halo/send-email
 * Send the HaloLink to the recipient via email (MVP: logs email content)
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { slug } = await request.json();

    if (!slug) {
      return Response.json({ error: "Slug required" }, { status: 400 });
    }

    // Fetch the HaloLink
    const haloLink = await prisma.haloLink.findUnique({
      where: { slug },
      include: {
        receiverOrg: true,
      },
    });

    if (!haloLink) {
      return Response.json({ error: "Link not found" }, { status: 404 });
    }

    // Verify ownership
    const user = session.user as { id: string; email: string };
    const membership = await prisma.orgMembership.findUnique({
      where: {
        userId_orgId: {
          userId: user.id,
          orgId: haloLink.receiverOrgId,
        },
      },
    });

    if (!membership) {
      return Response.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Build email content
    const publicUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/h/${slug}`;
    const expiryDate = new Date(haloLink.expiresAt || new Date()).toLocaleDateString();

    const emailContent = {
      to: haloLink.recipientEmail,
      subject: `Introduction: ${haloLink.lane} Referral in ${haloLink.state}`,
      recipientName: haloLink.recipientName,
      recipientPhone: haloLink.recipientPhone,
      body: {
        intro: `You've been invited to participate in a professional referral introduction.`,
        details: {
          lane: haloLink.lane,
          state: haloLink.state,
          finderDisplay: haloLink.finderDisplay,
        },
        terms: haloLink.termsJson,
        actionUrl: publicUrl,
        expiresAt: expiryDate,
      },
      plaintext: `
INTRODUCTION REFERRAL

Lane: ${haloLink.lane}
State: ${haloLink.state}
From: ${haloLink.finderDisplay}

TERMS & CONDITIONS:
${
  typeof haloLink.termsJson === 'object' &&
  haloLink.termsJson &&
  'terms' in haloLink.termsJson &&
  Array.isArray((haloLink.termsJson as any).terms)
    ? (haloLink.termsJson as any).terms.map((t: string) => `• ${t}`).join('\n')
    : 'Standard referral agreement applies'
}

TO ACCEPT THIS INTRODUCTION:
1. Visit: ${publicUrl}
2. Review the referral details
3. Click "Sign & Reveal Contact"
4. The contact information will be revealed
5. You'll receive confirmation via email

This link expires on: ${expiryDate}

Questions? Reply to this email.
      `.trim(),
    };

    // Log audit event
    await prisma.auditLog.create({
      data: {
        orgId: haloLink.receiverOrgId,
        action: "HALO_LINK_EMAIL_SENT",
        meta: { slug, recipientEmail: haloLink.recipientEmail },
      },
    }).catch(() => {
      // Ignore audit failures
    });

    // TODO: In production, actually send email here via SendGrid, Mailgun, etc.
    // Email preparation for sending

    // Return what would be sent
    return Response.json({
      success: true,
      message: `Email prepared for ${haloLink.recipientEmail}`,
      email: emailContent,
    });
  } catch (error) {
    console.error("Send email error:", error);
    return Response.json(
      { error: "Failed to send email" },
      { status: 500 }
    );
  }
}
