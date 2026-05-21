import { useState, useEffect } from "react";
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  NavLink,
  Link,
  Form,
  useRouteLoaderData,
  useLocation,
  useFetcher,
  type LinksFunction,
  type LoaderFunctionArgs,
} from "react-router";
import "./app.css";
import { motion, AnimatePresence } from "framer-motion";
import { getUser, getAdmin } from "./lib/auth.server";
import { prisma } from "./lib/db.server";
import { PremiumLogo } from "./components/PremiumLogo";
import { BrandedLogo } from "./components/BrandedLogo";

export const links: LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap&subset=latin-ext",
  },
];

export async function loader({ request }: LoaderFunctionArgs) {
  const [user, admin] = await Promise.all([
    getUser(request),
    getAdmin(request)
  ]);

  let upcomingClasses: any[] = [];
  let unreadNotifications: any[] = [];
  if (user) {
    try {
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
      if (dbUser) {
        upcomingClasses = dbUser.bookings.filter((b: any) => {
          const targetDate = new Date(`${b.date}T${b.time}`);
          return targetDate.getTime() > new Date().getTime();
        });
        unreadNotifications = dbUser.notifications;
      }
    } catch (e) {
      console.error("Upcoming classes error:", e);
    }
  }

  return { user, admin, upcomingClasses, unreadNotifications };
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body className="antialiased transition-colors duration-500">
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  const data = useRouteLoaderData("root") as { user: any, admin: any, upcomingClasses: any[], unreadNotifications: any[] } | null;
  const user = data?.user;
  const admin = data?.admin;
  
  const [theme, setTheme] = useState("dark");
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");
  const isAuthRoute = location.pathname.startsWith("/login") || location.pathname.startsWith("/forgot-password") || location.pathname.startsWith("/verify-code") || location.pathname.startsWith("/reset-password");
  const hideLayout = isAdminRoute || isAuthRoute;
  const fetcher = useFetcher<any>();

  const liveUpcomingClasses = fetcher.data?.upcomingClasses || data?.upcomingClasses || [];
  const liveUnreadNotifications = fetcher.data?.unreadNotifications || data?.unreadNotifications || [];
  const totalBadgeCount = liveUpcomingClasses.length + liveUnreadNotifications.length;

  const getRemainingTimeText = (dateStr: string, timeStr: string) => {
    try {
      const targetDate = new Date(`${dateStr}T${timeStr}`);
      const now = new Date();
      const diffMs = targetDate.getTime() - now.getTime();
      if (diffMs <= 0) return "Başladı / Geçti";
      const diffMins = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);
      if (diffDays > 0) return `${diffDays} gün sonra`;
      if (diffHours > 0) return `${diffHours} saat sonra`;
      return `${diffMins} dakika sonra`;
    } catch {
      return "-";
    }
  };

  useEffect(() => {
    const html = document.documentElement;
    html.classList.remove("dark", "light");
    html.classList.add(theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme) setTheme(savedTheme);
  }, []);

  useEffect(() => {
    if (!user) return;
    const intervalId = setInterval(() => {
      if (fetcher.state === "idle") {
        fetcher.load("/api/notifications");
      }
    }, 15000);
    return () => clearInterval(intervalId);
  }, [user, fetcher]);

  const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark");

  return (
    <>
      {!hideLayout && (
        <header className="fixed top-0 left-0 right-0 z-50 px-8 py-6">
          <nav className="max-w-[1700px] mx-auto flex items-center justify-between w-full">
            {/* Brand - Left */}
            <Link to="/" className="flex-none group">
              <BrandedLogo
                size={45}
                textSize="text-xl"
                subText="SINIRLARINI ZORLA"
                className="transition-transform duration-500 group-hover:scale-105"
              />
            </Link>

            {/* Right Side Group (Pill + Auth) */}
            <div className="flex items-center gap-6">
              {/* Navbar Pill */}
              <div className="hidden md:flex items-center gap-8 bg-black/60 backdrop-blur-2xl px-10 py-3 rounded-full border border-white/5 shadow-2xl">
                {isAdminRoute ? (
                  /* Admin Paneli içindeyken sadece YÖNETİM */
                  <NavLink to="/admin" className={({ isActive }) => `text-[10px] font-black uppercase tracking-[0.2em] transition-all hover:text-amber-500 ${isActive ? 'text-amber-500' : 'text-white'}`}>YÖNETİM</NavLink>
                ) : (
                  /* Genel sitedeyken rollerine göre linkler */
                  <>
                    <NavLink to="/" className={({ isActive }) => `text-[10px] font-black uppercase tracking-[0.2em] transition-all hover:text-amber-500 ${isActive ? 'text-amber-500' : 'text-white'}`}>ANA SAYFA</NavLink>
                    <NavLink to="/classes" className={({ isActive }) => `text-[10px] font-black uppercase tracking-[0.2em] transition-all hover:text-amber-500 ${isActive ? 'text-amber-500' : 'text-white'}`}>DERSLER</NavLink>
                    
                    {/* Sadece giriş yapmış olanlar (User veya Admin) Panelim'i görsün */}
                    {(user?.id || admin?.id) && (
                      <NavLink to="/dashboard" className={({ isActive }) => `text-[10px] font-black uppercase tracking-[0.2em] transition-all hover:text-amber-500 ${isActive ? 'text-amber-500' : 'text-white'}`}>PANELİM</NavLink>
                    )}
                    
                    {/* Sadece Admin girişi olanlar Yönetim'i görsün */}
                    {admin?.id && (
                      <NavLink to="/admin" className={({ isActive }) => `text-[10px] font-black uppercase tracking-[0.2em] transition-all hover:text-amber-500 ${isActive ? 'text-amber-500' : 'text-white'}`}>YÖNETİM</NavLink>
                    )}
                  </>
                )}
              </div>

              {/* Theme & Auth */}
              <div className="flex items-center gap-4">
                <button
                  onClick={toggleTheme}
                  className="text-white/60 hover:text-amber-500 transition-colors p-2"
                >
                  {theme === "dark" ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5" /><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" /></svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
                  )}
                </button>

                {(user || admin) ? (
                  <div className="flex items-center gap-4">
                    {user && (
                      <div className="relative">
                        <button 
                          onClick={() => setIsPopoverOpen(!isPopoverOpen)}
                          className="relative p-2 text-text-muted hover:text-amber-500 transition-colors"
                        >
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
                          {totalBadgeCount > 0 && (
                            <span className="absolute top-1 right-1 w-4 h-4 bg-orange-500 text-black text-[8px] font-black rounded-full flex items-center justify-center animate-pulse shadow-[0_0_10px_#f97316]">
                              {totalBadgeCount}
                            </span>
                          )}
                        </button>
                        <AnimatePresence>
                          {isPopoverOpen && (
                            <>
                              <div className="fixed inset-0 z-40" onClick={() => setIsPopoverOpen(false)}></div>
                              <motion.div 
                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                className="absolute right-0 mt-4 w-80 glass-card bg-bg-secondary/90 backdrop-blur-2xl border border-border-base rounded-[2rem] shadow-2xl overflow-hidden z-50 origin-top-right"
                              >
                                <div className="p-5 border-b border-white/5 bg-white/5">
                                  <h4 className="text-[10px] font-black uppercase tracking-widest text-text-primary">Yaklaşan Derslerim</h4>
                                </div>
                                <div className="max-h-80 overflow-y-auto">
                                  {liveUnreadNotifications.map((n: any) => (
                                    <div key={n.id} className="p-5 border-b border-red-500/20 bg-red-500/5 group hover:bg-red-500/10 transition-colors">
                                      <div className="flex items-center gap-2 mb-2">
                                        <span className="text-[9px] font-black uppercase tracking-widest text-red-500 px-2 py-0.5 bg-red-500/10 border border-red-500/20 rounded-full">
                                          {n.type === 'CANCELLED' || n.type === 'cancellation' ? 'İPTAL' : 'BİLDİRİM'}
                                        </span>
                                        <p className="text-xs font-bold text-red-400">{n.title}</p>
                                      </div>
                                      <p className="text-[10px] text-zinc-300 font-medium leading-relaxed">{n.message}</p>
                                    </div>
                                  ))}
                                  {liveUpcomingClasses.length === 0 && liveUnreadNotifications.length === 0 ? (
                                    <div className="p-8 text-center text-xs text-text-muted italic leading-relaxed">
                                      Yakın zamanda planlanmış dersiniz bulunmuyor.
                                    </div>
                                  ) : (
                                    <div className="flex flex-col">
                                      {liveUpcomingClasses.map((booking: any) => (
                                        <div key={booking.id} className="p-5 border-b border-white/5 hover:bg-white/5 hover:border-amber-500/20 transition-all duration-300 group">
                                          <p className="text-sm font-bold text-text-primary group-hover:text-amber-500 transition-colors uppercase tracking-tight italic">{booking.class.name}</p>
                                          <div className="flex items-center justify-between mt-2">
                                            <span className="text-[10px] text-zinc-400 font-medium">
                                              {new Date(booking.date).toLocaleDateString('tr-TR')} @ {booking.time}
                                            </span>
                                            <span className="text-[9px] font-black uppercase tracking-widest text-orange-500 px-2 py-1 bg-orange-500/10 rounded-full border border-orange-500/20">
                                              {getRemainingTimeText(booking.date, booking.time)}
                                            </span>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                                <div className="p-4 bg-black/20 border-t border-white/5">
                                  <Link 
                                    to="/dashboard" 
                                    onClick={() => setIsPopoverOpen(false)}
                                    className="block w-full py-3 text-center text-[10px] font-black uppercase tracking-widest text-orange-500 hover:text-black hover:bg-orange-500 transition-all duration-300 rounded-xl border border-orange-500/20 hover:border-transparent"
                                  >
                                    TÜMÜNÜ GÖR
                                  </Link>
                                </div>
                              </motion.div>
                            </>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                    <Link to={user ? "/dashboard" : "/admin"} className="w-10 h-10 rounded-full bg-bg-secondary border border-border-base flex items-center justify-center text-text-secondary hover:text-amber-500 transition-colors cursor-pointer">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                    </Link>
                    <Form action="/logout" method="post">
                      <input type="hidden" name="role" value={user ? "USER" : "ADMIN"} />
                      <button type="submit" className="text-text-muted hover:text-red-400 transition-colors p-2">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2-0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" x2="9" y1="12" y2="12" /></svg>
                      </button>
                    </Form>
                  </div>
                ) : (
                  <div className="flex items-center gap-6">
                    <Link to="/login" className="border border-white/20 hover:border-amber-500/50 px-8 py-2.5 rounded-full transition-all group">
                      <span className="text-[11px] font-black uppercase tracking-[0.2em] text-white group-hover:text-amber-500">GİRİŞ YAP</span>
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </nav>
        </header>
      )}

      <main className={`min-h-screen ${!hideLayout ? 'pt-24' : ''} overflow-x-hidden`}>
        <Outlet />
      </main>

      {!hideLayout && (
        <footer className="py-20 px-6 border-t border-border-base mt-20">
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12">
            <div className="col-span-1 md:col-span-2">
              <Link to="/" className="inline-block mb-8">
                <BrandedLogo size={60} textSize="text-3xl" vertical={true} subText="SINIRLARINI ZORLA" />
              </Link>
              <p className="text-text-secondary max-w-sm mb-8 leading-relaxed font-light">
                Geleceğin spor salonu deneyimi. Modern, hızlı ve tamamen size özel antrenman planlama platformu.
              </p>
            </div>
            <div>
              <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-text-muted mb-6">Hızlı Linkler</h4>
              <ul className="space-y-4 text-text-secondary text-sm font-medium">
                <li><Link to="/classes" className="hover:text-amber-500">TÜM DERSLER</Link></li>
                <li><Link to="/dashboard" className="hover:text-amber-500">ÜYE GİRİŞİ</Link></li>
                <li><Link to="/" className="hover:text-amber-500">HAKKIMIZDA</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-text-muted mb-6">İletişim</h4>
              <ul className="space-y-4 text-text-secondary text-sm font-medium">
                <li>Maslak, İstanbul</li>
                <li>hello@Gymgym'e.com</li>
                <li>+90 (212) 555 00 00</li>
              </ul>
            </div>
          </div>
          <div className="max-w-7xl mx-auto mt-20 pt-8 border-t border-border-base flex flex-col md:flex-row justify-between gap-4">
            <p className="text-text-muted text-xs">© 2026 Gymgym'e. Tüm hakları saklıdır.</p>
            <div className="flex gap-6 text-text-muted text-xs">
              <Link to="#" className="hover:text-text-secondary">Gizlilik Politikası</Link>
              <Link to="#" className="hover:text-text-secondary">Kullanım Koşulları</Link>
            </div>
          </div>
        </footer>
      )}
    </>
  );
}

export function ErrorBoundary({ error }: { error: any }) {
  let message = "Aradığınız sayfa başka bir gezegene taşınmış olabilir.";
  let status = 404;
  if (error instanceof Error) {
    message = error.message;
    status = 500;
  }
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-10 text-center bg-zinc-950 text-zinc-100">
      <h1 className="text-9xl font-black text-amber-500/10 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none">{status}</h1>
      <h2 className="text-6xl font-black mb-6 tracking-tighter relative z-10">Ups!</h2>
      <p className="text-xl text-zinc-400 mb-10 max-w-2xl relative z-10 font-mono text-sm bg-white/5 p-4 rounded-xl border border-white/5">{message}</p>
      <Link to="/" className="btn-primary relative z-10">Ana Sayfaya Dön</Link>
    </div>
  );
}
