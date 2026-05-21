import { useLoaderData, Link, useRevalidator } from "react-router";
import { useEffect, useState } from "react";
import { prisma } from "~/lib/db.server";
import { requireAdmin } from "~/lib/auth.server";
import type { Route } from "./+types/admin._index";

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);

  const now = new Date();
  const today = now.toISOString().split('T')[0];

  const [users, upcomingBookings, totalClasses, activeBookingsCount] = await Promise.all([
    prisma.user.findMany({
      where: { role: 'USER' },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.booking.findMany({
      where: {
        date: { gte: today },
        status: 'active'
      },
      include: {
        user: true,
        class: true
      },
      orderBy: [
        { date: 'asc' },
        { time: 'asc' }
      ],
      take: 20
    }),
    prisma.class.count(),
    prisma.booking.count({
      where: { date: today, status: 'active' }
    })
  ]);

  return { 
    users, 
    upcomingBookings, 
    stats: {
      totalUsers: users.length,
      upcomingBookingsCount: upcomingBookings.length,
      totalClasses,
      todayParticipants: activeBookingsCount
    }
  };
}

export default function AdminIndex({ loaderData }: Route.ComponentProps) {
  const { users, upcomingBookings, stats } = loaderData;
  const { revalidate } = useRevalidator();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Gerçek zamanlı veri senkronizasyonu için 30 saniyede bir polling
    const intervalId = setInterval(() => {
      revalidate();
    }, 30000);
    return () => clearInterval(intervalId);
  }, [revalidate]);

  return (
    <div className="max-w-7xl mx-auto space-y-12">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div>
          <h1 className="text-4xl font-black tracking-tighter uppercase text-text-primary">Yönetim Suite</h1>
          <p className="text-text-secondary font-medium mt-2 italic">Sistem genelindeki tüm operasyonları buradan yönetin.</p>
        </div>
        <div className="flex gap-4">
          <Link to="/admin/classes" className="btn-primary !px-6 !py-3 !text-[10px]">YENİ DERS EKLE</Link>
          <Link to="/admin/instructors" className="btn-secondary !px-6 !py-3 !text-[10px]">EĞİTMEN YÖNETİMİ</Link>
        </div>
      </header>

      {/* KPI Stats Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Bugünkü Katılımcı" value={stats.todayParticipants} icon="👥" trend="+12%" />
        <StatCard title="Gelecek Randevular" value={stats.upcomingBookingsCount} icon="📅" />
        <StatCard title="Aktif Ders Sayısı" value={stats.totalClasses} icon="🏋️" />
        <StatCard title="Toplam Üye" value={stats.totalUsers} icon="💎" trend="+5.4%" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Recent Bookings - Left 2/3 */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-3">
            <span className="w-2 h-8 bg-amber-500 rounded-full"></span>
            Gelecek Rezervasyonlar
          </h2>
          <div className="glass-card border border-border-base overflow-hidden rounded-[2rem]">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-bg-secondary/50 border-b border-border-base">
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-text-muted">Kullanıcı</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-text-muted">Ders</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-text-muted">Tarih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-base">
                {upcomingBookings.map((booking) => (
                  <tr key={booking.id} className="hover:bg-bg-secondary/20 transition-colors">
                    <td className="px-8 py-6">
                      <p className="font-bold text-text-primary">{booking.user.name}</p>
                      <p className="text-[10px] text-text-muted uppercase font-black">{booking.user.email}</p>
                    </td>
                    <td className="px-8 py-6">
                      <p className="font-bold text-amber-500">{booking.class.name}</p>
                    </td>
                    <td className="px-8 py-6 text-sm font-medium text-text-secondary">
                      {booking.date} @ {booking.time}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Members - Right 1/3 */}
        <div className="space-y-6">
          <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-3">
            <span className="w-2 h-8 bg-zinc-800 rounded-full"></span>
            Yeni Üyeler
          </h2>
          <div className="glass-card p-6 border border-border-base rounded-[2rem] space-y-4">
            {users.slice(0, 5).map((user) => (
              <div key={user.id} className="flex items-center gap-4 p-4 rounded-2xl bg-bg-secondary/30 hover:bg-bg-secondary/50 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 font-bold">
                  {user.name.charAt(0)}
                </div>
                <div className="flex-grow min-w-0">
                  <p className="font-bold text-sm text-text-primary truncate">{user.name}</p>
                  <p className="text-[9px] text-text-muted uppercase font-black">{mounted ? new Date(user.createdAt).toLocaleDateString('tr-TR') : "-"}</p>
                </div>
              </div>
            ))}
            <Link to="/admin/customers" className="block text-center text-[10px] font-black uppercase tracking-widest text-text-muted hover:text-amber-500 transition-colors pt-2">
              Tümünü Görüntüle →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, trend }: { title: string, value: number, icon: string, trend?: string }) {
  return (
    <div className="glass-card p-8 border border-border-base rounded-[2.5rem] relative overflow-hidden group">
      <div className="absolute -right-4 -top-4 text-6xl opacity-[0.03] group-hover:opacity-[0.07] transition-opacity pointer-events-none">
        {icon}
      </div>
      <p className="text-[10px] font-black uppercase tracking-widest text-text-muted mb-4">{title}</p>
      <div className="flex items-end gap-3">
        <span className="text-4xl font-black text-text-primary">{value}</span>
        {trend && (
          <span className="text-[10px] font-black text-emerald-500 mb-1.5 uppercase tracking-widest">{trend}</span>
        )}
      </div>
    </div>
  );
}
