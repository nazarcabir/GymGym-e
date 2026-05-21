import { Outlet } from "react-router";
import { requireUserId } from "~/lib/auth.server";
import type { Route } from "./+types/dashboard";

export async function loader({ request }: any) {
  await requireUserId(request);
  return null;
}

export default function DashboardLayout() {
  return (
    <div className="min-h-screen">
      <Outlet />
    </div>
  );
}
