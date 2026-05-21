import { prisma } from "./db.server";

export async function sendNotification({
  userId,
  title,
  message,
  type,
  cancelReason,
}: {
  userId: string;
  title: string;
  message: string;
  type: "CANCELLED" | "TIME_CHANGED" | "NEW_CLASS" | "GENERAL";
  cancelReason?: string;
}) {
  return prisma.notification.create({
    data: {
      userId,
      title,
      message,
      type,
      cancelReason,
    },
  });
}

export async function sendNotificationToAllUsers({
  title,
  message,
  type,
  cancelReason,
}: {
  title: string;
  message: string;
  type: "CANCELLED" | "TIME_CHANGED" | "NEW_CLASS" | "GENERAL";
  cancelReason?: string;
}) {
  const users = await prisma.user.findMany({
    select: { id: true },
    where: { role: "USER" }
  });

  return Promise.all(
    users.map((user) =>
      sendNotification({ userId: user.id, title, message, type, cancelReason })
    )
  );
}

export async function sendNotificationToClassBookings({
  classId,
  title,
  message,
  type,
  cancelReason,
}: {
  classId: string;
  title: string;
  message: string;
  type: "CANCELLED" | "TIME_CHANGED" | "NEW_CLASS" | "GENERAL";
  cancelReason?: string;
}) {
  const bookings = await prisma.booking.findMany({
    where: { classId, status: "active" },
    select: { userId: true },
  });

  // Get unique user IDs
  const userIds = [...new Set(bookings.map((b) => b.userId))];

  return Promise.all(
    userIds.map((userId) =>
      sendNotification({ userId, title, message, type, cancelReason })
    )
  );
}
