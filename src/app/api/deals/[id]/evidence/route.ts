import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { uploadFile } from "@/lib/storage";

const EvidenceUploadSchema = z.object({
  kind: z.enum(["CDA", "INVOICE", "SIGN_PAYMENT_RECEIPT", "OTHER"]),
  dealId: z.string(),
});

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;
    const kind = formData.get("kind") as string;
    const dealId = formData.get("dealId") as string;

    // Validate input
    const input = EvidenceUploadSchema.parse({ kind, dealId });

    if (!file) {
      return Response.json(
        { error: "No file provided" },
        { status: 400 }
      );
    }

    // Verify deal exists
    const deal = await prisma.deal.findUnique({
      where: { id: input.dealId },
      include: { receiverOrg: true },
    });

    if (!deal) {
      return Response.json(
        { error: "Deal not found" },
        { status: 404 }
      );
    }

    // Upload file to Supabase
    const fileName = `${deal.code}-${input.kind}-${Date.now()}.${file.name.split(".").pop()}`;
    const uploadResult = await uploadFile({
      bucket: "evidence",
      path: `deals/${deal.id}/${fileName}`,
      file,
      contentType: file.type,
    });

    // Create evidence record
    const evidence = await prisma.evidence.create({
      data: {
        dealId: input.dealId,
        kind: input.kind,
        fileUrl: uploadResult.url,
        fileName: file.name,
        status: "UPLOADED",
      },
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        dealId: input.dealId,
        orgId: deal.receiverOrgId,
        action: "EVIDENCE_UPLOADED",
        meta: {
          kind: input.kind,
          fileName: file.name,
          fileSize: file.size,
        },
      },
    });

    return Response.json({
      id: evidence.id,
      fileUrl: evidence.fileUrl,
      status: evidence.status,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Validation failed", issues: error.issues },
        { status: 400 }
      );
    }
    console.error("Evidence upload failed:", error);
    return Response.json(
      { error: "Upload failed" },
      { status: 500 }
    );
  }
}
