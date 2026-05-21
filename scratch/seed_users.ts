import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const users = [
    { name: "Nazar", email: "nazar@example.com", role: "USER" },
    { name: "Demo User", email: "demo@example.com", role: "USER" },
    { name: "Ahmet Yılmaz", email: "ahmet@gymgym.com", role: "USER" },
    { name: "Ayşe Demir", email: "ayse@gymgym.com", role: "USER" },
    { name: "Caner Öz", email: "caner@gymgym.com", role: "USER" }
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        ...u,
        password: "password123" // In real app, this should be hashed
      }
    });
  }

  console.log("Seed complete: 5 demo users added.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
