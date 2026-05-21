import { Outlet, Link, NavLink, useLoaderData, Form } from "react-router";
import { requireAdmin } from "~/lib/auth.server";
import { BrandedLogo } from "~/components/BrandedLogo";
import type { Route } from "./+types/admin";

export async function loader({ request }: Route.LoaderArgs) {
  const admin = await requireAdmin(request);
  return { admin };
}

export default function AdminLayout() {
  const { admin } = useLoaderData<typeof loader>();

  return (
    <div className="min-h-screen bg-bg-primary text-text-primary flex">
      {/* Sidebar */}
      <aside className="w-80 border-r border-border-base bg-bg-secondary/40 backdrop-blur-3xl flex flex-col fixed inset-y-0">
        <div className="p-10">
          <Link to="/" className="flex items-center gap-4 group">
            <BrandedLogo size={35} textSize="text-xl" />
          </Link>
          <div className="mt-4 flex flex-col items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-amber-500/10 text-amber-500 text-[10px] font-black uppercase tracking-widest border border-amber-500/20">
              Management Suite
            </span>
            <Link to="/" className="text-[9px] font-black uppercase tracking-widest text-text-muted hover:text-amber-500 transition-colors flex items-center gap-2 mt-2 group">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="group-hover:-translate-x-1 transition-transform"><path d="m15 18-6-6 6-6"/></svg>
              Web Sitesine Dön
            </Link>
          </div>
        </div>

        <nav className="flex-1 px-6 space-y-2">
          <AdminNavLink to="/admin" end>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
            Genel Bakış
          </AdminNavLink>
          <AdminNavLink to="/admin/customers">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            Müşteri Portföyü
          </AdminNavLink>
          <AdminNavLink to="/admin/classes">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
            Ders Yönetimi
          </AdminNavLink>
          <AdminNavLink to="/admin/users">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            Kullanıcı Listesi
          </AdminNavLink>
          <AdminNavLink to="/admin/bookings">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            Rezervasyonlar
          </AdminNavLink>
          <AdminNavLink to="/admin/reports">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
            Finansal Raporlar
          </AdminNavLink>
        </nav>

        <div className="p-8 border-t border-border-base bg-bg-secondary/50 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500 flex items-center justify-center text-black font-black text-xl">
              {admin.name.charAt(0)}
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-text-primary">{admin.name}</span>
              <span className="text-[10px] text-text-muted font-black uppercase tracking-widest">Administrator</span>
            </div>
          </div>
          <Form action="/logout" method="post">
            <input type="hidden" name="role" value="ADMIN" />
            <button type="submit" className="text-text-muted hover:text-red-400 transition-colors p-2">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" x2="9" y1="12" y2="12" /></svg>
            </button>
          </Form>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-80 p-12 bg-bg-primary">
        <Outlet context={{ admin }} />
      </main>
    </div>
  );
}

function AdminNavLink({ to, children, end }: { to: string, children: React.ReactNode, end?: boolean }) {
  return (
    <NavLink 
      to={to} 
      end={end}
      className={({ isActive }) => `
        flex items-center gap-4 px-6 py-4 rounded-2xl transition-all font-bold text-sm
        ${isActive 
          ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20 scale-[1.02]' 
          : 'text-text-secondary hover:text-text-primary hover:bg-bg-secondary/50'}
      `}
    >
      {children}
    </NavLink>
  );
}
