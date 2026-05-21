import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function check() {
  const user = await prisma.user.findUnique({
    where: { email: "nazarcabir114@gmail.com" },
    include: {
      bookings: {
        include: { class: true }
      }
    }
  });

  if (!user) {
    console.log("Kullanıcı bulunamadı.");
  } else {
    console.log(`Kullanıcı: ${user.name}`);
    console.log(`Rezervasyon Sayısı: ${user.bookings.length}`);
    console.log(JSON.stringify(user.bookings, null, 2));
  }
}

check().finally(() => prisma.$disconnect());
