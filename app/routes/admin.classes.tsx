import { useLoaderData, Form, useActionData, useNavigation } from "react-router";
import { prisma } from "~/lib/db.server";
import { requireAdmin } from "~/lib/auth.server";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
// import type { Route } from "./+types/admin.classes";
type Route = any;
import { sendNotificationToClassBookings } from "~/lib/notification.server";

export async function loader({ request }: any) {
  await requireAdmin(request);
  const [classes, categories, instructors] = await Promise.all([
    (prisma as any).class.findMany({
      include: { category: true, instructor: true },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.category.findMany(),
    prisma.instructor.findMany()
  ]);
  return { classes, categories, instructors };
}

export async function action({ request }: any) {
  await requireAdmin(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "create" || intent === "update") {
    const id = formData.get("id") as string;
    const name = formData.get("name") as string;
    const description = formData.get("description") as string;
    const duration = parseInt(formData.get("duration") as string);
    const capacity = parseInt(formData.get("capacity") as string);
    const categoryId = formData.get("categoryId") as string;
    const instructorId = formData.get("instructorId") as string;
    const level = formData.get("level") as string;
    const image = formData.get("image") as string || "/images/hero-bg.png";
    const slug = name.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "");

    if (intent === "create") {
      await prisma.class.create({
        data: { name, slug, description, duration, capacity, categoryId, instructorId, level, image }
      });
    } else {
      await prisma.class.update({
        where: { id },
        data: { name, slug, description, duration, capacity, categoryId, instructorId, level, image }
      });
    }

    return { success: true };
  }

  if (intent === "cancel_session") {
    const classId = formData.get("classId") as string;
    const reason = formData.get("reason") as string;

    const classData = await prisma.class.findUnique({
      where: { id: classId },
      include: { bookings: true }
    });

    if (!classData) return { error: "Ders bulunamadı." };

    await (prisma as any).class.update({
      where: { id: classId },
      data: { isCancelled: true, cancelReason: reason }
    });

    await prisma.booking.updateMany({
      where: { classId, status: "active" },
      data: { status: "cancelled" }
    });

    await sendNotificationToClassBookings({
      classId,
      title: "Ders İptal Edildi",
      message: `"${classData.name}" dersi iptal edilmiştir.`,
      type: "CANCELLED",
      cancelReason: reason
    });

    return { success: true };
  }

  if (intent === "delete") {
    const classId = formData.get("classId") as string;
    await prisma.class.delete({ where: { id: classId } });
    return { success: true };
  }

  return null;
}

export default function AdminClasses() {
  const { classes, categories, instructors } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const [isAdding, setIsAdding] = useState(false);
  const [editingClass, setEditingClass] = useState<any>(null);
  const [cancellingClass, setCancellingClass] = useState<any>(null);

  useEffect(() => {
    if (actionData?.success) {
      setIsAdding(false);
      setEditingClass(null);
      setCancellingClass(null);
    }
  }, [actionData]);

  return (
    <div className="space-y-12 pb-20">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-4xl font-black tracking-tighter mb-2 italic text-text-primary uppercase">Ders Yönetimi</h1>
          <p className="text-text-secondary font-medium italic">Yeni dersler ekleyin, mevcutları düzenleyin veya iptal edin.</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="btn-primary flex items-center gap-2"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14m-7-7v14"/></svg>
          Yeni Ders Ekle
        </button>
      </header>

      {/* Classes Table */}
      <div className="glass-card overflow-hidden border border-border-base rounded-[2.5rem]">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-bg-secondary/50 border-b border-border-base">
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">Ders Bilgisi</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">Kategori / Seviye</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">Eğitmen</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">Durum</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted text-right">İşlemler</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-base">
            {classes.map((cls: any, idx: number) => (
              <motion.tr 
                key={cls.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="hover:bg-bg-secondary/20 transition-colors group"
              >
                <td className="px-8 py-6">
                  <div className="flex items-center gap-4">
                    <img src={cls.image} className="w-14 h-14 rounded-2xl object-cover border border-border-base group-hover:scale-105 transition-transform" />
                    <div>
                      <p className="font-bold text-text-primary text-lg">{cls.name}</p>
                      <p className="text-[10px] text-text-muted font-black uppercase tracking-widest">{cls.duration} DK • {cls.capacity} KİŞİ</p>
                    </div>
                  </div>
                </td>
                <td className="px-8 py-6">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-bold text-amber-500 uppercase">{cls.category.name}</span>
                    <span className="text-[10px] text-text-muted uppercase font-black tracking-widest">{cls.level}</span>
                  </div>
                </td>
                <td className="px-8 py-6">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-[10px] font-black">
                      {cls.instructor.name.charAt(0)}
                    </div>
                    <span className="text-sm font-medium text-text-secondary">{cls.instructor.name}</span>
                  </div>
                </td>
                <td className="px-8 py-6">
                  {cls.isCancelled ? (
                    <span className="px-3 py-1 rounded-full bg-red-500/10 text-red-500 text-[9px] font-black uppercase tracking-widest border border-red-500/20">
                      İPTAL EDİLDİ
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-500 text-[9px] font-black uppercase tracking-widest border border-emerald-500/20">
                      AKTİF
                    </span>
                  )}
                </td>
                <td className="px-8 py-6 text-right">
                  <div className="flex items-center justify-end gap-3">
                    <button 
                      onClick={() => setEditingClass(cls)}
                      className="p-2.5 bg-white/5 hover:bg-amber-500 hover:text-black rounded-xl transition-all"
                      title="Düzenle / Saati Güncelle"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </button>
                    {!cls.isCancelled && (
                      <button 
                        onClick={() => setCancellingClass(cls)}
                        className="p-2.5 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white rounded-xl transition-all"
                        title="Dersi İptal Et"
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>
                      </button>
                    )}
                    <Form method="post" className="inline" onSubmit={(e) => {
                      if(!confirm("Bu dersi tamamen silmek istediğinize emin misiniz?")) e.preventDefault();
                    }}>
                      <input type="hidden" name="classId" value={cls.id} />
                      <input type="hidden" name="intent" value="delete" />
                      <button className="p-2.5 bg-white/5 hover:bg-white/10 text-text-muted rounded-xl transition-all">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                      </button>
                    </Form>
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Class Modal */}
      <AnimatePresence>
        {(isAdding || editingClass) && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => { setIsAdding(false); setEditingClass(null); }} className="absolute inset-0 bg-black/80 backdrop-blur-md" />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-bg-secondary rounded-[3rem] border border-border-base p-12 shadow-2xl overflow-hidden"
            >
              <h2 className="text-3xl font-black mb-8 italic uppercase tracking-tighter text-text-primary">
                {isAdding ? "Yeni Ders Oluştur" : "Ders Bilgilerini Güncelle"}
              </h2>
              <Form method="post" className="space-y-6">
                <input type="hidden" name="intent" value={isAdding ? "create" : "update"} />
                {editingClass && <input type="hidden" name="id" value={editingClass.id} />}
                
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-text-muted ml-2">Ders Adı</label>
                    <input name="name" defaultValue={editingClass?.name} required className="w-full bg-bg-primary border border-border-base rounded-2xl px-6 py-4 focus:outline-none focus:border-amber-500/50" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-text-muted ml-2">Süre (Dakika)</label>
                    <input name="duration" type="number" defaultValue={editingClass?.duration} required className="w-full bg-bg-primary border border-border-base rounded-2xl px-6 py-4 focus:outline-none focus:border-amber-500/50" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-text-muted ml-2">Açıklama</label>
                  <textarea name="description" defaultValue={editingClass?.description} required rows={3} className="w-full bg-bg-primary border border-border-base rounded-2xl px-6 py-4 focus:outline-none focus:border-amber-500/50 resize-none text-sm" />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-text-muted ml-2">Kapasite</label>
                    <input name="capacity" type="number" defaultValue={editingClass?.capacity} required className="w-full bg-bg-primary border border-border-base rounded-2xl px-6 py-4 focus:outline-none focus:border-amber-500/50" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-text-muted ml-2">Zorluk Seviyesi</label>
                    <select name="level" defaultValue={editingClass?.level || "orta"} className="w-full bg-bg-primary border border-border-base rounded-2xl px-6 py-4 focus:outline-none focus:border-amber-500/50 appearance-none text-sm font-bold">
                      <option value="kolay">Kolay</option>
                      <option value="orta">Orta</option>
                      <option value="zor">Zor</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-text-muted ml-2">Kategori</label>
                    <select name="categoryId" defaultValue={editingClass?.categoryId} className="w-full bg-bg-primary border border-border-base rounded-2xl px-6 py-4 focus:outline-none focus:border-amber-500/50 appearance-none text-sm font-bold">
                      {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-text-muted ml-2">Eğitmen</label>
                    <select name="instructorId" defaultValue={editingClass?.instructorId} className="w-full bg-bg-primary border border-border-base rounded-2xl px-6 py-4 focus:outline-none focus:border-amber-500/50 appearance-none text-sm font-bold">
                      {instructors.map((i: any) => <option key={i.id} value={i.id}>{i.name}</option>)}
                    </select>
                  </div>
                </div>

                <div className="pt-6 flex gap-4">
                  <button type="submit" disabled={navigation.state === "submitting"} className="btn-primary flex-1">
                    {navigation.state === "submitting" ? "İşleniyor..." : "DERSİ KAYDET"}
                  </button>
                  <button type="button" onClick={() => { setIsAdding(false); setEditingClass(null); }} className="px-8 py-4 rounded-full border border-border-base text-text-muted font-bold hover:bg-white/5 transition-all uppercase text-[10px] tracking-widest">İptal</button>
                </div>
              </Form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Cancel Modal logic remains same but with updated styling */}
      <AnimatePresence>
        {cancellingClass && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setCancellingClass(null)} className="absolute inset-0 bg-black/80 backdrop-blur-md" />
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="relative w-full max-w-md bg-bg-secondary rounded-[3rem] border border-border-base p-10 shadow-2xl">
              <h3 className="text-2xl font-black mb-6 text-text-primary uppercase tracking-tighter">Dersi İptal Et</h3>
              <Form method="post" className="space-y-6">
                <input type="hidden" name="intent" value="cancel_session" />
                <input type="hidden" name="classId" value={cancellingClass.id} />
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-text-muted ml-2">İptal Sebebi</label>
                  <textarea name="reason" required placeholder="Neden iptal ediliyor? (Üyelere bildirilecektir)" className="w-full bg-bg-primary border border-border-base rounded-2xl px-6 py-4 focus:outline-none focus:border-red-500/50 resize-none text-sm" rows={3} />
                </div>
                <div className="flex gap-4">
                  <button type="submit" className="flex-1 bg-red-500 text-white font-bold py-4 rounded-2xl uppercase tracking-widest text-[10px] shadow-lg shadow-red-500/20">Dersi İptal Et</button>
                  <button type="button" onClick={() => setCancellingClass(null)} className="px-6 py-4 rounded-2xl border border-border-base text-text-muted text-[10px] font-black uppercase tracking-widest">Vazgeç</button>
                </div>
              </Form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
