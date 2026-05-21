import { prisma } from "./db.server";
import { sendAwardNotificationEmail } from "./notifications.server";

const AWARD_THRESHOLDS = [
  { threshold: 500, name: "Bronz Sporcu (Küçük Ödül)", type: "small" },
  { threshold: 1000, name: "Gümüş Atlet (Özel Hediye)", type: "special" },
  { threshold: 1500, name: "Altın Üye (Premium Ödül)", type: "premium" },
  { threshold: 2000, name: "Platin VIP (VIP Ödül)", type: "vip" },
];

export async function checkAndGrantAwards(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { 
      bookings: { include: { class: true } },
      awards: true 
    }
  });

  if (!user) return;

  const totalPoints = (user as any).fitPoints || 0;

  for (const award of AWARD_THRESHOLDS) {
    if (totalPoints >= award.threshold) {
      // Ödül zaten verilmiş mi?
      const alreadyHas = user.awards.some(a => a.type === award.type);
      
      if (!alreadyHas) {
        await prisma.award.create({
          data: {
            userId,
            name: award.name,
            type: award.type,
            points: award.threshold
          }
        });

        // Email gönder
        await sendAwardNotificationEmail(user.email, user.name, award.name, totalPoints);
        
        console.log(`🏆 [AWARD GRANTED] User: ${user.email}, Award: ${award.name}`);
      }
    }
  }
}
