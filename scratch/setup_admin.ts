import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = "admin@gymgyme.com";
  const password = "Admin123!*";
  const hashedPassword = await bcrypt.hash(password, 10);

  const admin = await prisma.user.upsert({
    where: { email },
    update: {
      password: hashedPassword,
      role: "ADMIN",
      name: "Sistem Yöneticisi"
    },
    create: {
      email,
      password: hashedPassword,
      role: "ADMIN",
      name: "Sistem Yöneticisi"
    }
  });

  console.log("Yönetici hesabı başarıyla güncellendi/oluşturuldu.");
  console.log("Email:", email);
  console.log("Şifre:", password);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
