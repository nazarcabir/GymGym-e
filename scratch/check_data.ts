
import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  const categories = await prisma.category.findMany()
  const classes = await prisma.class.findMany({ include: { category: true } })
  console.log('Categories:', JSON.stringify(categories, null, 2))
  console.log('Classes:', JSON.stringify(classes, null, 2))
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect())
