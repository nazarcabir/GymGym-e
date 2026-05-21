
import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  // Update Murat Kaya
  await prisma.instructor.updateMany({
    where: { name: "Murat Kaya" },
    data: {
      bio: "15 yıllık spor geçmişi ile Murat, fonksiyonel antrenman ve güç geliştirme konularında uzmandır. Sayısız sporcunun hedeflerine ulaşmasında rehberlik etmiştir.",
      role: "Baş Antrenör & Güç Koçu",
      experience: "15+ Yıl",
      motto: "Sınırlarını aşmak senin elinde.",
      image: "/images/instructors/coach1.png"
    }
  })

  // Update Selin Aksoy
  await prisma.instructor.updateMany({
    where: { name: "Selin Aksoy" },
    data: {
      bio: "Yoga ve pilatesin ruhsal ve fiziksel dengesini birleştiren Selin, esneklik ve zihin-beden bütünlüğü üzerine odaklanır.",
      role: "Yoga & Pilates Uzmanı",
      experience: "10+ Yıl",
      motto: "Huzur hareketle başlar.",
      image: "/images/instructors/coach2.png"
    }
  })

  // Update Ahmet Yılmaz
  await prisma.instructor.updateMany({
    where: { name: "Ahmet Yılmaz" },
    data: {
      bio: "Crossfit ve yüksek yoğunluklu interval antrenmanlarda uzman olan Ahmet, dayanıklılığınızı en üst seviyeye çıkarmak için burada.",
      role: "Performans & Crossfit Koçu",
      experience: "12+ Yıl",
      motto: "Asla pes etme, her gün daha iyisini yap.",
      image: "/images/instructors/coach3.png"
    }
  })

  console.log("Instructors updated successfully!")
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect())
