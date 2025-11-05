import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL!;
  const pw = process.env.ADMIN_PASSWORD!;
  const hash = await bcrypt.hash(pw, 10);
  await prisma.user.upsert({
    where: { email },
    update: { passwordHash: hash },
    create: { email, passwordHash: hash, name: "Admin" },
  });
  console.log("Seeded admin:", email);
}
main().finally(()=>prisma.$disconnect());
