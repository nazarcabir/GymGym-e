
import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  // 1. Kickboks kategorisi oluştur
  const kickboksCat = await prisma.category.upsert({
    where: { slug: 'kickboks' },
    update: {},
    create: {
      name: 'Kickboks',
      slug: 'kickboks',
      description: 'Disiplin, güç ve kondisyonun birleştiği dövüş sanatı.',
      image: '/images/categories/kickboks.png', // Placeholder if not exists
      level: 'orta'
    }
  })

  const hiitCat = await prisma.category.findUnique({ where: { slug: 'hiit' } })
  const pilatesCat = await prisma.category.findUnique({ where: { slug: 'pilates' } })

  // 2. Yeni Dersleri ve Eğitmenleri ekle
  
  // Kickboks
  await prisma.class.create({
    data: {
      name: 'Kickboks Pro',
      slug: 'kickboks-pro',
      description: 'Teknik ve kondisyonun ön planda olduğu, her seviyeye uygun kickboks antrenmanı.',
      duration: 60,
      capacity: 15,
      instructor: {
        create: {
          name: 'Caner Demir',
          bio: 'Milli sporcu geçmişiyle Caner, savunma sanatları ve yüksek yoğunluklu kondisyon konusunda uzmandır.',
          role: 'Kickboks & Muay Thai Koçu',
          experience: '12+ Yıl',
          motto: 'En büyük rakibin sensin.',
          image: '/images/instructors/coach4.png',
        }
      },
      image: '/images/categories/kickboks.png',
      category: { connect: { id: kickboksCat.id } },
      level: 'orta',
      points: 20
    }
  })

  // HIIT
  if (hiitCat) {
    await prisma.class.create({
      data: {
        name: 'HIIT Fire',
        slug: 'hiit-fire',
        description: 'Yağ yakımını maksimize eden, kısa molalarla dolu patlayıcı antrenman.',
        duration: 45,
        capacity: 20,
        instructor: {
          create: {
            name: 'Zeynep Yılmaz',
            bio: 'Enerjisi ve motivasyonuyla Zeynep, sınırlarını zorlaman için seni bekliyor.',
            role: 'HIIT & Fonksiyonel Trainer',
            experience: '8+ Yıl',
            motto: 'Terlemeden zafer olmaz.',
            image: '/images/instructors/coach5.png',
          }
        },
        image: '/images/categories/hiit.png',
        category: { connect: { id: hiitCat.id } },
        level: 'zor',
        points: 15
      }
    })
  }

  // Pilates
  if (pilatesCat) {
    await prisma.class.create({
      data: {
        name: 'Reformer Pilates Plus',
        slug: 'reformer-pilates-plus',
        description: 'Vücut duruşunu düzelten, core bölgesini güçlendiren ileri seviye pilates.',
        duration: 50,
        capacity: 8,
        instructor: {
          create: {
            name: 'Melisa Aksoy',
            bio: 'Anatomi ve doğru postür üzerine uzmanlaşmış Melisa ile vücudunu yeniden keşfet.',
            role: 'Klinik Pilates Uzmanı',
            experience: '10+ Yıl',
            motto: 'Vücudun senin tapınağındır.',
            image: '/images/instructors/coach6.png',
          }
        },
        image: '/images/categories/pilates.png',
        category: { connect: { id: pilatesCat.id } },
        level: 'orta',
        points: 25
      }
    })
  }

  console.log('Classes and instructors added successfully!')
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect())
