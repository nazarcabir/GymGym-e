import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function fixImages() {
  const classes = await prisma.class.findMany();
  for (const c of classes) {
    if (c.image.includes('/images/categories/spinning.png')) {
      await prisma.class.update({ where: { id: c.id }, data: { image: '/images/spinning.png' } });
    }
    if (c.image.includes('/images/categories/kickboks.png')) {
      await prisma.class.update({ where: { id: c.id }, data: { image: '/images/kickboks.png' } });
    }
  }

  const categories = await prisma.category.findMany();
  for (const c of categories) {
    if (c.image.includes('/images/categories/spinning.png')) {
      await prisma.category.update({ where: { id: c.id }, data: { image: '/images/spinning.png' } });
    }
    if (c.image.includes('/images/categories/kickboks.png')) {
      await prisma.category.update({ where: { id: c.id }, data: { image: '/images/kickboks.png' } });
    }
  }
  
  console.log("Images fixed!");
}

fixImages()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
