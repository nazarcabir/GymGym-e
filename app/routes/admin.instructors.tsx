import { useLoaderData, Form, useActionData, useNavigation } from "react-router";
import { prisma } from "~/lib/db.server";
import { requireAdmin } from "~/lib/auth.server";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import type { Route } from "./+types/admin.instructors";

export async function loader({ request }: any) {
  await requireAdmin(request);
  const instructors = await prisma.instructor.findMany({
    include: { classes: true },
    orderBy: { name: 'asc' }
  });
  return { instructors };
}

export async function action({ request }: any) {
  await requireAdmin(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "create" || intent === "update") {
    const id = formData.get("id") as string;
    const name = formData.get("name") as string;
    const role = formData.get("role") as string;
    const rating = parseFloat(formData.get("rating") as string);
    const totalClasses = parseInt(formData.get("totalClasses") as string);
    const image = formData.get("image") as string;

    if (intent === "create") {
      await prisma.instructor.create({
        data: { name, role, rating, totalClasses, image }
      });
    } else {
      await prisma.instructor.update({
        where: { id },
        data: { name, role, rating, totalClasses, image }
      });
    }
    return { success: true };
  }

  if (intent === "delete") {
    const id = formData.get("id") as string;
    await prisma.instructor.delete({ where: { id } });
    return { success: true };
  }

  return null;
}

export default function AdminInstructors() {
  const { instructors } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const [editingInstructor, setEditingInstructor] = useState<any>(null);
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    if (actionData?.success) {
      setEditingInstructor(null);
      setIsAdding(false);
    }
  }, [actionData]);

  return (
    <div className="space-y-12 pb-20">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-4xl font-black tracking-tighter mb-2 italic text-text-primary uppercase">Eğitmen Yönetimi</h1>
          <p className="text-text-secondary font-medium italic">Uzman kadronuzun performansını ve ders programlarını yönetin.</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="btn-primary flex items-center gap-2"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14m-7-7v14"/></svg>
          YENİ EĞİTMEN EKLE
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {instructors.map((instructor: any, idx: number) => (
          <motion.div 
            key={instructor.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            className="glass-card group overflow-hidden border border-border-base rounded-[2.5rem]"
          >
            <div className="h-64 relative overflow-hidden">
              <img 
                src={instructor.image} 
                alt={instructor.name}
                className="w-full h-full object-cover grayscale opacity-40 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-bg-primary via-transparent to-transparent" />
              <div className="absolute bottom-6 left-6">
                <span className="text-[10px] font-black text-amber-500 uppercase tracking-[0.3em] mb-2 block">{instructor.role}</span>
                <h3 className="text-2xl font-black tracking-tighter text-text-primary">{instructor.name}</h3>
              </div>
              <div className="absolute top-6 right-6 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={() => setEditingInstructor(instructor)}
                  className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md border border-white/10 flex items-center justify-center hover:bg-amber-500 hover:text-black transition-all"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                </button>
                <Form method="post" className="inline" onSubmit={(e) => {
                  if(!confirm("Bu eğitmeni silmek istediğinize emin misiniz?")) e.preventDefault();
                }}>
                  <input type="hidden" name="id" value={instructor.id} />
                  <input type="hidden" name="intent" value="delete" />
                  <button className="w-10 h-10 rounded-xl bg-red-500/20 backdrop-blur-md border border-red-500/20 flex items-center justify-center hover:bg-red-500 text-red-500 hover:text-white transition-all">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                  </button>
                </Form>
              </div>
            </div>

            <div className="p-8 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-bg-secondary/50 p-4 rounded-2xl border border-border-base">
                  <p className="text-[9px] font-black text-text-muted uppercase tracking-widest mb-1">Puanlama</p>
                  <p className="text-xl font-black text-amber-500">⭐ {instructor.rating.toFixed(1)}</p>
                </div>
                <div className="bg-bg-secondary/50 p-4 rounded-2xl border border-border-base">
                  <p className="text-[9px] font-black text-text-muted uppercase tracking-widest mb-1">Toplam Ders</p>
                  <p className="text-xl font-black text-text-primary">{instructor.totalClasses}+</p>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-[10px] font-black text-text-muted uppercase tracking-widest">Kayıtlı Dersleri</h4>
                <div className="flex flex-wrap gap-2">
                  {instructor.classes.map((c: any) => (
                    <span key={c.id} className="px-3 py-1 bg-amber-500/5 rounded-full text-[10px] font-black text-amber-500 border border-amber-500/10">
                      {c.name.toUpperCase()}
                    </span>
                  ))}
                  {instructor.classes.length === 0 && <span className="text-[10px] text-text-muted italic">Henüz ders atanmadı.</span>}
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Instructor Form Modal */}
      <AnimatePresence>
        {(isAdding || editingInstructor) && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => { setIsAdding(false); setEditingInstructor(null); }}
              className="absolute inset-0 bg-black/80 backdrop-blur-md" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-xl bg-bg-secondary rounded-[3rem] border border-border-base p-10 shadow-2xl overflow-hidden"
            >
              <h2 className="text-3xl font-black mb-8 italic uppercase tracking-tighter text-text-primary">
                {isAdding ? "YENİ EĞİTMEN EKLE" : "PROFİLİ DÜZENLE"}
              </h2>
              <Form method="post" className="space-y-6">
                <input type="hidden" name="intent" value={isAdding ? "create" : "update"} />
                {editingInstructor && <input type="hidden" name="id" value={editingInstructor.id} />}
                
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-text-muted ml-2">İsim Soyisim</label>
                  <input name="name" defaultValue={editingInstructor?.name} required className="w-full bg-bg-primary border border-border-base rounded-2xl px-6 py-4 focus:outline-none focus:border-amber-500/50" />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-text-muted ml-2">Uzmanlık Alanı</label>
                    <input name="role" defaultValue={editingInstructor?.role} required placeholder="Örn: Yoga Master" className="w-full bg-bg-primary border border-border-base rounded-2xl px-6 py-4 focus:outline-none focus:border-amber-500/50" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-text-muted ml-2">Rating (0-5.0)</label>
                    <input name="rating" type="number" step="0.1" min="0" max="5" defaultValue={editingInstructor?.rating || 4.5} required className="w-full bg-bg-primary border border-border-base rounded-2xl px-6 py-4 focus:outline-none focus:border-amber-500/50" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-text-muted ml-2">Toplam Ders Sayısı</label>
                    <input name="totalClasses" type="number" defaultValue={editingInstructor?.totalClasses || 100} required className="w-full bg-bg-primary border border-border-base rounded-2xl px-6 py-4 focus:outline-none focus:border-amber-500/50" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-text-muted ml-2">Profil Resim URL</label>
                    <input name="image" defaultValue={editingInstructor?.image} required placeholder="https://..." className="w-full bg-bg-primary border border-border-base rounded-2xl px-6 py-4 focus:outline-none focus:border-amber-500/50" />
                  </div>
                </div>

                <div className="pt-6 flex gap-4">
                  <button type="submit" disabled={navigation.state === "submitting"} className="btn-primary flex-1">
                    {navigation.state === "submitting" ? "İşleniyor..." : (isAdding ? "EĞİTMENİ KAYDET" : "GÜNCELLE")}
                  </button>
                  <button type="button" onClick={() => { setIsAdding(false); setEditingInstructor(null); }} className="px-8 py-4 rounded-full border border-border-base text-text-muted font-bold hover:bg-white/5 transition-all">Vazgeç</button>
                </div>
              </Form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
