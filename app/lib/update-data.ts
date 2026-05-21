import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const classes = [
    {
      slug: "hiit-burn",
      data: {
        instructor: "Coach Aras",
        instructorRole: "High-Performance Coach",
        instructorExp: "12+ Yıl",
        instructorBio: "Eski profesyonel atlet. Fizyolojini ve psikolojini birleştirerek sana 'pes etme' kelimesini unutturacak.",
        instructorMotto: "Zihin yorulmadan beden pes etmez.",
        idealStudent: "Yüksek verimlilik ve mental dayanıklılık arayan 25-45 yaş profesyoneller.",
        calories: 800
      }
    },
    {
      slug: "kick-boxing",
      data: {
        instructor: "Sensei Selin",
        instructorRole: "Elite Martial Arts Master",
        instructorExp: "10+ Yıl",
        instructorBio: "10 yıllık dövüş sanatları tecrübesiyle, vuruş tekniklerini zarafetle birleştiriyor. Sert ama disiplinli bir yol gösterici.",
        instructorMotto: "Gözlerini hedeften asla ayırma.",
        idealStudent: "Zihinsel odaklanma ve teknik hassasiyet arayan 20-40 yaş arası bireyler.",
        calories: 700
      }
    },
    {
      slug: "spinning-vibe",
      data: {
        instructor: "DJ Coach Mert",
        instructorRole: "Sonic Athlete Architect",
        instructorExp: "8+ Yıl",
        instructorBio: "Profesyonel DJ ve spinning eğitmeni. Senin için hazırladığı özel setlerle nabzını müziğe göre yönetecek.",
        instructorMotto: "Kalbinin ritmini takip et.",
        idealStudent: "Müzikle deşarj olmak isteyen, topluluk enerjisinden beslenen 18-35 yaş dinamik kitle.",
        calories: 600
      }
    }
  ];

  for (const item of classes) {
    await prisma.class.updateMany({
      where: { slug: { contains: item.slug.split('-')[0] } }, // Slug tam tutmayabilir diye kısmi eşleşme
      data: item.data
    });
  }

  console.log("Ders bilgileri başarıyla güncellendi! ✅");
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
