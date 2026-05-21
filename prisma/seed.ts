import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function seed() {
  console.log("🌱 Veritabanı seed işlemi başlıyor...");

  // Mevcut verileri temizle
  try {
    await prisma.booking.deleteMany();
    await prisma.class.deleteMany();
    await prisma.instructor.deleteMany();
    await prisma.category.deleteMany();
    await prisma.transaction.deleteMany();
    await prisma.notification.deleteMany();
    await prisma.award.deleteMany();
    await prisma.user.deleteMany();
    console.log("✅ Eski veriler temizlendi.");
  } catch (e) {
    console.log("⚠️ Veri temizleme sırasında hata (normal olabilir):", e);
  }

  // 1. Kategoriler
  const categories = [
    { name: "HIIT", slug: "hiit", description: "Yüksek yoğunluklu interval antrenmanı ile maksimum kalori yakımı.", image: "/images/categories/fitness.png" },
    { name: "Kickbox", slug: "kickbox", description: "Dövüş sanatları teknikleriyle güç ve dayanıklılık kazanın.", image: "/images/kickboks.png" },
    { name: "Spinning", slug: "spinning", description: "Yüksek enerjili müzikler eşliğinde ritmik bisiklet antrenmanı.", image: "/images/spinning.png" },
    { name: "Pilates", slug: "pilates", description: "Esneklik, denge ve merkez bölge gücü üzerine odaklanın.", image: "/images/categories/pilates.png" },
    { name: "Crossfit", slug: "crossfit", description: "Fonksiyonel hareketlerle genel kondisyonunuzu zirveye taşıyın.", image: "/images/categories/crossfit.png" },
    { name: "Yoga", slug: "yoga", description: "Zihin ve beden uyumunu yakalayın, esnekliğinizi artırın.", image: "/images/categories/yoga.png" },
  ];

  for (const cat of categories) {
    await prisma.category.create({ data: cat });
  }

  // 2. Eğitmenler (12 Profesyonel Eğitmen - Hepsi Farklı ve Premium Görseller)
  const instructorData = [
    { name: "Demir Karahan", role: "Master Kickbox Coach", experience: "12+ Yıl", bio: "Eski Milli Sporcu. K-1 disiplininde uluslararası dereceleri bulunmaktadır.", motto: "Sınırlarını Sen Belirlersin.", image: "/images/instructors/demir.png" },
    { name: "Selin Yılmaz", role: "Yoga & Mindfulness Expert", experience: "8+ Yıl", bio: "Hindistan onaylı RYT-500 sertifikalı. Beden ve zihin uyumu uzmanı.", motto: "Nefesin Gücünü Keşfet.", image: "/images/instructors/selin.png" },
    { name: "Caner Özdemir", role: "Crossfit Specialist", experience: "10+ Yıl", bio: "Crossfit Level 3 antrenörü. Olimpik halter teknikleri uzmanı.", motto: "Daha Güçlü, Daha Hızlı.", image: "/images/instructors/caner.png" },
    { name: "Melis Aydın", role: "Senior Pilates Instructor", experience: "7+ Yıl", bio: "Stott Pilates sertifikalı. Postür düzeltme ve rehabilitasyon uzmanı.", motto: "Kontrol Merkezdedir.", image: "/images/instructors/melis.png" },
    { name: "Burak Erdem", role: "HIIT & Cardio Coach", experience: "9+ Yıl", bio: "Fonksiyonel antrenman bilimleri üzerine uzmanlaşmış performans koçu.", motto: "Limitlerini Zorla.", image: "/images/instructors/burak.png" },
    { name: "Arzu Yıldız", role: "Spinning Master Trainer", experience: "6+ Yıl", bio: "Uluslararası Cycle sertifikalı. Ritmik sürüş ve motivasyon ustası.", motto: "Ritime Ayak Uydur.", image: "/images/instructors/arzu.png" },
    { name: "Emre Can", role: "Bodybuilding Pro", experience: "15+ Yıl", bio: "IFBB Pro sertifikalı. Kas gelişimi ve beslenme stratejileri uzmanı.", motto: "Disiplin Her Şeydir.", image: "/images/instructors/emre.png" },
    { name: "Mert Fırat", role: "Boxing Performance Coach", experience: "11+ Yıl", bio: "Boks branşında Türkiye şampiyonlukları bulunan teknik koç.", motto: "Hız ve Teknik.", image: "/images/instructors/mert.png" },
    // Kalan 4 eğitmen için yüksek kaliteli ve farklı stüdyo portreleri (Unsplash)
    { name: "Deniz Aksoy", role: "Zumba & Dance Instructor", experience: "5+ Yıl", bio: "ZIN™ üyesi. Dans ve fitnessi birleştiren eğlenceli seansların mimarı.", motto: "Dans Et, Özgürleş.", image: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?q=80&w=800" },
    { name: "Ece Güler", role: "Functional Training Specialist", experience: "8+ Yıl", bio: "NASM sertifikalı. Günlük yaşam kalitesini artıran antrenman uzmanı.", motto: "Hayat Hareketle Güzel.", image: "https://images.unsplash.com/photo-1594381898411-846e7d193883?q=80&w=800" },
    { name: "Hakan Demir", role: "MMA & Self Defense", experience: "14+ Yıl", bio: "Karışık dövüş sanatları ve yakın savunma teknikleri ustası.", motto: "Hazırlıklı Ol.", image: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=800" },
    { name: "Leyla Şahin", role: "Meditation & Breathwork", experience: "10+ Yıl", bio: "Nefes terapisti ve meditasyon rehberi. İçsel huzur uzmanı.", motto: "Merkezinde Kal.", image: "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?q=80&w=800" },
  ];

  for (const data of instructorData) {
    await prisma.instructor.create({ data });
  }

  const dbInstructors = await prisma.instructor.findMany();
  const dbCategories = await prisma.category.findMany();

  // 3. Dersler (Branşlara göre 12 ders)
  const classes = [
    { name: "Elite Kickbox", price: 350, slug: "elite-kickbox", description: "Teknik ve gücün birleştiği üst düzey dövüş antrenmanı.", duration: 60, capacity: 15, level: "Zor", calories: 800, points: 50, image: "/images/kickboks.png", categoryId: dbCategories.find(c => c.slug === "kickbox")!.id, instructorId: dbInstructors.find(i => i.name === "Demir Karahan")!.id },
    { name: "Power Yoga", price: 250, slug: "power-yoga", description: "Dinamik akışlar ve güç odaklı duruşlar ile esneklik kazanın.", duration: 75, capacity: 20, level: "Orta", calories: 400, points: 30, image: "/images/categories/yoga.png", categoryId: dbCategories.find(c => c.slug === "yoga")!.id, instructorId: dbInstructors.find(i => i.name === "Selin Yılmaz")!.id },
    { name: "Crossfit WOD", price: 350, slug: "crossfit-wod", description: "Günün antrenmanı ile sınırlarını her gün yeniden belirle.", duration: 60, capacity: 12, level: "Zor", calories: 700, points: 45, image: "/images/categories/crossfit.png", categoryId: dbCategories.find(c => c.slug === "crossfit")!.id, instructorId: dbInstructors.find(i => i.name === "Caner Özdemir")!.id },
    { name: "Reformer Pilates", price: 300, slug: "reformer-pilates", description: "Aletli pilates ile derin kas gruplarını aktive edin.", duration: 50, capacity: 8, level: "Orta", calories: 350, points: 35, image: "/images/categories/pilates.png", categoryId: dbCategories.find(c => c.slug === "pilates")!.id, instructorId: dbInstructors.find(i => i.name === "Melis Aydın")!.id },
    { name: "HIIT Blast", price: 250, slug: "hiit-blast", description: "Kısa sürede yüksek nabız ve maksimum yağ yakımı.", duration: 45, capacity: 25, level: "Zor", calories: 600, points: 40, image: "/images/categories/fitness.png", categoryId: dbCategories.find(c => c.slug === "hiit")!.id, instructorId: dbInstructors.find(i => i.name === "Burak Erdem")!.id },
    { name: "Endurance Spin", price: 200, slug: "endurance-spin", description: "Uzun mesafe ve yüksek direnç odaklı bisiklet antrenmanı.", duration: 60, capacity: 30, level: "Zor", calories: 750, points: 45, image: "/images/spinning.png", categoryId: dbCategories.find(c => c.slug === "spinning")!.id, instructorId: dbInstructors.find(i => i.name === "Arzu Yıldız")!.id },
    { name: "Muscle Building", price: 300, slug: "muscle-building", description: "Hipertrofi odaklı, ağırlık antrenmanı teknikleri.", duration: 75, capacity: 15, level: "Orta", calories: 500, points: 40, image: "/images/categories/crossfit.png", categoryId: dbCategories.find(c => c.slug === "crossfit")!.id, instructorId: dbInstructors.find(i => i.name === "Emre Can")!.id },
    { name: "Zumba Party", price: 150, slug: "zumba-party", description: "Eğlenceli dans figürleriyle kalori yakarken stres atın.", duration: 60, capacity: 40, level: "Kolay", calories: 450, points: 25, image: "https://images.unsplash.com/photo-1524594152303-9fd13543fe6e?q=80&w=800", categoryId: dbCategories.find(c => c.slug === "hiit")!.id, instructorId: dbInstructors.find(i => i.name === "Deniz Aksoy")!.id },
    { name: "Pro Boxing", price: 400, slug: "pro-boxing", description: "Ring disiplini ve profesyonel boks teknikleri.", duration: 60, capacity: 10, level: "Zor", calories: 850, points: 55, image: "/images/kickboks.png", categoryId: dbCategories.find(c => c.slug === "kickbox")!.id, instructorId: dbInstructors.find(i => i.name === "Mert Fırat")!.id },
    { name: "Core Strength", price: 200, slug: "core-strength", description: "Güçlü bir merkez bölge için fonksiyonel egzersizler.", duration: 45, capacity: 20, level: "Orta", calories: 300, points: 30, image: "/images/categories/pilates.png", categoryId: dbCategories.find(c => c.slug === "pilates")!.id, instructorId: dbInstructors.find(i => i.name === "Ece Güler")!.id },
    { name: "MMA Basics", price: 350, slug: "mma-basics", description: "Dövüş sanatlarının temel kombinasyonları.", duration: 90, capacity: 12, level: "Zor", calories: 900, points: 60, image: "/images/kickboks.png", categoryId: dbCategories.find(c => c.slug === "kickbox")!.id, instructorId: dbInstructors.find(i => i.name === "Hakan Demir")!.id },
    { name: "Zen Breath", price: 150, slug: "zen-breath", description: "Nefes teknikleri ile zihinsel arınma ve dinginlik.", duration: 45, capacity: 15, level: "Kolay", calories: 150, points: 20, image: "/images/categories/yoga.png", categoryId: dbCategories.find(c => c.slug === "yoga")!.id, instructorId: dbInstructors.find(i => i.name === "Leyla Şahin")!.id },
  ];

  for (const item of classes) {
    await prisma.class.create({ data: item });
  }

  // 4. Test Kullanıcıları
  const hashedAdminPassword = await bcrypt.hash("Admin123!*", 10);
  const hashedUserPassword = await bcrypt.hash("userpassword", 10);

  await prisma.user.create({
    data: {
      name: "Nazar Admin",
      email: "nazar.admin@gymgyme.com",
      password: hashedAdminPassword,
      role: "ADMIN",
      balance: 10000,
      fitPoints: 500
    }
  });

  await prisma.user.create({
    data: {
      name: "Admin User",
      email: "admin@gymgyme.com",
      password: hashedAdminPassword,
      role: "ADMIN",
      balance: 10000,
      fitPoints: 500
    }
  });

  await prisma.user.create({
    data: {
      name: "Demo User",
      email: "user@gymgyme.com",
      password: hashedUserPassword,
      role: "USER",
      balance: 5000,
      fitPoints: 100
    }
  });

  console.log("✅ Seed işlemi başarıyla tamamlandı.");
}

seed()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
