
import { prisma } from "~/lib/db.server";
import { getUser } from "~/lib/auth.server";

export async function loader({ request }: any) {
  const user = await getUser(request);
  if (!user) return { unreadNotifications: [], upcomingClasses: [] };

  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    include: {
      bookings: {
        where: { 
          status: 'active',
          date: { gte: todayStr }
        },
        include: { class: true },
        orderBy: [{ date: 'asc' }, { time: 'asc' }]
      },
      notifications: {
        where: { read: false },
        orderBy: { createdAt: 'desc' }
      }
    }
  });

  if (!dbUser) return { unreadNotifications: [], upcomingClasses: [] };

  const now = new Date().getTime();
  const upcomingClasses = dbUser.bookings.filter((b: any) => {
    const targetDate = new Date(`${b.date}T${b.time}`).getTime();
    return targetDate > now;
  });

  return {
    unreadNotifications: dbUser.notifications,
    upcomingClasses
  };
}
