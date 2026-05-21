import { useLoaderData, useRevalidator } from "react-router";
import { prisma } from "~/lib/db.server";
import { requireAdmin } from "~/lib/auth.server";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, BarChart, Bar
} from "recharts";

export async function loader({ request }: any) {
  await requireAdmin(request);

  // REAL DATA IMPLEMENTATION
  const [dbTransactions, dbBookings, dbCategories] = await Promise.all([
    prisma.transaction.findMany({
      include: { user: true },
      orderBy: { createdAt: 'desc' },
      take: 50
    }),
    prisma.booking.findMany({
      where: { status: 'active' },
      include: { class: { include: { category: true } } }
    }),
    prisma.category.findMany()
  ]);

  // 1. Toplam Gelir
  // Mühendislik Kararı: Eğer pricePaid 0 ise (eski kayıtlar), dersin güncel fiyatını (class.price) baz alıyoruz.
  const totalRevenueNum = dbBookings.reduce((sum, b) => sum + (b.pricePaid || b.class.price || 0), 0);
  
  // 2. Bekleyen Ödemeler (paymentStatus === 'pending')
  const pendingRevenueNum = dbBookings
    .filter(b => b.paymentStatus === 'pending')
    .reduce((sum, b) => sum + (b.pricePaid || b.class.price || 0), 0);

  // 3. Ders Bazlı Kazanç (Gerçek Kategorilere Göre)
  const categoryRevenueMap: Record<string, number> = {};
  dbBookings.forEach(b => {
    const catName = b.class.category.name;
    categoryRevenueMap[catName] = (categoryRevenueMap[catName] || 0) + (b.pricePaid || b.class.price || 0);
  });

  const chartColors = ['#FF8C00', '#00FFFF', '#F97316', '#06B6D4', '#A855F7', '#EC4899'];
  const classData = Object.entries(categoryRevenueMap).map(([name, value], index) => ({
    name,
    value,
    color: chartColors[index % chartColors.length]
  }));

  if (classData.length === 0) {
    classData.push({ name: 'Veri Yok', value: 0, color: '#27272a' });
  }

  // 4. Gelir Trendi (Son 6 Ay)
  const months = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const currentMonth = new Date().getMonth();
  const revenueData = Array.from({ length: 6 }).map((_, i) => {
    const monthIndex = (currentMonth - 5 + i + 12) % 12;
    return { name: months[monthIndex], gelir: 0, gider: 0, monthIndex };
  });

  dbBookings.forEach(b => {
    const bDate = new Date(b.createdAt);
    const bMonth = bDate.getMonth();
    const dataPoint = revenueData.find(r => r.monthIndex === bMonth);
    if (dataPoint) {
      dataPoint.gelir += (b.pricePaid || b.class.price || 0);
    }
  });

  // 5. İşlem Geçmişi
  const transactions = dbTransactions.map((t: any) => ({
    id: t.id,
    user: t.user.name,
    amount: t.amount,
    date: new Date(t.createdAt).toLocaleDateString('tr-TR'),
    time: new Date(t.createdAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
    method: t.method === 'CARD' ? 'Kredi Kartı' : t.method === 'WALLET' ? 'Cüzdan' : 'Transfer',
    status: t.status === 'completed' ? 'Tamamlandı' : t.status === 'pending' ? 'Beklemede' : 'Başarısız',
    type: t.type
  }));

  // 6. ARPU (Average Revenue Per User)
  const uniqueUsers = new Set(dbBookings.map(b => b.userId));
  const arpuNum = uniqueUsers.size > 0 ? Math.round(totalRevenueNum / uniqueUsers.size) : 0;

  return { 
    revenueData, 
    classData, 
    transactions,
    stats: {
      totalRevenue: totalRevenueNum,
      pendingRevenue: pendingRevenueNum,
      arpu: arpuNum
    }
  };
}

export default function AdminReports() {
  const { revenueData, classData, transactions, stats } = useLoaderData<typeof loader>();
  const [mounted, setMounted] = useState(false);
  const { revalidate } = useRevalidator();

  useEffect(() => {
    setMounted(true);
    const intervalId = setInterval(() => {
      revalidate();
    }, 30000);
    return () => clearInterval(intervalId);
  }, [revalidate]);

  if (!mounted) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-text-muted">
        <div className="w-12 h-12 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin mb-4"></div>
        <span className="text-[10px] font-black uppercase tracking-widest italic">Finansal Veriler Hazırlanıyor...</span>
      </div>
    );
  }

  const isNoData = stats.totalRevenue === 0 && classData.every(d => d.value === 0);

  return (
    <div className="space-y-12 pb-20 max-w-[1600px] mx-auto">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div>
          <h1 className="text-5xl font-black tracking-tighter mb-2 italic text-text-primary uppercase flex items-center gap-4">
            <span className="w-3 h-12 bg-amber-500 rounded-full shadow-[0_0_20px_rgba(245,158,11,0.3)]"></span>
            Finansal Analiz
          </h1>
          <p className="text-text-secondary font-medium italic text-lg">Veritabanından anlık çekilen gerçek performans verileri.</p>
        </div>
        <div className="flex gap-4">
          <button className="px-6 py-3 bg-bg-secondary border border-border-base rounded-2xl text-[10px] font-black uppercase tracking-widest hover:border-amber-500/50 transition-all flex items-center gap-3">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            RAPORU İNDİR (PDF)
          </button>
        </div>
      </header>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <KPIBox 
          title="Toplam Ciro" 
          value={`${stats.totalRevenue.toLocaleString('tr-TR')} TL`} 
          trend="Gerçek Zamanlı" 
          subtitle="Tamamlanan rezervasyonlar"
          color="text-amber-500"
          gradient="from-amber-500/10"
        />
        <KPIBox 
          title="Bekleyen Tahsilat" 
          value={`${stats.pendingRevenue.toLocaleString('tr-TR')} TL`} 
          trend="Takipte" 
          subtitle="Ödenmemiş aktif kayıtlar"
          color="text-cyan-400"
          gradient="from-cyan-500/10"
        />
        <KPIBox 
          title="ARPU (Verimlilik)" 
          value={`${stats.arpu.toLocaleString('tr-TR')} TL`} 
          trend="Ortalama" 
          subtitle="Aktif üye başına gelir"
          color="text-text-primary"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 glass-card p-10 border border-border-base rounded-[3rem] bg-bg-secondary/20 min-h-[500px]">
          <h3 className="text-xl font-black uppercase tracking-widest text-text-primary mb-10 flex items-center gap-3">
            <span className="w-2 h-8 bg-gradient-to-b from-amber-500 to-cyan-500 rounded-full"></span>
            Gelir Trendi (Son 6 Ay)
          </h3>
          <div className="h-[400px] w-full relative">
            {isNoData && (
              <div className="absolute inset-0 flex items-center justify-center z-10 bg-black/20 backdrop-blur-sm rounded-2xl">
                 <p className="text-[10px] font-black uppercase tracking-widest text-zinc-600 italic">Henüz yeterli finansal veri yok</p>
              </div>
            )}
            <ResponsiveContainer width="100%" height="100%" key="revenue-chart">
              <AreaChart data={revenueData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorGelir" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FF8C00" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#FF8C00" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#71717a', fontSize: 10, fontWeight: 900 }}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#71717a', fontSize: 10, fontWeight: 900 }}
                  tickFormatter={(value) => `${value/1000}k TL`}
                />
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#09090b', border: '1px solid #27272a', borderRadius: '16px' }}
                  itemStyle={{ fontSize: '12px', fontWeight: 900 }}
                />
                <Area type="monotone" dataKey="gelir" stroke="#FF8C00" strokeWidth={4} fillOpacity={1} fill="url(#colorGelir)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-10 border border-border-base rounded-[3rem] flex flex-col min-h-[500px]">
          <h3 className="text-xl font-black uppercase tracking-widest text-text-primary mb-10">Kategori Bazlı Kazanç</h3>
          <div className="h-[300px] w-full flex-grow relative">
            {isNoData && (
              <div className="absolute inset-0 flex items-center justify-center z-10 bg-black/20 backdrop-blur-sm rounded-2xl">
                 <p className="text-[10px] font-black uppercase tracking-widest text-zinc-600 italic">Kategori verisi yok</p>
              </div>
            )}
            <ResponsiveContainer width="100%" height="100%" key="pie-chart">
              <PieChart>
                <Pie
                  data={classData}
                  cx="50%"
                  cy="50%"
                  innerRadius={80}
                  outerRadius={110}
                  paddingAngle={8}
                  dataKey="value"
                >
                  {classData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#09090b', border: '1px solid #27272a', borderRadius: '16px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-4 mt-8">
            {classData.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-text-secondary">{item.name}</span>
                </div>
                <span className="text-xs font-black text-text-primary">{item?.value?.toLocaleString('tr-TR') || "0"} TL</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-8">
        <h3 className="text-2xl font-black uppercase tracking-tighter text-text-primary flex items-center gap-4 italic">
          Son Finansal İşlemler (Canlı)
        </h3>
        <div className="glass-card overflow-hidden border border-border-base rounded-[2.5rem]">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-bg-secondary/50 border-b border-border-base">
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">Müşteri / Tarih</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">Yöntem / Tip</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">Miktar</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">Durum</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted text-right">Detay</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-base">
              {transactions.map((tx: any, idx: number) => (
                <motion.tr 
                  key={tx.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="hover:bg-bg-secondary/20 transition-colors group"
                >
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-bg-secondary flex items-center justify-center font-bold text-amber-500">
                        {tx.user.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-text-primary">{tx.user}</p>
                        <p className="text-[10px] text-text-muted font-black uppercase tracking-widest">{tx.date} @ {tx.time}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                     <p className="text-sm font-medium text-text-secondary italic">{tx.method}</p>
                     <p className="text-[9px] font-black uppercase text-zinc-600 tracking-widest">{tx.type}</p>
                  </td>
                  <td className="px-8 py-6 text-lg font-black text-text-primary">
                    {tx?.amount?.toLocaleString('tr-TR') || "0"} TL
                  </td>
                  <td className="px-8 py-6">
                    <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                      tx.type === 'REFUND' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                      tx.status === 'Tamamlandı' 
                      ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' 
                      : 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                    }`}>
                      {tx.type === 'REFUND' ? 'İADE EDİLDİ' : tx.status}
                    </span>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <button className="text-[10px] font-black uppercase tracking-widest text-text-muted hover:text-amber-500 transition-colors cursor-pointer">İNCELE</button>
                  </td>
                </motion.tr>
              ))}
              {transactions.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center text-text-muted italic text-xs font-black uppercase tracking-widest opacity-40">
                    Henüz hiçbir finansal işlem gerçekleşmedi.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function KPIBox({ title, value, trend, subtitle, color, gradient }: any) {
  return (
    <div className={`glass-card p-10 border border-border-base rounded-[2.5rem] bg-gradient-to-br ${gradient || 'from-transparent'} to-transparent relative overflow-hidden group`}>
      <div className="absolute right-0 top-0 w-32 h-32 bg-white/5 blur-3xl rounded-full -translate-x-1/2 -translate-y-1/2 group-hover:bg-white/10 transition-colors"></div>
      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-text-muted mb-6">{title}</p>
      <div className="space-y-2">
        <h2 className={`text-5xl font-black tracking-tighter ${color}`}>{value}</h2>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-emerald-500 uppercase tracking-widest">{trend}</span>
          <span className="text-[11px] font-medium text-text-muted italic">{subtitle}</span>
        </div>
      </div>
    </div>
  );
}
