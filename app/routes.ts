import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("classes", "routes/classes/index.tsx"),
  route("classes/:slug", "routes/classes/detail.tsx"),
  route("classes/:slug/book", "routes/classes/book.tsx"),
  route("dashboard", "routes/dashboard.tsx", [
    index("routes/dashboard._index.tsx"),
    route("notifications", "routes/dashboard.notifications.tsx"),
  ]),
  route("login", "routes/login.tsx"),
  route("logout", "routes/logout.tsx"),
  route("forgot-password", "routes/forgot-password.tsx"),
  route("verify-code", "routes/verify-code.tsx"),
  route("reset-password", "routes/reset-password.tsx"),

  // Admin Routes
  route("admin", "routes/admin.tsx", [
    index("routes/admin._index.tsx"),
    route("customers", "routes/admin.customers.tsx"),
    route("dashboard", "routes/admin.dashboard.tsx"),
    route("instructors", "routes/admin.instructors.tsx"),
    route("classes", "routes/admin.classes.tsx"),
    route("users", "routes/admin.users.tsx"),
    route("users/:id", "routes/admin.users.$id.tsx"),
    route("bookings", "routes/admin.bookings.tsx"),
    route("reports", "routes/admin.reports.tsx"),
  ]),

  // API Routes
  route("api/notifications", "routes/api.notifications.ts"),
] satisfies RouteConfig;
