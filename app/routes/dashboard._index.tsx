import { prisma } from "~/lib/db.server";
type Route = any;
import { Form, useNavigation, Link, useLoaderData } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import { requireUserId } from "~/lib/auth.server";
import { useState, useEffect } from "react";
import { CountdownWidget } from "~/components/CountdownWidget";

export const meta: any = () => {
  return [
    { title: "Profilim & Rezervasyonlarım | Gymgym'e" },
  ];
};

export async function loader({ request }: any) {
  const userId = await requireUserId(request);

  const [user, notificationsResult, transactionsResult] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      include: {
        bookings: {
          include: {
            class: {
              include: {
                category: true,
                instructor: true
              }
            }
          },
          orderBy: [
            { date: 'asc' },
            { time: 'asc' }
          ]
        },
        awards: true,
      } as any
    }),
    (prisma as any).notification ? (prisma as any).notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 10
    }) : Promise.resolve([]),
    (prisma as any).transaction ? (prisma as any).transaction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 5
    }) : Promise.resolve([])
  ]);

  if (!user) throw new Response("Kullanıcı bulunamadı", { status: 404 });

  const notifications = notificationsResult || [];
  const transactions = transactionsResult || [];

  const activeBookings = (user as any).bookings.filter((b: any) => b.status === 'active');
  const pastBookings = (user as any).bookings.filter((b: any) => b.status === 'cancelled');
  const nearestBooking = activeBookings[0] || null;
  const totalPoints = (user as any).fitPoints || 0;

  return { user, activeBookings, pastBookings, totalPoints, nearestBooking, notifications, transactions };
}

export async function action({ request }: any) {
  const userId = await requireUserId(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "cancel") {
    const bookingId = formData.get("bookingId") as string;
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { class: true }
    });

    if (booking && booking.userId === userId) {
      if (booking.paymentStatus === 'paid') {
        const amount = booking.pricePaid || booking.class.price;
        await prisma.user.update({
          where: { id: userId },
          data: { balance: { increment: amount } }
        });
        await (prisma as any).transaction.create({
          data: { userId, amount, type: 'REFUND', method: 'WALLET', bookingId }
        });
      }
      await prisma.booking.update({
        where: { id: bookingId },
        data: { status: 'cancelled' }
      });
    }
  }

  if (intent === "process_payment") {
    const bookingId = formData.get("bookingId") as string;
    const amount = parseFloat(formData.get("amount") as string);
    const method = formData.get("method") as string;

    if (method === "WALLET") {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user || (user as any).balance < amount) return { error: "Yetersiz bakiye" };
      await prisma.user.update({ where: { id: userId }, data: { balance: { decrement: amount } } });
    }

    const booking = await prisma.booking.update({
      where: { id: bookingId },
      data: { paymentStatus: 'paid', paymentMethod: method },
      include: { class: true }
    });

    await (prisma as any).transaction.create({
      data: { userId, amount, type: 'PAYMENT', method, bookingId }
    });

    // XP/Puan Güncelleme (+10 veya ders puanı)
    const pointsToAdd = booking.class.points || 10;
    await prisma.user.update({
      where: { id: userId },
      data: { fitPoints: { increment: pointsToAdd } } as any
    });

    // Ödülleri kontrol et
    try {
      const { checkAndGrantAwards } = await import("~/lib/awards.server");
      await checkAndGrantAwards(userId);
    } catch (e) {
      console.error("Award check failed:", e);
    }

    return { success: true };
  }

  if (intent === "pay_all") {
    const method = formData.get("method") as string;
    const unpaidBookings = await prisma.booking.findMany({
      where: { userId, status: 'active', paymentStatus: 'pending' },
      include: { class: true }
    });
    const totalAmount = unpaidBookings.reduce((sum: number, b: any) => sum + (b.pricePaid || b.class?.price || 0), 0);

    if (totalAmount > 0) {
      if (method === "WALLET") {
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user || (user as any).balance < totalAmount) return { error: "Yetersiz bakiye" };
        await prisma.user.update({ where: { id: userId }, data: { balance: { decrement: totalAmount } } });
      }
      await (prisma as any).transaction.create({
        data: { userId, amount: totalAmount, type: 'PAYMENT', method }
      });
      await prisma.booking.updateMany({
        where: { userId, status: 'active', paymentStatus: 'pending' },
        data: { paymentStatus: 'paid', paymentMethod: method }
      });

      // Toplu XP Güncelleme
      const totalPointsToAdd = unpaidBookings.reduce((sum: number, b: any) => sum + (b.class.points || 10), 0);
      await prisma.user.update({
        where: { id: userId },
        data: { fitPoints: { increment: totalPointsToAdd } } as any
      });

      // Ödülleri kontrol et
      try {
        const { checkAndGrantAwards } = await import("~/lib/awards.server");
        await checkAndGrantAwards(userId);
      } catch (e) {
        console.error("Award check failed:", e);
      }
    }
    return { success: true };
  }

  if (intent === "topup_wallet") {
    const amount = parseFloat(formData.get("amount") as string);
    await prisma.user.update({ where: { id: userId }, data: { balance: { increment: amount } } });
    await (prisma as any).transaction.create({
      data: { userId, amount, type: 'TOPUP', method: 'CARD' }
    });
    return { success: true };
  }

  if (intent === "updateProfile") {
    const name = formData.get("name") as string;
    const age = formData.get("age") ? parseInt(formData.get("age") as string) : null;
    const gender = formData.get("gender") as string;
    const weight = formData.get("weight") ? parseFloat(formData.get("weight") as string) : null;
    const height = formData.get("height") ? parseFloat(formData.get("height") as string) : null;
    await prisma.user.update({ where: { id: userId }, data: { name, age, gender, weight, height } });
  }

  if (intent === "markRead") {
    const notificationId = formData.get("notificationId") as string;
    await (prisma as any).notification.update({ where: { id: notificationId, userId }, data: { read: true } });
  }

  if (intent === "markAllRead") {
    await (prisma as any).notification.updateMany({ where: { userId, read: false }, data: { read: true } });
  }

  return { success: true };
}

export default function Dashboard() {
  const { user, activeBookings, totalPoints, nearestBooking, notifications, transactions } = useLoaderData<typeof loader>();
  const [mounted, setMounted] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [activePayment, setActivePayment] = useState<any>(null);
  const [showWalletModal, setShowWalletModal] = useState(false);
  const navigation = useNavigation();

  useEffect(() => { setMounted(true); }, []);

  const unpaidBookings = activeBookings.filter((b: any) => b.paymentStatus !== 'paid');
  const totalUnpaidAmount = unpaidBookings.reduce((sum: number, b: any) => sum + (b.pricePaid || b.class?.price || 0), 0);

  // TAKVİM MANTIĞI
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  const todayDate = now.getDate();
  const monthName = now.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay(); // 0=Sun, 1=Mon...
  const startOffset = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1; // Pazartesi başlangıçlı hizalama

  const calendarDays = [];
  // Boş günleri ekle (ay başı hizalaması için)
  for (let i = 0; i < startOffset; i++) { calendarDays.push(null); }
  // Ayın günlerini ekle
  for (let i = 1; i <= daysInMonth; i++) { calendarDays.push(i); }

  return (
    <div className="max-w-7xl mx-auto px-6 py-20">
      {/* Notifications Section */}
      <section className="mb-16">
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-2xl font-black tracking-tight flex items-center gap-4 italic uppercase">
            Bildirimler
            {notifications.some((n: any) => !n.read) && (
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
            )}
          </h3>
          {notifications.some((n: any) => !n.read) && (
            <Form method="post">
              <input type="hidden" name="intent" value="markAllRead" />
              <button type="submit" className="text-[10px] font-black uppercase tracking-widest text-text-muted hover:text-amber-500 transition-colors">Tümünü Okundu İşaretle</button>
            </Form>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {notifications.map((n: any) => (
            <div key={n.id} className={`glass-card p-6 border relative group ${!n.read ? 'border-amber-500/30 bg-amber-500/5' : 'border-border-base bg-bg-secondary/20'}`}>
              <div className="flex items-start gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0 ${n.type === 'CANCELLED' ? 'bg-red-500/10 text-red-500' : 'bg-amber-500/10 text-amber-500'}`}>
                  {n.type === 'CANCELLED' ? '🚫' : '✨'}
                </div>
                <div className="flex-grow">
                  <p className="text-xs font-black uppercase tracking-widest text-text-muted mb-1">{n.title}</p>
                  <p className="text-sm font-bold text-text-primary mb-2 leading-tight">{n.message}</p>
                  <div className="flex items-center justify-between mt-auto">
                    <span className="text-[9px] font-medium text-text-muted">{mounted ? new Date(n.createdAt).toLocaleDateString('tr-TR') : "-"}</span>
                    {!n.read && (
                      <Form method="post">
                        <input type="hidden" name="notificationId" value={n.id} />
                        <input type="hidden" name="intent" value="markRead" />
                        <button type="submit" className="text-[9px] font-black uppercase tracking-widest text-amber-500 hover:underline">OKUNDU</button>
                      </Form>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <header className="mb-16 flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div>
          <h1 className="text-5xl font-black tracking-tighter italic uppercase">Üye Paneli</h1>
          <p className="text-zinc-500 mt-2 font-medium italic">Profilinizi, ödemelerinizi ve başarılarınızı takip edin.</p>
        </div>
        <div className="flex gap-4">
          <div className="glass px-8 py-4 rounded-[2rem] border-amber-500/20 bg-amber-500/5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 font-black">
              {Math.floor(totalPoints / 100) + 1}
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Mevcut Seviye</p>
              <p className="text-sm font-black text-amber-500 uppercase">SEVİYE {Math.floor(totalPoints / 100) + 1}</p>
            </div>
          </div>
        </div>
      </header>

      {nearestBooking && <CountdownWidget booking={nearestBooking} />}

      <div className="flex flex-col lg:flex-row gap-12 items-start">
        <aside className="w-full lg:w-1/3 space-y-8 lg:sticky lg:top-32">
          <div className="glass p-10 rounded-[3rem] border-white/5 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8">
              <button onClick={() => setIsEditing(!isEditing)} className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /><path d="m15 5 4 4" /></svg>
              </button>
            </div>

            <div className="text-center mb-10">
              <div className="w-32 h-32 rounded-[2.5rem] bg-gradient-to-br from-amber-400 to-amber-600 mx-auto mb-6 flex items-center justify-center text-black text-5xl font-black border-8 border-zinc-950 rotate-3 shadow-2xl relative">
                {user.name.charAt(0)}
              </div>

              <AnimatePresence mode="wait">
                {isEditing ? (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                    <Form method="post" className="space-y-4">
                      <input type="hidden" name="intent" value="updateProfile" />
                      <input type="text" name="name" defaultValue={user.name} className="w-full bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-center font-bold outline-none focus:border-amber-500/50" />
                      <div className="grid grid-cols-2 gap-4">
                        <input type="number" name="age" defaultValue={user.age || ""} className="w-full bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-center text-sm outline-none no-spinner" placeholder="Yaş" />
                        <select name="gender" defaultValue={user.gender || ""} className="w-full bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-sm outline-none">
                          <option value="erkek">Erkek</option>
                          <option value="kadın">Kadın</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <input type="number" step="0.1" name="height" defaultValue={user.height || ""} className="w-full bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-center text-sm outline-none no-spinner" placeholder="Boy (cm)" />
                        <input type="number" step="0.1" name="weight" defaultValue={user.weight || ""} className="w-full bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-center text-sm outline-none no-spinner" placeholder="Kilo (kg)" />
                      </div>
                      <button type="submit" className="btn-primary w-full !py-3 !text-[10px]">KAYDET</button>
                    </Form>
                  </motion.div>
                ) : (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                    <h2 className="text-3xl font-black mb-1 tracking-tight italic">{user.name}</h2>
                    <p className="text-zinc-500 text-sm font-medium mb-6">{user.email}</p>
                    <div className="flex flex-wrap justify-center gap-2 mb-4">
                      {user.age && <span className="glass px-3 py-1 rounded-full text-[9px] font-black text-zinc-400 border-white/5">{user.age} YAŞ</span>}
                      {user.gender && <span className="glass px-3 py-1 rounded-full text-[9px] font-black text-zinc-400 border-white/5 uppercase">{user.gender}</span>}
                      {user.height && <span className="glass px-3 py-1 rounded-full text-[9px] font-black text-zinc-400 border-white/5">{user.height} cm</span>}
                      {user.weight && <span className="glass px-3 py-1 rounded-full text-[9px] font-black text-zinc-400 border-white/5">{user.weight} kg</span>}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div className="p-6 bg-white/5 rounded-3xl border border-white/5 relative overflow-hidden group">
                <span className="text-[9px] text-zinc-500 uppercase font-black tracking-[0.2em] mb-1 block">FitPuan XP</span>
                <span className="text-3xl font-black text-amber-500">{totalPoints} <span className="text-[10px] text-zinc-600 ml-1">XP</span></span>
              </div>

              <div className="p-6 bg-cyan-500/5 rounded-3xl border border-cyan-500/10 relative overflow-hidden group">
                <span className="text-[9px] text-zinc-500 uppercase font-black tracking-[0.2em] mb-1 block">Cüzdan Bakiyesi</span>
                <div className="flex items-end justify-between">
                  <span className="text-3xl font-black text-cyan-400">{(user.balance || 0).toLocaleString('tr-TR')} TL</span>
                  <button onClick={() => setShowWalletModal(true)} className="text-[9px] font-black uppercase tracking-widest text-cyan-400 hover:underline">YÜKLE +</button>
                </div>
              </div>
            </div>
          </div>
        </aside>

        <div className="w-full lg:w-2/3 space-y-16">
          {/* REAL CALENDAR SECTION */}
          <section>
            <div className="flex items-center justify-between mb-10">
              <h3 className="text-3xl font-black tracking-tight italic uppercase flex items-center gap-4">
                Antrenman Takvimim
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 bg-white/5 px-4 py-1 rounded-full border border-white/5 italic">Gerçek Zamanlı</span>
              </h3>
              <p className="text-[10px] font-black uppercase tracking-widest text-amber-500">{monthName}</p>
            </div>

            <div className="glass p-10 rounded-[3rem] border-white/5 bg-white/[0.02]">
              <div className="grid grid-cols-7 gap-4 mb-6">
                {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(day => (
                  <div key={day} className="text-center text-[10px] font-black uppercase tracking-[0.2em] text-zinc-600">{day}</div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-4">
                {calendarDays.map((day, i) => {
                  if (day === null) return <div key={`empty-${i}`} className="aspect-square"></div>;

                  const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                  const isToday = day === todayDate;
                  const dayBookings = activeBookings.filter((b: any) => b.date === dateStr);
                  const hasBooking = dayBookings.length > 0;

                  return (
                    <div
                      key={day}
                      className={`aspect-square rounded-2xl border flex flex-col items-center justify-center relative group transition-all duration-300 ${isToday ? 'border-amber-500 bg-amber-500/10' : 'border-white/5 bg-black/20 hover:border-white/20'
                        }`}
                    >
                      <span className={`text-sm font-black ${isToday ? 'text-amber-500' : 'text-zinc-500'}`}>{day}</span>

                      {hasBooking && (
                        <div className="absolute bottom-3 flex gap-1">
                          {dayBookings.map((b: any, idx: number) => (
                            <motion.div
                              key={idx}
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              className="w-1.5 h-1.5 rounded-full bg-amber-500 shadow-[0_0_8px_#f59e0b]"
                            />
                          ))}
                        </div>
                      )}

                      {hasBooking && (
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block z-20">
                          <div className="glass px-3 py-2 rounded-xl border border-white/10 whitespace-nowrap text-[9px] font-black uppercase tracking-widest text-amber-500 bg-black/90 backdrop-blur-md shadow-2xl">
                            {dayBookings[0].class.name} @ {dayBookings[0].time}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section>
            <h3 className="text-3xl font-black mb-10 tracking-tight italic flex items-center gap-4 uppercase">
              Yaklaşan Derslerim
              {activeBookings.length > 0 && (
                <span className="inline-flex items-center justify-center bg-amber-500 text-black text-xs font-black px-3 py-1 rounded-full">{activeBookings.length}</span>
              )}
            </h3>
            <div className="grid gap-6">
              {activeBookings.map((booking: any) => (
                <article key={booking.id} className="glass p-8 flex flex-col md:flex-row items-center justify-between gap-10 group border-white/5 hover:border-amber-500/20 transition-all rounded-[2.5rem]">
                  <div className="flex items-center gap-8 w-full">
                    <div className="w-24 h-24 rounded-[2rem] overflow-hidden flex-shrink-0 relative">
                      <img src={booking.class.image} alt={booking.class.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                    </div>
                    <div className="flex-grow">
                      <span className="text-[9px] font-black uppercase tracking-widest text-amber-500">{booking.class.category?.name}</span>
                      <h4 className="text-2xl font-black mb-2 tracking-tight italic uppercase">{booking.class.name}</h4>
                      <div className="flex flex-wrap gap-x-6 gap-y-2">
                        <p className="text-zinc-200 text-sm font-bold">{mounted ? new Date(booking.date).toLocaleDateString('tr-TR') : "-"} @ {booking.time}</p>
                        <span className={`text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full border ${booking.paymentStatus === 'paid' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-amber-500/10 text-amber-500 border-amber-500/20'}`}>
                          {booking.paymentStatus === 'paid' ? 'ONAYLANDI' : 'ÖDEME BEKLENİYOR'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 w-full md:w-auto">
                    {booking.paymentStatus !== 'paid' && (
                      <button onClick={() => setActivePayment(booking)} className="btn-primary !px-8 !py-4 shadow-lg shadow-amber-500/20">ÖDEME YAP ({(booking.pricePaid || booking.class.price).toLocaleString('tr-TR')} TL)</button>
                    )}
                    <Form method="post">
                      <input type="hidden" name="bookingId" value={booking.id} />
                      <input type="hidden" name="intent" value="cancel" />
                      <button type="submit" className="text-zinc-500 hover:text-red-500 text-[10px] font-black uppercase tracking-widest px-8 py-2">İPTAL ET</button>
                    </Form>
                  </div>
                </article>
              ))}
            </div>
            {unpaidBookings.length > 0 && (
              <div className="mt-8 flex justify-end">
                <button
                  onClick={() => setActivePayment('bulk')}
                  className="btn-primary flex items-center gap-3 font-black tracking-widest text-sm"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></svg>
                  TÜMÜNÜ ÖDE ({totalUnpaidAmount.toLocaleString('tr-TR')} TL)
                </button>
              </div>
            )}
          </section>

          <section>
            <h3 className="text-3xl font-black mb-10 tracking-tight italic uppercase">Son İşlemlerim</h3>
            <div className="glass overflow-hidden border border-white/5 rounded-[2.5rem]">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-white/5 border-b border-white/5">
                    <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-zinc-500">İşlem</th>
                    <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-zinc-500">Miktar</th>
                    <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-zinc-500">Yöntem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {transactions.map((tx: any) => (
                    <tr key={tx.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-8 py-6">
                        <p className={`font-bold uppercase text-xs ${tx.type === 'REFUND' ? 'text-red-400' : 'text-text-primary'}`}>
                          {tx.type === 'PAYMENT' ? 'DERS ÖDEMESİ' : tx.type === 'REFUND' ? 'İADE EDİLDİ' : 'BAKİYE YÜKLEME'}
                        </p>
                        <p className="text-[9px] text-zinc-500 font-black mt-1">{mounted ? new Date(tx.createdAt).toLocaleDateString('tr-TR') : "-"}</p>
                      </td>
                      <td className="px-8 py-6 text-sm font-black text-text-primary">{(tx.amount || 0).toLocaleString('tr-TR')} TL</td>
                      <td className="px-8 py-6 text-[9px] font-black uppercase text-zinc-500">{tx.method}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>

      <AnimatePresence>
        {activePayment && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 backdrop-blur-2xl bg-black/60">
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="glass-card w-full max-w-lg p-12 overflow-hidden border-white/10 rounded-[3rem] shadow-2xl relative text-center">
              <button onClick={() => setActivePayment(null)} className="absolute top-8 right-8 text-zinc-500"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6L6 18M6 6l12 12" /></svg></button>
              <h3 className="text-3xl font-black mb-10 italic uppercase">Güvenli Ödeme</h3>
              <Form method="post" className="space-y-6" onSubmit={() => setActivePayment(null)}>
                <input type="hidden" name="intent" value={activePayment === 'bulk' ? "pay_all" : "process_payment"} />
                {activePayment !== 'bulk' && <input type="hidden" name="bookingId" value={activePayment.id} />}
                <input type="hidden" name="amount" value={activePayment === 'bulk' ? totalUnpaidAmount : (activePayment.pricePaid || activePayment.class.price)} />
                <div className="grid grid-cols-1 gap-4 text-left">
                  <label className="p-5 bg-white/5 border border-white/5 rounded-2xl flex items-center gap-4 cursor-pointer hover:border-amber-500/30 transition-all">
                    <input type="radio" name="method" value="CARD" defaultChecked className="accent-amber-500" />
                    <div><p className="text-sm font-black italic">Kredi Kartı</p><p className="text-[10px] text-zinc-500">Banka veya Kredi Kartı</p></div>
                  </label>
                  <label className="p-5 bg-white/5 border border-white/5 rounded-2xl flex items-center gap-4 cursor-pointer hover:border-amber-500/30 transition-all">
                    <input type="radio" name="method" value="WALLET" className="accent-amber-500" disabled={(user.balance || 0) < (activePayment === 'bulk' ? totalUnpaidAmount : (activePayment.pricePaid || activePayment.class.price))} />
                    <div><p className="text-sm font-black italic">Cüzdan</p><p className="text-[10px] text-zinc-500">Mevcut: {user.balance?.toLocaleString('tr-TR') || "0"} TL</p></div>
                  </label>
                </div>
                <button type="submit" className="btn-primary w-full !py-5 shadow-xl shadow-amber-500/20">ÖDEMEYİ TAMAMLA</button>
              </Form>
            </motion.div>
          </div>
        )}

        {showWalletModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 backdrop-blur-2xl bg-black/60">
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="glass-card w-full max-w-md p-12 overflow-hidden border-white/10 rounded-[3rem] shadow-2xl relative text-center">
              <button onClick={() => setShowWalletModal(false)} className="absolute top-8 right-8 text-zinc-500"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6L6 18M6 6l12 12" /></svg></button>
              <h3 className="text-3xl font-black mb-10 italic uppercase">Bakiye Yükle</h3>
              <Form method="post" className="space-y-6" onSubmit={() => setShowWalletModal(false)}>
                <input type="hidden" name="intent" value="topup_wallet" />
                <div className="grid grid-cols-2 gap-4">
                  {[100, 250, 500, 1000].map(amount => (
                    <label key={amount} className="cursor-pointer">
                      <input type="radio" name="amount" value={amount} className="hidden peer" defaultChecked={amount === 250} />
                      <div className="p-4 bg-white/5 border border-white/5 rounded-2xl peer-checked:border-amber-500/50 peer-checked:bg-amber-500/10 font-black">{amount} TL</div>
                    </label>
                  ))}
                </div>
                <button type="submit" className="w-full bg-amber-500 text-black py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-lg shadow-amber-500/20">Yükle ✨</button>
              </Form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
