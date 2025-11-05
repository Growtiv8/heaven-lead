import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    // Check database connectivity
    await prisma.$queryRaw`SELECT 1`;
    return Response.json({ ok: true, timestamp: new Date().toISOString() });
  } catch {
    return Response.json(
      { ok: false, error: "Database connection failed" },
      { status: 503 }
    );
  }
}
