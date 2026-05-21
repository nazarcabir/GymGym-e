import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function updateBalance() {
  const email = "user@gymgyme.com";
  await prisma.user.update({
    where: { email },
    data: { balance: 10000 }
  });
  console.log(`Updated balance for ${email} to 10000 TL`);
}

updateBalance()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
