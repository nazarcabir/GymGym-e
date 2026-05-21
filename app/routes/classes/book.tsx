import { prisma } from "~/lib/db.server";
import type { Route } from "./+types/book";
import { Form, redirect, useNavigation, useActionData, useSearchParams, Link } from "react-router";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { requireUserId } from "~/lib/auth.server";
import confetti from "canvas-confetti";
import { sendBookingConfirmationEmail } from "~/lib/notifications.server";

export const meta: Route.MetaFunction = () => {
  return [
    { title: "Rezervasyon | Gymgym'e" },
  ];
};

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireUserId(request);
  const { slug } = params;
  const classItem = await prisma.class.findUnique({
    where: { slug },
    include: {
      category: true,
      instructor: true
    }
  });

  if (!classItem) {
    throw new Response("Ders bulunamadı", { status: 404 });
  }

  const timeSlots = ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00", "18:00", "19:00"];

  // Mevcut tüm rezervasyonları çek (kapasite kontrolü için)
  const bookings = await prisma.booking.findMany({
    where: { classId: classItem.id, status: 'active' },
    select: { date: true, time: true }
  });

  return { classItem, timeSlots, bookings };
}

export async function action({ request, params }: Route.ActionArgs) {
  const userId = await requireUserId(request);
  const formData = await request.formData();
  const date = formData.get("date") as string;
  const time = formData.get("time") as string;

  if (!date || !time) {
    return { error: "Lütfen tarih ve saat seçin." };
  }

  const classItem = await prisma.class.findUnique({
    where: { slug: params.slug },
    include: {
      _count: {
        select: {
          bookings: {
            where: { date, time, status: 'active' }
          }
        }
      }
    }
  });

  if (!classItem) return redirect("/classes");

  // Kapasite Kontrolü
  if (classItem._count.bookings >= classItem.capacity) {
    return { error: "Bu saat dilimi maalesef dolmuş. Lütfen başka bir zaman seçin." };
  }

  // Çakışma Kontrolü (Aynı kullanıcı aynı dersi aynı saate rezerve etmiş mi?)
  const existing = await prisma.booking.findFirst({
    where: { userId, classId: classItem.id, date, time, status: 'active' }
  });

  if (existing) {
    return { error: "Zaten bu saat için bir rezervasyonunuz bulunuyor." };
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return { error: "Kullanıcı bulunamadı." };

    // Bakiye Kontrolü
    if (user.balance < classItem.price) {
      return { 
        error: `Yetersiz bakiye. Bu ders için ${classItem.price.toLocaleString('tr-TR')} TL gerekiyor, cüzdanınızda ${(user.balance || 0).toLocaleString('tr-TR')} TL var.` 
      };
    }

    const booking = await prisma.$transaction(async (tx) => {
      // 1. Cüzdan Bakiyesini Düş ve XP Ekle
      await tx.user.update({
        where: { id: userId },
        data: { 
          balance: { decrement: classItem.price },
          fitPoints: { increment: classItem.points || 10 }
        } as any
      });

      // 2. Rezervasyonu 'ÖDENDİ' Olarak Oluştur
      const newBooking = await tx.booking.create({
        data: {
          userId,
          classId: classItem.id,
          date,
          time,
          pricePaid: classItem.price,
          paymentStatus: 'paid',
          paymentMethod: 'WALLET'
        },
        include: {
          user: true,
          class: {
            include: { instructor: true }
          }
        }
      });

      // 3. Finansal İşlem Kaydı Oluştur (Transaction Tablosu)
      await (tx as any).transaction.create({
        data: {
          userId,
          amount: classItem.price,
          type: 'PAYMENT',
          method: 'WALLET',
          bookingId: newBooking.id
        }
      });

      return newBooking;
    });

    // Email gönder (Sessiz hata yönetimi)
    try {
      await sendBookingConfirmationEmail(booking);
    } catch (emailError) {
      console.error("❌ [RESERVATION EMAIL FAILED]", emailError);
    }

    // Ödülleri kontrol et
    try {
      const { checkAndGrantAwards } = await import("~/lib/awards.server");
      await checkAndGrantAwards(userId);
    } catch (awardError) {
      console.error("❌ [AWARD CHECK FAILED]", awardError);
    }
  } catch (e) {
    console.error("Booking Error:", e);
    return { error: "Rezervasyon oluşturulurken bir hata oluştu." };
  }

  // Başarı durumunda aynı sayfada kalıp modal göstermek için
  const url = new URL(request.url);
  url.searchParams.set("success", "true");
  url.searchParams.set("pts", classItem.points.toString());
  return redirect(url.toString());
}

export default function Booking({ loaderData }: Route.ComponentProps) {
  const { classItem, timeSlots, bookings } = loaderData;
  const actionData = useActionData() as { error?: string } | undefined;
  const [searchParams] = useSearchParams();

  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  const isSuccess = searchParams.get("success") === "true";
  const earnedPoints = searchParams.get("pts");

  const motivationalMessages = [
    "Harika gidiyorsun!",
    "Disiplinin sonuç veriyor!",
    "Bugün de kendin için harika bir adım attın!",
    "Sınırlarını zorlamaya devam et!",
    "Başarı, tekrar edilen küçük çabaların toplamıdır."
  ];

  const randomMessage = motivationalMessages[Math.floor(Math.random() * motivationalMessages.length)];

  useEffect(() => {
    if (isSuccess) {
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#f59e0b', '#fbbf24', '#ffffff']
      });
    }
  }, [isSuccess]);

  const getBookedCount = (date: string, time: string) => {
    return bookings.filter((b: any) => b.date === date && b.time === time).length;
  };

  const isFull = (date: string, time: string) => {
    return getBookedCount(date, time) >= classItem.capacity;
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-20">
      <div className="text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-black mb-6 tracking-tight">Rezervasyon</h1>
        <p className="text-zinc-400 text-lg">
          <span className="text-amber-500 font-bold">{classItem.name}</span> dersi için yerinizi ayırtın.
        </p>
      </div>

      {actionData?.error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-center text-sm font-bold"
        >
          {actionData.error}
        </motion.div>
      )}

      <Form method="post" className="space-y-16">
        {/* Tarih Seçimi */}
        <fieldset className="space-y-6">
          <legend className="text-xl font-black flex items-center gap-3 mb-4">
            <span className="w-8 h-8 rounded-xl bg-amber-500 text-black text-xs flex items-center justify-center font-black shadow-lg shadow-amber-500/20">1</span>
            Tarih Seçimi
          </legend>
          <div className="flex gap-4 overflow-x-auto pb-6 no-scrollbar snap-x">
            {Array.from({ length: 7 }, (_, i) => {
              const d = new Date();
              d.setDate(d.getDate() + i);
              const val = d.toISOString().split('T')[0];
              const label = d.toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short' });
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => { setSelectedDate(val); setSelectedTime(null); }}
                  className={`flex-shrink-0 w-28 h-32 rounded-3xl flex flex-col items-center justify-center gap-2 border-2 transition-all snap-start ${selectedDate === val
                      ? 'bg-amber-500 border-amber-500 text-black shadow-2xl shadow-amber-500/30 scale-105'
                      : 'bg-white/5 border-white/5 hover:border-white/10 text-zinc-400 hover:text-white'
                    }`}
                >
                  <span className={`text-[10px] uppercase font-black tracking-widest ${selectedDate === val ? 'text-black/60' : 'text-zinc-500'}`}>
                    {label.split(' ')[0]}
                  </span>
                  <span className="text-3xl font-black tracking-tighter">
                    {label.split(' ')[1]}
                  </span>
                  <span className={`text-[10px] font-bold ${selectedDate === val ? 'text-black/60' : 'text-zinc-500'}`}>
                    {label.split(' ')[2]}
                  </span>
                </button>
              );
            })}
          </div>
          <input type="hidden" name="date" value={selectedDate || ""} />
          {!selectedDate && <p className="text-zinc-600 text-xs italic tracking-wide">Tarih belirlenmedi</p>}
        </fieldset>

        {/* Saat Seçimi */}
        <AnimatePresence>
          {selectedDate && (
            <motion.fieldset
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="space-y-6"
            >
              <legend className="text-xl font-black flex items-center gap-3 mb-4">
                <span className="w-8 h-8 rounded-xl bg-amber-500 text-black text-xs flex items-center justify-center font-black shadow-lg shadow-amber-500/20">2</span>
                Müsait Saatler
              </legend>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {timeSlots.map((time: any) => {
                  const full = isFull(selectedDate, time);
                  const bookedCount = getBookedCount(selectedDate, time);

                  return (
                    <button
                      key={time}
                      type="button"
                      disabled={full}
                      onClick={() => setSelectedTime(time)}
                      className={`relative py-6 rounded-2xl font-black transition-all border-2 text-lg ${full
                          ? 'bg-zinc-900 border-zinc-900 text-zinc-700 cursor-not-allowed opacity-30 grayscale'
                          : selectedTime === time
                            ? 'bg-amber-500 border-amber-500 text-black shadow-xl shadow-amber-500/20'
                            : 'bg-white/5 border-white/5 hover:border-white/20 text-zinc-300'
                        }`}
                    >
                      {time}
                      {!full && (
                        <span className={`absolute bottom-2 left-0 right-0 text-[8px] font-black uppercase tracking-[0.1em] ${selectedTime === time ? 'text-black/50' : 'text-zinc-600'}`}>
                          {classItem.capacity - bookedCount} YER VAR
                        </span>
                      )}
                      {full && <span className="absolute bottom-2 left-0 right-0 text-[8px] font-black uppercase tracking-[0.1em]">DOLU</span>}
                    </button>
                  );
                })}
              </div>
              <input type="hidden" name="time" value={selectedTime || ""} />
            </motion.fieldset>
          )}
        </AnimatePresence>

        {/* Özet ve Onay */}
        <AnimatePresence>
          {selectedTime && selectedDate && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="p-10 glass rounded-[2.5rem] border-amber-500/20 bg-amber-500/5 flex flex-col md:flex-row md:items-center justify-between gap-10"
            >
              <div>
                <p className="text-[10px] text-zinc-500 mb-2 uppercase tracking-[0.3em] font-black">Seçiminiz</p>
                <p className="text-3xl font-black tracking-tighter mb-2">
                  {new Date(selectedDate).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} <span className="text-amber-500">@</span> {selectedTime}
                </p>
                <div className="flex gap-4 items-center">
                  <p className="text-zinc-400 text-sm font-medium">{classItem.name}</p>
                  <span className="w-1 h-1 rounded-full bg-zinc-700"></span>
                  <p className="text-zinc-500 text-xs uppercase tracking-widest font-bold">{classItem.instructor.name}</p>
                </div>
              </div>
              <button
                type="submit"
                disabled={isSubmitting || !selectedDate || !selectedTime}
                className="btn-primary flex items-center justify-center gap-3 min-w-[200px]"
              >
                {isSubmitting ? (
                  <>
                    <svg className="animate-spin" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>
                    İŞLENİYOR
                  </>
                ) : (
                  <>ONAYLA</>
                )}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </Form>

      {/* Success Modal */}
      <AnimatePresence>
        {isSuccess && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.5, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="glass max-w-sm w-full p-12 rounded-[3rem] border-amber-500/30 text-center shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-amber-500" />
              <div className="text-6xl mb-8">🎉</div>
              <h2 className="text-3xl font-black mb-4 tracking-tighter">Rezervasyon Tamam!</h2>
              <p className="text-zinc-400 mb-8 leading-relaxed font-medium">{randomMessage}</p>

              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 }}
                className="inline-block px-8 py-4 bg-amber-500 text-black rounded-3xl font-black text-sm mb-10 shadow-xl shadow-amber-500/20"
              >
                TEBRİKLER! +{earnedPoints} XP 🎉
              </motion.div>

              <div className="flex flex-col gap-4">
                <Link to="/dashboard" className="btn-primary w-full !text-xs font-black uppercase tracking-widest">PANELE GİT</Link>
                <Link to="/classes" className="text-zinc-500 hover:text-white text-[10px] font-black uppercase tracking-widest transition-colors">YENİ DERS KEŞFET</Link>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* No JS Fallback message */}
      <noscript>
        <div className="mt-20 p-8 glass border-amber-500/20 text-center rounded-[2.5rem]">
          <p className="text-amber-500 font-bold mb-4 text-xl">JavaScript Kapalı</p>
          <p className="text-zinc-400">
            Formu göndermek için lütfen tarih ve saat alanlarını doldurun. En iyi deneyim için JavaScript'i etkinleştirmenizi öneririz.
          </p>
        </div>
      </noscript>
    </div>
  );
}
