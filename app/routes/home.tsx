import React from "react";
import { prisma } from "~/lib/db.server";
import type { Route } from "./+types/home";
import { Link, useRouteLoaderData } from "react-router";
import { motion } from "framer-motion";
import { BrandedLogo } from "~/components/BrandedLogo";

export const meta: Route.MetaFunction = () => {
  return [
    { title: "Gymgym'e | Antrenmanını Planla" },
    { name: "description", content: "Modern spor salonu rezervasyon sistemi" },
  ];
};

import { getUser, getAdmin } from "~/lib/auth.server";
import { redirect } from "react-router";

export async function loader({ request }: Route.LoaderArgs) {
  const [user, admin, featuredClasses, instructors] = await Promise.all([
    getUser(request),
    getAdmin(request),
    (prisma.class as any).findMany({
      take: 3,
      include: { 
        category: true,
        instructor: true 
      }
    }),
    (prisma as any).instructor.findMany({
      orderBy: { name: 'asc' }
    })
  ]);

  // Giriş yapmış olsalar bile ana sayfayı görmelerine izin ver (Yönlendirmeyi kaldır)
  // if (admin) return redirect("/admin");
  // if (user) return redirect("/dashboard");

  return { featuredClasses, instructors };
}

// Kategori görsel sistemini belirleyen yardımcı fonksiyon
const getCategoryStyles = (categoryName: string) => {
  const name = categoryName.toLowerCase();
  if (name.includes('fitness')) return { image: "/images/categories/fitness.png", icon: "💪" };
  if (name.includes('yoga')) return { image: "/images/categories/yoga.png", icon: "🧘" };
  if (name.includes('pilates')) return { image: "/images/categories/pilates.png", icon: "🤸" };
  if (name.includes('crossfit')) return { image: "/images/categories/crossfit.png", icon: "🏋️" };
  if (name.includes('kickboks')) return { image: "/images/categories/kickboks.png", icon: "🥊" };
  return { image: "/images/hero-bg.png", icon: "✨" };
};

export default function Home({ loaderData }: Route.ComponentProps) {
  const { featuredClasses, instructors = [] } = loaderData;
  const rootData = useRouteLoaderData("root") as { user: any, admin: any } | null;
  const isAuthenticated = rootData?.user || rootData?.admin;

  return (
    <div className="space-y-32">
      {/* Original Style Hero Section */}
      <section className="relative min-h-[90vh] flex items-center px-6 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src="/images/hero-bg.png"
            alt="Gym Hero"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-transparent" />
        </div>

        <div className="max-w-7xl mx-auto w-full relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
          >
            <span className="inline-block px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-500 text-[10px] font-black uppercase tracking-[0.3em] mb-8">
              Premium Spor Deneyimi
            </span>
            <h1 className="text-6xl md:text-8xl font-black tracking-tighter text-white leading-[0.9] mb-8 uppercase">
              Antrenmanını <br />
              <span className="text-orange-500">Planla</span>
            </h1>
            <p className="text-zinc-400 text-lg mb-12 max-w-lg leading-relaxed font-medium">
              Profesyonel ekipmanlar ve uzman eğitmenlerle hedeflerine bir adım daha yaklaş.
              Sıra bekleme, dersini seç ve yerini ayırt.
            </p>
            <div className="flex flex-wrap items-center gap-12">
              <Link to={isAuthenticated ? "/dashboard" : "/login"} className="bg-orange-500 text-black px-12 py-5 rounded-full text-xs font-black uppercase tracking-widest hover:bg-orange-600 transition-all shadow-xl shadow-orange-500/20">HEMEN REZERVASYON YAP</Link>
              <Link to="/classes" className="text-white font-black uppercase tracking-[0.2em] text-xs hover:text-orange-500 transition-colors">DERSLERİ KEŞFET</Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, delay: 0.2 }}
            className="hidden lg:flex justify-center"
          >
            <div className="relative group">
              <div className="absolute inset-0 bg-orange-500/10 blur-[120px] rounded-full group-hover:bg-orange-500/20 transition-all duration-700" />
              <BrandedLogo 
                size={400} 
                vertical={true} 
                subText="SINIRLARINI ZORLA"
                textSize="text-6xl" 
                className="relative z-10 transition-transform duration-700 group-hover:scale-105" 
              />
            </div>
          </motion.div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none opacity-40">
          <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white mb-4">KEŞFETMEK İÇİN TIKLA</span>
          <div className="w-[1px] h-20 bg-gradient-to-b from-orange-500 to-transparent" />
        </div>
      </section>

      {/* Featured Classes */}
      <section className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-16">
          <div>
            <h2 className="text-4xl font-black mb-4 tracking-tighter italic text-text-primary">Popüler Dersler</h2>
            <p className="text-text-secondary max-w-md font-medium">En çok tercih edilen antrenman programlarımıza göz atın.</p>
          </div>
          <Link to="/classes" className="text-orange-500 font-black text-[10px] uppercase tracking-widest hover:underline flex items-center gap-2">
            TÜMÜNÜ GÖR
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14m-7-7 7 7-7 7" /></svg>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {featuredClasses.map((item: any, index: number) => {
            const styles = getCategoryStyles(item.category.name);
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <Link to={`/classes/${item.slug}`} className="glass-card block overflow-hidden group !rounded-[3rem] h-full relative border border-border-base">
                  <div className="relative h-64 overflow-hidden">
                    <img
                      src={styles.image}
                      alt={item.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-black/40 group-hover:bg-black/70 transition-all duration-500" />
                    <div className="absolute top-6 left-6 z-10">
                      <span className="px-3 py-1 rounded-full bg-black/40 backdrop-blur-md text-[10px] font-black text-white uppercase tracking-widest border border-white/10">
                        {item.duration} DK
                      </span>
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                       <span className="text-6xl opacity-0 group-hover:opacity-100 group-hover:scale-125 transition-all duration-700">{styles.icon}</span>
                    </div>
                  </div>
                  <div className="p-10 transition-transform duration-500 group-hover:-translate-y-2 relative z-10">
                    <span className="text-[10px] font-black text-orange-500 uppercase tracking-widest mb-2 block">{item.category.name}</span>
                    <h3 className="text-3xl font-black mb-4 tracking-tighter group-hover:text-orange-500 transition-colors leading-none text-text-primary">{item.name}</h3>
                    <p className="text-text-secondary text-sm line-clamp-2 mb-8 font-medium">
                      {item.description}
                    </p>
                    <div className="flex items-center justify-between pt-6 border-t border-border-base">
                      <span className="text-[10px] text-text-muted uppercase tracking-widest font-black">{item.instructor.name}</span>
                      <div className="w-10 h-10 rounded-2xl bg-bg-secondary flex items-center justify-center text-orange-500 group-hover:bg-orange-500 group-hover:text-black transition-all">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14m-7-7 7 7-7 7" /></svg>
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Elite Instructors Section */}
      <section className="max-w-7xl mx-auto px-6 py-24 bg-bg-secondary rounded-[4rem] border border-border-base relative overflow-hidden">
        <div className="absolute top-0 right-0 p-20 opacity-5 text-[15rem] font-black select-none pointer-events-none italic text-text-primary">COACHES</div>

        <div className="relative z-10">
          <div className="text-center mb-24">
            <h2 className="text-5xl md:text-6xl font-black tracking-tighter mb-4 italic text-text-primary">Eğitmen Kadromuz</h2>
            <p className="text-text-secondary font-medium max-w-lg mx-auto">Sektörün en iyileriyle, profesyonel disiplini ve motivasyonu zirvede yaşayın.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12 lg:gap-16">
            {instructors.map((coach: any, idx: number) => (
              <motion.div
                key={coach.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: idx * 0.1 }}
                className="group"
              >
                <div className="relative mb-8">
                  <div className="aspect-[4/5] rounded-[3rem] overflow-hidden bg-zinc-900 border border-white/5 group-hover:border-orange-500/30 transition-colors">
                    <img
                      src={coach.image}
                      alt={coach.name}
                      className="w-full h-full object-cover grayscale opacity-40 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-700 scale-105 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent" />
                  </div>

                  {/* Floating Experience Badge */}
                  <div className="absolute -bottom-4 -right-4 glass px-6 py-4 rounded-3xl border border-orange-500/20 shadow-2xl rotate-3">
                    <p className="text-[10px] font-black text-orange-500 uppercase tracking-widest mb-1">Tecrübe</p>
                    <p className="text-xl font-black text-white">{coach.experience || "8+ Yıl"}</p>
                  </div>
                </div>

                <div className="space-y-4 px-4">
                  <div>
                    <p className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em] mb-2">{coach.role || "Master Coach"}</p>
                    <h3 className="text-4xl font-black tracking-tighter group-hover:text-orange-500 transition-colors leading-none text-text-primary">{coach.name}</h3>
                  </div>

                  <p className="text-text-secondary text-sm leading-relaxed font-medium line-clamp-3 italic">
                    "{coach.bio}"
                  </p>

                  <div className="pt-6 border-t border-border-base">
                    <p className="text-[9px] font-black text-orange-500 uppercase tracking-widest mb-2">Motto</p>
                    <p className="text-xs font-bold text-text-secondary uppercase tracking-tighter">{coach.motto}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="max-w-7xl mx-auto px-6 py-20 border-y border-border-base">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-12 text-center">
          <div>
            <div className="text-5xl font-black mb-2 text-orange-500 italic">2.5k+</div>
            <div className="text-text-muted text-[10px] font-black uppercase tracking-widest">Aktif Üye</div>
          </div>
          <div>
            <div className="text-5xl font-black mb-2 text-orange-500 italic">40+</div>
            <div className="text-text-muted text-[10px] font-black uppercase tracking-widest">Ders / Hafta</div>
          </div>
          <div>
            <div className="text-5xl font-black mb-2 text-orange-500 italic">12+</div>
            <div className="text-text-muted text-[10px] font-black uppercase tracking-widest">Uzman Eğitmen</div>
          </div>
          <div>
            <div className="text-5xl font-black mb-2 text-orange-500 italic">15+</div>
            <div className="text-text-muted text-[10px] font-black uppercase tracking-widest">Şube</div>
          </div>
        </div>
      </section>

      {/* Footer Spacer */}
      <div className="pb-20"></div>
    </div>
  );
}
