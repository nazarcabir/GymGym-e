import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = "nazar.admin@gymgyme.com";
  const password = "Admin123!*";
  
  const hashedPassword = await bcrypt.hash(password, 10);
  
  const user = await prisma.user.upsert({
    where: { email },
    update: {
      password: hashedPassword,
      role: "ADMIN"
    },
    create: {
      name: "Nazar Admin",
      email,
      password: hashedPassword,
      role: "ADMIN"
    }
  });

  console.log("Admin created:", user.email);
}

main().finally(() => prisma.$disconnect());
