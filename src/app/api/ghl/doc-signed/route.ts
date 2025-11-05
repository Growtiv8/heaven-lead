import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  sendEmail,
  buildRecipientConfirmationEmail,
  buildFinderConfirmationEmail,
} from "@/lib/email";
import { generateVCard, getVCardFilename } from "@/lib/vcard";

/**
 * HighLevel Webhook Receiver
 * Triggered when a document is signed/completed
 * Pattern: Document Signed → Deal.status = ACCEPTED → Emails with contact info sent
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Verify signature (stub - implement in production)
    // const isValid = verifyWebhookSignature(
    //   await request.text(),
    //   request.headers.get("x-ghl-signature") || "",
    //   process.env.HL_WEBHOOK_SECRET!
    // );
    // if (!isValid) return Response.json({ error: "Unauthorized" }, { status: 401 });

    // Extract document status
    const { documentId, status, contactEmail } = body;

    if (status !== "signed" && status !== "completed") {
      return Response.json({ ok: true }); // Ignore other statuses
    }

    // Find deal by HL document ID OR find HaloLink and create Deal if needed
    let deal = await prisma.deal.findFirst({
      where: { hlDocumentId: documentId },
      include: { receiverOrg: true, haloLink: true },
    });

    let haloLink = deal?.haloLink || null;

    if (!deal) {
      // Find HaloLink by document ID
      haloLink = await prisma.haloLink.findFirst({
        where: { hlDocumentId: documentId },
      });

      if (!haloLink) {
        return Response.json({ ok: true });
      }

      // Generate deal code
      const dealCount = await prisma.deal.count({
        where: { receiverOrgId: haloLink.receiverOrgId },
      });
      const dealCode = `DL-${new Date().getFullYear()}-${String(dealCount + 1).padStart(3, "0")}-${documentId.slice(-3).toUpperCase()}`;

      // Create Deal record
      deal = await prisma.deal.create({
        data: {
          code: dealCode,
          haloLinkId: haloLink.id,
          lane: haloLink.lane,
          state: haloLink.state,
          receiverOrgId: haloLink.receiverOrgId,
          status: "ACCEPTED",
          hlDocumentId: documentId,
          compModel: "RECORD_ONLY", // Default for MVP - would be configured per link
        },
        include: { receiverOrg: true },
      });
    } else {
      // Update existing deal status to ACCEPTED
      deal = await prisma.deal.update({
        where: { id: deal.id },
        data: {
          status: "ACCEPTED",
          hlDocumentId: documentId,
          updatedAt: new Date(),
        },
        include: { receiverOrg: true },
      });
    }

    // Update HaloLink status and signature info
    if (haloLink) {
      await prisma.haloLink.update({
        where: { id: haloLink.id },
        data: {
          status: "ACCEPTED",
          signedAt: new Date(),
          signerEmail: contactEmail || haloLink.recipientEmail,
        },
      });

      // Generate vCard for finder (to send to recipient)
      const finderVCard = generateVCard({
        name: haloLink.finderName,
        email: haloLink.finderEmail,
        phone: haloLink.finderPhone,
        company: haloLink.finderCompany,
        title: haloLink.finderTitle,
      });

      const finderVCardBuffer = Buffer.from(finderVCard, 'utf-8');

      // Generate vCard for recipient (to send to finder)
      const recipientVCard = generateVCard({
        name: haloLink.recipientName,
        email: haloLink.recipientEmail,
        phone: haloLink.recipientPhone || "",
      });

      const recipientVCardBuffer = Buffer.from(recipientVCard, 'utf-8');

      // Step 1: Send confirmation email to RECIPIENT with finder's contact
      try {
        await sendEmail({
          to: haloLink.recipientEmail,
          subject: `✓ Introduction Accepted - ${haloLink.finderName}`,
          html: buildRecipientConfirmationEmail({
            recipientName: haloLink.recipientName,
            finderName: haloLink.finderName,
            finderTitle: haloLink.finderTitle,
            finderCompany: haloLink.finderCompany,
            finderEmail: haloLink.finderEmail,
            finderPhone: haloLink.finderPhone,
          }),
          attachments: [
            {
              filename: getVCardFilename(haloLink.finderName),
              content: finderVCardBuffer,
              contentType: 'text/vcard',
            },
          ],
        });

        await prisma.auditLog.create({
          data: {
            dealId: deal.id,
            orgId: deal.receiverOrgId,
            action: "EMAIL_SENT_RECIPIENT_CONFIRMATION",
            meta: { recipientEmail: haloLink.recipientEmail },
          },
        }).catch(() => {
          // Ignore audit failures
        });
      } catch (error) {
        console.error("Failed to send recipient confirmation email:", error);
      }

      // Step 2: Send confirmation email to FINDER with recipient's contact
      try {
        await sendEmail({
          to: haloLink.finderEmail,
          subject: `✓ Introduction Accepted - ${haloLink.recipientName}`,
          html: buildFinderConfirmationEmail({
            finderName: haloLink.finderName,
            recipientName: haloLink.recipientName,
            recipientEmail: haloLink.recipientEmail,
            recipientPhone: haloLink.recipientPhone || "",
          }),
          attachments: [
            {
              filename: getVCardFilename(haloLink.recipientName),
              content: recipientVCardBuffer,
              contentType: 'text/vcard',
            },
          ],
        });

        await prisma.auditLog.create({
          data: {
            dealId: deal.id,
            orgId: deal.receiverOrgId,
            action: "EMAIL_SENT_FINDER_CONFIRMATION",
            meta: { finderEmail: haloLink.finderEmail },
          },
        }).catch(() => {
          // Ignore audit failures
        });
      } catch (error) {
        console.error("Failed to send finder confirmation email:", error);
      }
    }

    // Log main audit event
    await prisma.auditLog.create({
      data: {
        dealId: deal.id,
        orgId: deal.receiverOrgId,
        action: "DEAL_ACCEPTED_VIA_HL",
        meta: {
          documentId,
          hlStatus: status,
          contactEmail,
        },
      },
    }).catch(() => {
      // Ignore audit failures
    });

    return Response.json({ ok: true });
  } catch (error) {
    console.error("HL webhook error:", error);
    return Response.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
