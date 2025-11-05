import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createPayout } from "@/lib/stripe";
import { isEligibleForPayout, requiresBrokerCDA, isRecordOnly } from "@/lib/rules";

const PayoutRequestSchema = z.object({
  dealId: z.string(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const input = PayoutRequestSchema.parse(body);

    // Fetch deal with all related data
    const deal = await prisma.deal.findUnique({
      where: { id: input.dealId },
      include: {
        finderOrg: { include: { billing: true } },
        receiverOrg: true,
        evidence: true,
      },
    });

    if (!deal) {
      return Response.json(
        { error: "Deal not found" },
        { status: 404 }
      );
    }

    // Check if deal is already paid
    if (deal.status === "PAID" || deal.status === "MARK_PAID") {
      return Response.json(
        { error: "Deal already paid" },
        { status: 400 }
      );
    }

    // Parse rules evaluation
    const rulesResult = deal.rulesEvaluation
      ? JSON.parse(deal.rulesEvaluation as any)
      : null;

    if (!rulesResult) {
      return Response.json(
        { error: "Deal not evaluated for compliance" },
        { status: 400 }
      );
    }

    // ===== RECORD_ONLY: No payout =====
    if (isRecordOnly(rulesResult)) {
      return Response.json({
        allowed: false,
        reason: rulesResult.reason,
        mode: "RECORD_ONLY",
        message: "This deal is record-only; no payout can be processed",
      });
    }

    // ===== BROKER_SPLIT: Requires CDA proof =====
    if (requiresBrokerCDA(rulesResult)) {
      const hasCDA = deal.evidence.some((e) => e.kind === "CDA");
      if (!hasCDA) {
        return Response.json({
          allowed: false,
          reason: rulesResult.reason,
          mode: "BROKER_SPLIT",
          message:
            "CDA proof required before payout; upload evidence and mark paid",
        });
      }
      // For BROKER_SPLIT, use Mark-Paid workflow
      return Response.json({
        allowed: false,
        mode: "BROKER_SPLIT",
        message: "Use Mark-Paid workflow for broker splits",
        markPaidUrl: `/api/deals/${deal.id}/mark-paid`,
      });
    }

    // ===== PAID: Process payout =====
    if (!isEligibleForPayout(rulesResult)) {
      return Response.json(
        { error: "Deal not eligible for payout" },
        { status: 400 }
      );
    }

    if (!deal.finderOrg?.billing?.stripeId) {
      return Response.json(
        { error: "Finder org missing Stripe account" },
        { status: 400 }
      );
    }

    if (!deal.compParams) {
      return Response.json(
        { error: "Deal missing compensation parameters" },
        { status: 400 }
      );
    }

    const compParams = deal.compParams as any;
    const amount = Math.round(compParams.amount || 0);

    if (amount <= 0) {
      return Response.json(
        { error: "Invalid payout amount" },
        { status: 400 }
      );
    }

    // Create payout
    const payout = await createPayout({
      destinationAccountId: deal.finderOrg.billing.stripeId,
      amount,
      description: `Heaven Lead payout for deal ${deal.code}`,
    });

    // Update deal status
    await prisma.deal.update({
      where: { id: deal.id },
      data: {
        status: "PAID",
      },
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        dealId: deal.id,
        orgId: deal.receiverOrgId,
        action: "PAYOUT_INITIATED",
        meta: {
          amount,
          payoutId: payout.id,
          stripeAccountId: deal.finderOrg.billing.stripeId,
        },
      },
    });

    return Response.json({
      allowed: true,
      mode: "PAID",
      payoutId: payout.id,
      amount,
      status: payout.status,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Validation failed", issues: error.issues },
        { status: 400 }
      );
    }
    console.error("Payout processing failed:", error);
    return Response.json(
      { error: "Payout processing failed" },
      { status: 500 }
    );
  }
}
