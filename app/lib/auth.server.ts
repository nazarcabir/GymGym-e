import { createCookieSessionStorage, redirect } from "react-router";
import { prisma } from "./db.server";

const sessionSecret = process.env.SESSION_SECRET || "fitrez-secret-12345";

// User Session Storage
export const userStorage = createCookieSessionStorage({
  cookie: {
    name: "user_session",
    secure: process.env.NODE_ENV === "production",
    secrets: [sessionSecret],
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
    httpOnly: true,
  },
});

// Admin Session Storage
export const adminStorage = createCookieSessionStorage({
  cookie: {
    name: "admin_session",
    secure: process.env.NODE_ENV === "production",
    secrets: [sessionSecret + "-admin"], // Different secret for admin
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
    httpOnly: true,
  },
});

export async function createUserSession(userId: string, redirectTo: string, role: string = "USER") {
  const isUser = role === "USER";
  const storage = isUser ? userStorage : adminStorage;

  const session = await storage.getSession();
  session.set("userId", userId);

  const headers = new Headers();
  headers.append("Set-Cookie", await storage.commitSession(session));

  return redirect(redirectTo, { headers });
}

export async function getUserSession(request: Request) {
  return userStorage.getSession(request.headers.get("Cookie"));
}

export async function getAdminSession(request: Request) {
  return adminStorage.getSession(request.headers.get("Cookie"));
}

export async function getUserId(request: Request) {
  const userSession = await getUserSession(request);
  const userId = userSession.get("userId");
  
  if (userId && typeof userId === "string") return userId;

  return null;
}

export async function getAdminId(request: Request) {
  const session = await getAdminSession(request);
  const adminId = session.get("userId");
  if (!adminId || typeof adminId !== "string") return null;
  return adminId;
}

export async function getUser(request: Request) {
  const userId = await getUserId(request);
  if (!userId) return null;

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });
    return user;
  } catch {
    return null;
  }
}

export async function getAdmin(request: Request) {
  const adminId = await getAdminId(request);
  if (!adminId) return null;

  try {
    const admin = await prisma.user.findUnique({
      where: { id: adminId, role: "ADMIN" },
    });
    return admin;
  } catch {
    return null;
  }
}

export async function requireUserId(
  request: Request,
  redirectTo: string = new URL(request.url).pathname
) {
  const userId = await getUserId(request);
  if (!userId) {
    const searchParams = new URLSearchParams([["redirectTo", redirectTo]]);
    throw redirect(`/login?${searchParams}`);
  }
  
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    // If the cookie exists but user is deleted from DB, destroy the session and redirect
    const userSession = await userStorage.getSession(request.headers.get("Cookie"));
    const headers = new Headers();
    headers.append("Set-Cookie", await userStorage.destroySession(userSession));
    throw redirect("/login", { headers });
  }
  
  return userId;
}

export async function requireAdmin(request: Request) {
  const admin = await getAdmin(request);
  if (!admin || admin.role !== "ADMIN") {
    // Admin değilse veya admin oturumu yoksa veya silinmişse session'ı sil ve login'e at
    const adminSession = await adminStorage.getSession(request.headers.get("Cookie"));
    const headers = new Headers();
    headers.append("Set-Cookie", await adminStorage.destroySession(adminSession));
    
    const url = new URL(request.url);
    throw redirect(`/login?redirectTo=${url.pathname}&role=ADMIN`, { headers });
  }
  return admin;
}

export async function logout(request: Request) {
  // We clone the request to read formData without consuming the original if needed
  const formData = await request.clone().formData().catch(() => new FormData());
  const role = formData.get("role");

  const headers = new Headers();
  
  if (role === "ADMIN") {
    const adminSession = await adminStorage.getSession(request.headers.get("Cookie"));
    headers.append("Set-Cookie", await adminStorage.destroySession(adminSession));
  } else if (role === "USER") {
    const userSession = await userStorage.getSession(request.headers.get("Cookie"));
    headers.append("Set-Cookie", await userStorage.destroySession(userSession));
  } else {
    // Default: Clear both if no specific role is requested
    const userSession = await userStorage.getSession(request.headers.get("Cookie"));
    const adminSession = await adminStorage.getSession(request.headers.get("Cookie"));
    headers.append("Set-Cookie", await userStorage.destroySession(userSession));
    headers.append("Set-Cookie", await adminStorage.destroySession(adminSession));
  }

  return redirect("/", { headers });
}
