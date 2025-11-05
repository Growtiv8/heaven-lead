import { NextRequest } from "next/server";
import { z } from "zod";
import { evaluateRules } from "@/lib/rules";
import type { RulesInput } from "@/src/types/rules";

const RulesInputSchema = z.object({
  lane: z.enum(["CRE", "B2B", "LAW", "RIA", "RESIDENTIAL_RE", "OTHER"]),
  state: z.string().min(2).max(2),
  isRespa: z.boolean().optional(),
  isHealthcare: z.boolean().optional(),
  isSecuritiesSuccess: z.boolean().optional(),
  isResidential: z.boolean().optional(),
  licensedPair: z.boolean().optional(),
  viaBD: z.boolean().optional(),
  receiverLicenses: z.array(z.string()).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const input = RulesInputSchema.parse(body);

    const result = evaluateRules(input as RulesInput);

    return Response.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Validation failed", issues: error.issues },
        { status: 400 }
      );
    }
    console.error("Rules evaluation failed:", error);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
