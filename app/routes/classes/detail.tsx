import { prisma } from "~/lib/db.server";
import type { Route } from "./+types/detail";
import { Link } from "react-router";
import { motion } from "framer-motion";

export async function loader({ params }: Route.LoaderArgs) {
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

  return { classItem };
}

export default function ClassDetail({ loaderData }: Route.ComponentProps) {
  const { classItem } = loaderData;

  const getLevelColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'kolay': return 'text-green-400 border-green-400/20 bg-green-400/10';
      case 'orta': return 'text-amber-400 border-amber-400/20 bg-amber-400/10';
      case 'zor': return 'text-red-400 border-red-400/20 bg-red-400/10';
      default: return 'text-zinc-400 border-white/5 bg-white/5';
    }
  };

  return (
    <article className="max-w-7xl mx-auto px-6 py-20">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-start">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative rounded-[2.5rem] overflow-hidden aspect-[4/5] shadow-2xl"
        >
          <img 
            src={classItem.image} 
            alt={classItem.name} 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent opacity-60" />
          
          <div className="absolute top-8 left-8 flex gap-3">
             <span className={`px-4 py-2 rounded-full glass border text-[10px] font-black uppercase tracking-widest ${getLevelColor(classItem.level)}`}>
              {classItem.level} SEVİYE
            </span>
            <span className="px-4 py-2 rounded-full glass border border-amber-500/20 text-amber-500 text-[10px] font-black uppercase tracking-widest">
              {classItem.points} PUAN
            </span>
          </div>
        </motion.div>

        <div className="space-y-12">
          <header>
            <nav aria-label="Breadcrumb" className="mb-10">
              <Link to="/classes" className="text-zinc-500 hover:text-white transition-colors flex items-center gap-2 group">
                <svg className="group-hover:-translate-x-1 transition-transform" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
                Derslere Dön
              </Link>
            </nav>
            <h1 className="text-6xl md:text-7xl font-black tracking-tighter mb-8 leading-[0.9]">{classItem.name}</h1>
            <div className="flex flex-wrap gap-4">
              <span className="px-5 py-2.5 rounded-full glass border border-white/5 text-[10px] font-black uppercase tracking-widest text-zinc-400">
                {classItem.category.name}
              </span>
              <span className="px-5 py-2.5 rounded-full glass border border-white/5 text-xs font-bold uppercase tracking-widest text-zinc-400">
                {classItem.duration} Dakika
              </span>
              {classItem.calories && (
                <span className="px-5 py-2.5 rounded-full glass border border-amber-500/20 text-xs font-bold uppercase tracking-widest text-amber-500">
                  🔥 {classItem.calories} kcal
                </span>
              )}
              <span className="px-5 py-2.5 rounded-full glass border border-white/5 text-xs font-bold uppercase tracking-widest text-zinc-400">
                {classItem.week || "Haftalık"}
              </span>
            </div>
          </header>

          <section className="prose prose-invert prose-zinc max-w-none">
            <h3 className="text-2xl font-bold text-white mb-6 tracking-tight underline decoration-amber-500/50 underline-offset-8">Ders Hakkında</h3>
            <p className="text-zinc-400 text-lg md:text-xl leading-relaxed font-light">
              {classItem.description}
            </p>
          </section>

          <div className="glass p-10 rounded-[2.5rem] border-white/5 space-y-8">
            <div className="flex items-center gap-6">
              <div className="w-20 h-20 rounded-[1.5rem] bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-black font-black text-3xl shadow-2xl shadow-amber-500/20 rotate-3 overflow-hidden">
                <img src={classItem.instructor.image} alt={classItem.instructor.name} className="w-full h-full object-cover" />
              </div>
              <div>
                <p className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] font-black mb-1">{classItem.instructor.role}</p>
                <p className="text-3xl font-black tracking-tight">{classItem.instructor.name}</p>
                <p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest mt-1">{classItem.instructor.experience} DENEYİM</p>
              </div>
            </div>

            <div className="space-y-4">
              <p className="text-zinc-400 leading-relaxed font-medium italic">
                "{classItem.instructor.bio}"
              </p>
              <p className="text-sm font-black text-white uppercase tracking-tighter flex items-center gap-2">
                <span className="w-8 h-[1px] bg-amber-500"></span>
                {classItem.instructor.motto}
              </p>
            </div>

            {classItem.idealStudent && (
              <div className="p-6 bg-white/5 rounded-3xl border border-white/5">
                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-2">Bu Ders Kimler İçin?</p>
                <p className="text-sm text-zinc-300 font-medium leading-relaxed">{classItem.idealStudent}</p>
              </div>
            )}
            
            <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-8">
              <div>
                <p className="text-2xl font-bold mb-1">Müsaitlik</p>
                <div className="flex items-center gap-2 text-sm text-emerald-500 font-bold">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  Rezervasyonlara Açık
                </div>
              </div>
              <Link to={`/classes/${classItem.slug}/book`} className="btn-primary w-full sm:w-auto text-center">
                Yerini Ayırt
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
