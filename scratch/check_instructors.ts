
import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  const instructors = await prisma.class.findMany({
    select: {
      instructor: {
        select: {
          name: true,
          role: true,
          bio: true
        }
      }
    }
  })
  console.log(JSON.stringify(instructors, null, 2))
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect())
