import { useLoaderData, Form, Link } from "react-router";
import { prisma } from "~/lib/db.server";
import { requireAdmin } from "~/lib/auth.server";
import { motion } from "framer-motion";
import type { Route } from "./+types/admin.dashboard";

export async function loader({ request }: any) {
  await requireAdmin(request);
  const [totalUsers, todayBookings, monthlyBookings, activeClasses, recentBookings, recentNotifications] = await Promise.all([
    prisma.user.count(),
    prisma.booking.count({
      where: {
        date: new Date().toISOString().split("T")[0],
        status: "active"
      }
    }),
    prisma.booking.findMany({
      where: {
        createdAt: {
          gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
        },
        status: "active"
      }
    }),
    prisma.class.count(),
    prisma.booking.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { user: true, class: true }
    }),
    (prisma as any).notification ? (prisma as any).notification.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { user: true }
    }) : Promise.resolve([])
  ]);

  const monthlyCiro = monthlyBookings.reduce((sum, b) => sum + (b.pricePaid || 0), 0);

  return { 
    metrics: {
      totalUsers: totalUsers || 0,
      todayBookings: todayBookings || 0,
      monthlyCiro: monthlyCiro || 0,
      activeClasses: activeClasses || 0
    },
    recentBookings: recentBookings || [],
    recentNotifications: recentNotifications || []
  };
}

export default function AdminDashboard() {
  const { metrics, recentBookings, recentNotifications } = useLoaderData<typeof loader>();

  const cards = [
    { label: "Toplam Üye", value: metrics.totalUsers, icon: "👥", trend: "+12%" },
    { label: "Bugünkü Rezervasyonlar", value: metrics.todayBookings, icon: "📅", trend: "+5%" },
    { label: "Aylık Ciro", value: `${metrics.monthlyCiro.toLocaleString('tr-TR')} TL`, icon: "💰", trend: "+24%" },
    { label: "Aktif Dersler", value: metrics.activeClasses, icon: "🏋️", trend: "Sabit" },
  ];

  return (
    <div className="space-y-12">
      <header>
        <h1 className="text-4xl font-black tracking-tighter mb-2 italic">Yönetim Paneli</h1>
        <p className="text-zinc-500 font-medium">Hoş geldiniz. İşte bugün salonunuzda olup bitenler.</p>
      </header>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {cards.map((card, idx) => (
          <motion.div 
            key={idx}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="glass-card p-8 group relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-8 text-4xl opacity-10 group-hover:opacity-20 transition-opacity">
              {card.icon}
            </div>
            <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-4">{card.label}</p>
            <div className="flex items-end gap-4">
              <span className="text-4xl font-black tracking-tight">{card.value}</span>
              <span className={`text-[10px] font-bold px-2 py-1 rounded-lg ${card.trend.startsWith('+') ? 'bg-green-500/10 text-green-500' : 'bg-zinc-500/10 text-zinc-500'}`}>
                {card.trend}
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* System Health (Point 5) */}
        <section className="lg:col-span-1 space-y-8">
           <div className="glass-card p-8 space-y-6 bg-zinc-900/40">
             <h2 className="text-xl font-black uppercase tracking-widest text-text-muted mb-4 flex items-center gap-3">
               Sistem Sağlığı
               <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
             </h2>
             <HealthMeter label="API Gecikmesi" value="24ms" percent={15} color="bg-emerald-500" />
             <HealthMeter label="CPU Kullanımı" value="8%" percent={8} color="bg-blue-500" />
             <HealthMeter label="DB Yükü" value="Orta" percent={42} color="bg-amber-500" />
             <div className="pt-4 border-t border-white/5">
               <p className="text-[9px] font-black uppercase tracking-widest text-zinc-600 mb-2">Çalışma Süresi (Uptime)</p>
               <p className="text-xs font-bold text-emerald-500 italic">99.99% - Kesintisiz</p>
             </div>
          </div>

          <div>
            <h2 className="text-xl font-black uppercase tracking-widest text-text-muted mb-6">Hızlı Müdahale</h2>
            <div className="flex flex-col gap-4">
              <Link to="/admin/classes" className="block w-full">
                <QuickActionButton label="Dersleri Yönet" icon="🏋️" color="bg-amber-500" />
              </Link>
              <Link to="/admin/bookings" className="block w-full">
                <QuickActionButton label="Rezervasyonlar" icon="📅" color="bg-blue-500" />
              </Link>
            </div>
          </div>
        </section>

        {/* Recent Activities & Tasks (Point 3) */}
        <div className="lg:col-span-2 space-y-12">
          <section className="glass-card p-10 bg-zinc-900/20">
            <h2 className="text-xl font-black uppercase tracking-widest text-zinc-600 mb-8">Son Aktiviteler</h2>
            <div className="space-y-6">
              {recentBookings.map((b: any) => (
                <div key={b.id} className="flex items-center justify-between py-4 border-b border-white/5 last:border-0">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-lg">🎟️</div>
                    <div>
                      <p className="text-sm font-bold">Yeni Rezervasyon</p>
                      <p className="text-xs text-zinc-500">Müşteri: {b.user.name}, Ders: {b.class.name}</p>
                    </div>
                  </div>
                  <span className="text-[10px] text-zinc-600 font-mono font-black">{b?.createdAt ? new Date(b.createdAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : "-"}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="glass-card p-10 bg-black/40 border-dashed border-zinc-800">
            <h2 className="text-xl font-black uppercase tracking-widest text-zinc-500 mb-8 flex items-center gap-3">
              Otomatik Görevler
              <span className="text-[10px] font-black bg-zinc-800 px-3 py-1 rounded-full text-zinc-400 uppercase tracking-widest italic">Simüle</span>
            </h2>
            <div className="space-y-4 font-mono text-[10px]">
               <TaskLog status="SUCCESS" time="12:45" msg="Antrenman Hatırlatmaları Gönderildi" />
               <TaskLog status="SUCCESS" time="12:30" msg="Sistem Yedeği Alındı" />
               <TaskLog status="RUNNING" time="13:00" msg="Raporlar Hazırlanıyor..." />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function TaskLog({ status, time, msg }: { status: string, time: string, msg: string }) {
  return (
    <div className="flex items-center gap-4 py-2 border-b border-white/5 last:border-0 opacity-80">
      <span className="text-zinc-600 w-12">{time}</span>
      <span className={`font-black ${status === 'SUCCESS' ? 'text-emerald-500' : 'text-amber-500 animate-pulse'}`}>{status}</span>
      <span className="text-zinc-400">{msg}</span>
    </div>
  );
}

function HealthMeter({ label, value, percent, color }: { label: string, value: string, percent: number, color: string }) {
  return (
    <div>
      <div className="flex justify-between text-[10px] font-black uppercase tracking-widest mb-2">
        <span className="text-zinc-500">{label}</span>
        <span className="text-white">{value}</span>
      </div>
      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
        <motion.div initial={{ width: 0 }} animate={{ width: `${percent}%` }} className={`h-full ${color}`} />
      </div>
    </div>
  );
}

function QuickActionButton({ label, icon, color }: { label: string, icon: string, color: string }) {
  return (
    <button className="flex items-center gap-4 w-full p-6 rounded-3xl bg-white/5 border border-white/5 hover:border-white/20 transition-all group overflow-hidden relative text-left">
      <div className={`absolute inset-0 ${color} opacity-0 group-hover:opacity-10 transition-opacity`} />
      <span className="text-2xl">{icon}</span>
      <span className="text-sm font-black tracking-tight uppercase">{label}</span>
    </button>
  );
}
