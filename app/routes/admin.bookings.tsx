import { useLoaderData, Form, useNavigation, useRevalidator } from "react-router";
import { useEffect, useState } from "react";
import { prisma } from "~/lib/db.server";
import { requireAdmin } from "~/lib/auth.server";
import { sendCancellationEmail } from "~/lib/notifications.server";
import { motion, AnimatePresence } from "framer-motion";

export async function loader({ request }: any) {
  await requireAdmin(request);
  const bookings = await prisma.booking.findMany({
    include: {
      user: true,
      class: {
        include: { category: true }
      }
    },
    orderBy: { date: 'desc' }
  });
  return { bookings };
}

export async function action({ request }: any) {
  await requireAdmin(request);
  const formData = await request.formData();
  const bookingId = formData.get("bookingId") as string;
  const intent = formData.get("intent");

  if (intent === "cancel") {
    const cancelReason = formData.get("cancelReason") as string || "Neden belirtilmedi.";
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { 
        class: true,
        user: true
      }
    });

    if (booking) {
      // 1. İptal işlemi
      await prisma.booking.update({
        where: { id: bookingId },
        data: { status: 'cancelled' }
      });

      // 2. İade işlemi (Eğer ödendiyse)
      if (booking.paymentStatus === 'paid') {
        const amount = booking.pricePaid || booking.class.price;
        
        await prisma.user.update({
          where: { id: booking.userId },
          data: { balance: { increment: amount } }
        });
        
        // Use type assertion since transaction model was added recently
        const anyPrisma = prisma as any;
        if (anyPrisma.transaction) {
          await anyPrisma.transaction.create({
            data: {
              userId: booking.userId,
              amount,
              type: 'REFUND',
              method: 'WALLET',
              bookingId
            }
          });
        }
      }

      // 3. Bildirim oluşturma
      await (prisma as any).notification.create({
        data: {
          userId: booking.userId,
          title: "Ders İptali",
          message: `${booking.class.name} dersiniz iptal edildi. Neden: ${cancelReason}`,
          type: "cancellation",
          read: false
        }
      });

      // 4. E-posta bildirimi gönder (Eş zamanlı)
      await sendCancellationEmail(booking, cancelReason);
    }

    return { success: true };
  }

  if (intent === "approve") {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { class: true }
    });

    if (booking) {
      // Ödeme durumunu güncelle
      await prisma.booking.update({
        where: { id: bookingId },
        data: { paymentStatus: 'paid', paymentMethod: 'ADMIN_MANUAL' }
      });

      // XP/FitPuan Güncelleme (+10 veya ders puanı)
      const pointsToAdd = booking.class.points || 10;
      await prisma.user.update({
        where: { id: booking.userId },
        data: { fitPoints: { increment: pointsToAdd } } as any
      });

      // Finansal işlem kaydı
      const anyPrisma = prisma as any;
      if (anyPrisma.transaction) {
        await anyPrisma.transaction.create({
          data: {
            userId: booking.userId,
            amount: booking.pricePaid || booking.class.price,
            type: 'PAYMENT',
            method: 'ADMIN_MANUAL',
            bookingId
          }
        });
      }

      // Ödülleri kontrol et
      try {
        const { checkAndGrantAwards } = await import("~/lib/awards.server");
        await checkAndGrantAwards(booking.userId);
      } catch (e) {
        console.error("Award check failed:", e);
      }
    }
    return { success: true };
  }

  return null;
}

export default function AdminBookings() {
  const { bookings } = useLoaderData<typeof loader>();
  const { revalidate } = useRevalidator();
  const [searchTerm, setSearchTerm] = useState("");
  const [cancelingBooking, setCancelingBooking] = useState<any>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      revalidate();
    }, 30000); // 30 saniye
    return () => clearInterval(interval);
  }, [revalidate]);

  const filteredBookings = bookings.filter(b =>
    b.user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.class.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-12 pb-20">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div>
          <h1 className="text-4xl font-black tracking-tighter mb-2 italic text-text-primary uppercase">Katılımcı Takibi</h1>
          <p className="text-text-secondary font-medium italic">Tüm rezervasyonları ve katılım durumlarını gerçek zamanlı takip edin.</p>
        </div>

        <div className="relative w-full md:w-80 group">
          <input
            type="text"
            placeholder="Müşteri veya ders ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-bg-secondary border border-border-base rounded-2xl px-6 py-4 pl-12 focus:outline-none focus:border-amber-500/50 transition-all font-medium text-sm"
          />
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted group-focus-within:text-amber-500 transition-colors" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
        </div>
      </header>

      <div className="glass-card overflow-hidden border border-border-base rounded-[2.5rem]">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-bg-secondary/50 border-b border-border-base">
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">Müşteri</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">Ders & Kategori</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">Randevu Tarihi</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">Durum</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted text-right">İşlemler</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-base">
            <AnimatePresence mode="popLayout">
              {filteredBookings.map((booking: any, idx: number) => (
                <motion.tr
                  key={booking.id}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ delay: Math.min(idx * 0.02, 0.5) }}
                  className="hover:bg-bg-secondary/20 transition-colors group"
                >
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 font-bold">
                        {booking.user.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-text-primary">{booking.user.name}</p>
                        <p className="text-[10px] text-text-muted font-black uppercase tracking-widest">{booking.user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div>
                      <p className="font-bold text-text-primary text-sm">{booking.class.name}</p>
                      <span className="text-[9px] font-black text-amber-500 uppercase tracking-widest bg-amber-500/5 px-2 py-0.5 rounded border border-amber-500/10">
                        {booking.class.category.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="text-sm">
                      <p className="font-bold text-text-primary">{new Date(booking.date).toLocaleDateString('tr-TR', { day: '2-digit', month: 'long' })}</p>
                      <p className="text-[10px] text-text-muted font-black uppercase tracking-widest">Saat: {booking.time}</p>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                      booking.status === 'cancelled'
                        ? 'bg-red-500/10 text-red-500 border-red-500/20'
                        : booking.paymentStatus === 'paid'
                          ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                    }`}>
                      {booking.status === 'cancelled' 
                        ? 'İPTAL EDİLDİ' 
                        : booking.paymentStatus === 'paid' 
                          ? 'ONAYLANDI' 
                          : 'ÖDEME BEKLENİYOR'}
                    </span>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex items-center justify-end gap-4">
                      {booking.status === 'active' && booking.paymentStatus === 'pending' && (
                        <Form method="post">
                          <input type="hidden" name="bookingId" value={booking.id} />
                          <input type="hidden" name="intent" value="approve" />
                          <button 
                            type="submit"
                            className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-500 hover:text-emerald-400 transition-colors"
                          >
                            ONAYLA
                          </button>
                        </Form>
                      )}
                      
                      {booking.status === 'active' && (
                        <button 
                          onClick={() => setCancelingBooking(booking)}
                          className="text-[10px] font-black uppercase tracking-[0.2em] text-red-500 hover:text-red-400 transition-colors"
                        >
                          İptal Et
                        </button>
                      )}
                    </div>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
            {filteredBookings.length === 0 && (
              <tr>
                <td colSpan={5} className="px-8 py-20 text-center text-text-muted italic text-sm">Arama kriterlerine uygun rezervasyon bulunamadı.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    <AnimatePresence>
        {cancelingBooking && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{opacity:0, y:20, scale:0.95}} 
              animate={{opacity:1, y:0, scale:1}} 
              exit={{opacity:0, y:20, scale:0.95}} 
              className="glass-card p-8 rounded-[2.5rem] w-full max-w-md border border-white/10 shadow-2xl relative"
            >
              <button onClick={() => setCancelingBooking(null)} className="absolute top-6 right-6 text-zinc-500 hover:text-white transition-colors">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
              </button>
              
              <div className="mb-8 mt-2">
                <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center text-red-500 mb-6 mx-auto">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
                </div>
                <h3 className="text-2xl font-black italic uppercase text-red-500 text-center mb-2">İptal Nedeni</h3>
                <p className="text-zinc-400 text-xs text-center font-medium">Müşteriye bildirilecek resmi iptal nedenini giriniz.</p>
              </div>

              <Form method="post" onSubmit={() => setCancelingBooking(null)} className="flex flex-col">
                <input type="hidden" name="bookingId" value={cancelingBooking.id} />
                <input type="hidden" name="intent" value="cancel" />
                
                <textarea 
                  name="cancelReason" 
                  required 
                  placeholder="Örn: Eğitmen rahatsızlandı, teknik arıza vb." 
                  className="w-full bg-black/40 border border-white/10 rounded-2xl p-5 text-sm outline-none focus:border-red-500/50 mb-6 min-h-[120px] resize-none text-white placeholder-zinc-600"
                ></textarea>
                
                <div className="flex gap-4">
                  <button type="button" onClick={() => setCancelingBooking(null)} className="flex-1 py-4 rounded-xl border border-white/10 text-zinc-400 font-black text-[10px] uppercase tracking-widest hover:bg-white/5 transition-colors">
                    Vazgeç
                  </button>
                  <button type="submit" className="flex-1 py-4 rounded-xl bg-red-500 text-white font-black text-[10px] uppercase tracking-widest hover:bg-red-600 transition-colors shadow-lg shadow-red-500/20">
                    İPTAL ET
                  </button>
                </div>
              </Form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
