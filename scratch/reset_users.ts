import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Deleting existing USER role users to reset IDs...");
  await prisma.user.deleteMany({ where: { role: 'USER' } });

  const users = [
    { name: "Demo User", email: "demo@example.com" },
    { name: "Ahmet Yılmaz", email: "ahmet@gymgym.com" },
    { name: "Ayşe Demir", email: "ayse@gymgym.com" },
    { name: "Caner Öz", email: "caner@gymgym.com" },
    { name: "Burak Taş", email: "burak@gymgym.com" }
  ];

  const hashedPassword = await bcrypt.hash("password123", 10);

  for (const u of users) {
    await prisma.user.create({
      data: {
        ...u,
        role: "USER",
        password: hashedPassword
      }
    });
  }

  console.log("Seed complete: New users created with fresh UUIDs.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
