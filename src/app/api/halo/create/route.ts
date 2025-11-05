import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createHighLevelDocument } from "@/lib/highlevel";
import { sendEmail, buildRecipientIntroEmail, buildRecipientIntroText, buildFinderWarmIntroEmail, buildFinderWarmIntroText } from "@/lib/email";
import crypto from "crypto";

const CreateHaloLinkSchema = z.object({
  lane: z.enum(["CRE", "B2B", "LAW", "RIA", "RESIDENTIAL_RE", "OTHER"]),
  state: z.string().min(2).max(2),
  receiverOrgId: z.string(),
  finderDisplay: z.string().min(1).max(255),
  // Recipient info
  recipientName: z.string().min(1).max(255),
  recipientEmail: z.string().email(),
  recipientPhone: z.string().max(20).optional(),
  // Finder info
  finderName: z.string().min(1).max(255),
  finderEmail: z.string().email(),
  finderPhone: z.string().min(1).max(20),
  finderCompany: z.string().max(255).optional(),
  finderTitle: z.string().max(255).optional(),
  // Contract (optional)
  contractId: z.string().optional(),
  // Terms & options
  terms: z.record(z.string(), z.any()).optional(),
  hlTemplateId: z.string().optional(),
  sendWarmIntro: z.boolean().optional().default(true),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const input = CreateHaloLinkSchema.parse(body);

    // Generate unique slug
    const slug = crypto.randomBytes(6).toString("hex");

    // Verify receiver org exists
    const receiverOrg = await prisma.org.findUnique({
      where: { id: input.receiverOrgId },
    });

    if (!receiverOrg) {
      return Response.json(
        { error: "Receiver organization not found" },
        { status: 404 }
      );
    }

    // Step 1: Create HighLevel document for e-signature
    let hlDocumentId: string | undefined;
    let publicLink: string | undefined;

    try {
      const hlDoc = await createHighLevelDocument({
        templateId: input.hlTemplateId || "template_1",
        recipientName: input.recipientName,
        recipientEmail: input.recipientEmail,
        finderName: input.finderName,
        finderEmail: input.finderEmail,
        lane: input.lane,
        state: input.state,
        terms: input.terms,
      });

      hlDocumentId = hlDoc.documentId;
      publicLink = hlDoc.publicLink;
    } catch (error) {
      console.error("Failed to create HighLevel document:", error);
      // Don't fail the whole request if HL fails
    }

    // Step 2: Create HaloLink in database
    const haloLink = await prisma.haloLink.create({
      data: {
        slug,
        lane: input.lane,
        state: input.state,
        receiverOrgId: input.receiverOrgId,
        finderDisplay: input.finderDisplay,
        // Recipient info
        recipientName: input.recipientName,
        recipientEmail: input.recipientEmail,
        recipientPhone: input.recipientPhone || "",
        // Finder info
        finderName: input.finderName,
        finderEmail: input.finderEmail,
        finderPhone: input.finderPhone,
        finderCompany: input.finderCompany,
        finderTitle: input.finderTitle,
        // Contract (optional)
        contractId: input.contractId,
        // Terms & status
        termsJson: input.terms || {},
        status: "SENT",
        sendWarmIntro: input.sendWarmIntro !== false,
        // HighLevel
        hlTemplateId: input.hlTemplateId,
        hlDocumentId,
        publicLink,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      },
    });

    // Step 3: Log audit event for link creation
    await prisma.auditLog.create({
      data: {
        orgId: input.receiverOrgId,
        action: "HALO_LINK_CREATED",
        meta: {
          slug,
          lane: input.lane,
          recipientEmail: input.recipientEmail,
          finderName: input.finderName,
        },
      },
    }).catch(() => {
      // Ignore audit failures
    });

    // Step 4: Send email to recipient
    const publicUrl = `${process.env.NEXTAUTH_URL || "http://localhost:3000"}/h/${slug}`;
    const expiryDate = new Date(haloLink.expiresAt || new Date()).toLocaleDateString();

    try {
      await sendEmail({
        to: input.recipientEmail,
        subject: `You've been introduced to ${input.finderName} (${input.lane}, ${input.state})`,
        html: buildRecipientIntroEmail({
          recipientName: input.recipientName,
          lane: input.lane,
          state: input.state,
          finderDisplay: input.finderDisplay,
          publicUrl,
          expiresAt: expiryDate,
        }),
        text: buildRecipientIntroText({
          recipientName: input.recipientName,
          lane: input.lane,
          state: input.state,
          finderDisplay: input.finderDisplay,
          publicUrl,
          expiresAt: expiryDate,
        }),
      });

      await prisma.auditLog.create({
        data: {
          orgId: input.receiverOrgId,
          action: "HALO_LINK_EMAIL_SENT_RECIPIENT",
          meta: { slug, recipientEmail: input.recipientEmail },
        },
      }).catch(() => {
        // Ignore audit failures
      });
    } catch (error) {
      console.error("Failed to send recipient email:", error);
      // Don't fail the whole request
    }

    // Step 5: Send warm intro email to finder (if enabled)
    if (input.sendWarmIntro) {
      try {
        await sendEmail({
          to: input.finderEmail,
          subject: `Your profile has been shared with ${input.recipientName}`,
          html: buildFinderWarmIntroEmail({
            finderName: input.finderName,
            recipientName: input.recipientName,
            lane: input.lane,
            state: input.state,
          }),
          text: buildFinderWarmIntroText({
            finderName: input.finderName,
            recipientName: input.recipientName,
            lane: input.lane,
            state: input.state,
          }),
        });

        await prisma.auditLog.create({
          data: {
            orgId: input.receiverOrgId,
            action: "HALO_LINK_EMAIL_SENT_FINDER",
            meta: { slug, finderEmail: input.finderEmail },
          },
        }).catch(() => {
          // Ignore audit failures
        });
      } catch (error) {
        console.error("Failed to send finder warm intro email:", error);
        // Don't fail the whole request
      }
    }

    return Response.json({
      slug: haloLink.slug,
      publicLink: publicLink || `${process.env.NEXTAUTH_URL || "http://localhost:3000"}/h/${slug}`,
      expiresAt: haloLink.expiresAt,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Validation failed", issues: error.issues },
        { status: 400 }
      );
    }
    console.error("Halo link creation failed:", error);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
