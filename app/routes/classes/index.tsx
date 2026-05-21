import { prisma } from "~/lib/db.server";
import type { Route } from "./+types/index";
import { Link, useSearchParams, useRouteLoaderData } from "react-router";
import { motion, AnimatePresence } from "framer-motion";

export const meta: Route.MetaFunction = () => {
  return [
    { title: "Hizmetlerimiz & Kategoriler | Gymgym'e" },
    { name: "description", content: "Size uygun spor kategorisini seçin ve dersleri keşfedin." },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const categorySlug = url.searchParams.get("category");

  const categories = await prisma.category.findMany({
    orderBy: { name: 'asc' }
  });

  const classes = await prisma.class.findMany({
    where: categorySlug ? { category: { slug: categorySlug } } : {},
    include: { 
      category: true,
      instructor: true 
    },
    orderBy: { name: 'asc' }
  });

  return { categories, classes, selectedCategory: categorySlug };
}

// Kategori görsel sistemini belirleyen yardımcı fonksiyon (Fotoğraf Odaklı)
const getCategoryStyles = (categoryName: string) => {
  const name = categoryName.toLowerCase();
  if (name.includes('fitness') || name.includes('hiit')) return {
    image: "/images/categories/fitness.png",
    icon: "⚡",
    accent: "text-orange-500 bg-orange-500/10"
  };
  if (name.includes('yoga')) return {
    image: "/images/categories/yoga.png",
    icon: "🧘",
    accent: "text-purple-400 bg-purple-400/10"
  };
  if (name.includes('pilates')) return {
    image: "/images/categories/pilates.png",
    icon: "🤸",
    accent: "text-amber-500 bg-amber-500/10"
  };
  if (name.includes('crossfit')) return {
    image: "/images/categories/crossfit.png",
    icon: "🏋️",
    accent: "text-red-500 bg-red-500/10"
  };
  if (name.includes('kickbox')) return {
    image: "/images/categories/kickboks.png",
    icon: "🥊",
    accent: "text-amber-600 bg-amber-600/10"
  };
  if (name.includes('spinning')) return {
    image: "/images/categories/spinning.png",
    icon: "🚴",
    accent: "text-blue-500 bg-blue-500/10"
  };
  // Fallback
  return {
    image: "/images/hero-bg.png",
    icon: "✨",
    accent: "text-amber-500 bg-amber-500/10"
  };
};

export default function Classes({ loaderData }: Route.ComponentProps) {
  const { categories, classes, selectedCategory } = loaderData;
  const rootData = useRouteLoaderData("root") as { user: any } | null;
  const [searchParams, setSearchParams] = useSearchParams();

  const getLevelColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'kolay': return 'text-green-400 bg-green-400/10';
      case 'orta': return 'text-amber-400 bg-amber-400/10';
      case 'zor': return 'text-red-400 bg-red-400/10';
      default: return 'text-zinc-400 bg-zinc-400/10';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-20">
      <header className="mb-20">
        <h1 className="text-5xl md:text-6xl font-black mb-6 tracking-tighter">Derslerimiz</h1>
        <p className="text-zinc-500 text-lg max-w-2xl leading-relaxed font-medium">
          Profesyonel, sinematik ve yüksek kaliteli görsellerle antrenman ortamını keşfedin. 
          Her kategori için özel olarak seçilmiş, derinlikli ve modern bir atmosfer.
        </p>
      </header>

      {/* Category Filter - Tiles */}
      <section className="mb-24" aria-label="Kategori Filtresi">
        <div className="flex gap-6 overflow-x-auto pb-8 no-scrollbar -mx-6 px-6 snap-x">
          <button
            onClick={() => {
              searchParams.delete("category");
              setSearchParams(searchParams);
            }}
            className={`group relative flex-shrink-0 w-48 h-64 rounded-[2.5rem] overflow-hidden transition-all duration-500 snap-start border-2 ${
              !selectedCategory 
              ? 'border-orange-500 bg-orange-500 shadow-2xl shadow-orange-500/30 scale-105 z-10' 
              : 'border-white/5 bg-white/5 hover:border-white/20 hover:scale-105'
            }`}
          >
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
              <div className={`w-16 h-16 rounded-2xl mb-6 flex items-center justify-center transition-all duration-500 ${!selectedCategory ? 'bg-black text-orange-500' : 'bg-white/5 text-zinc-500 group-hover:bg-orange-500 group-hover:text-black'}`}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>
              </div>
              <span className={`text-[10px] font-black uppercase tracking-[0.3em] transition-colors ${!selectedCategory ? 'text-black' : 'text-zinc-500 group-hover:text-white'}`}>KEŞFET</span>
              <h3 className={`text-2xl font-black tracking-tighter mt-1 transition-colors ${!selectedCategory ? 'text-black' : 'text-zinc-400 group-hover:text-white'}`}>TÜMÜ</h3>
            </div>
          </button>

          {categories.map((cat) => {
            const styles = getCategoryStyles(cat.name);
            return (
              <button
                key={cat.id}
                onClick={() => {
                  searchParams.set("category", cat.slug);
                  setSearchParams(searchParams);
                }}
                className={`group relative flex-shrink-0 w-48 h-64 rounded-[2.5rem] overflow-hidden transition-all duration-500 snap-start border-2 ${
                  selectedCategory === cat.slug
                  ? 'border-orange-500 ring-4 ring-orange-500/20 scale-105 z-10' 
                  : 'border-transparent opacity-80 hover:opacity-100 hover:scale-105'
                }`}
              >
                <img src={styles.image} alt={cat.name} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-black/50 group-hover:bg-black/70 transition-colors duration-500" />
                
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center translate-y-2 group-hover:translate-y-0 transition-transform duration-500">
                  <span className="text-4xl mb-4 group-hover:scale-110 transition-transform duration-500">{styles.icon}</span>
                  <span className="text-[10px] font-black uppercase tracking-[0.2em]">{cat.name}</span>
                </div>
                {selectedCategory === cat.slug && (
                  <div className="absolute top-6 right-6 w-3 h-3 rounded-full bg-orange-500 shadow-lg shadow-orange-500/50" />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Classes Grid - Cinematic Photo Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10" aria-label="Ders Listesi">
        <AnimatePresence mode="popLayout">
          {classes.map((item) => {
            const styles = getCategoryStyles(item.category.name);
            return (
              <motion.article
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.4 }}
              >
                <div className="glass-card flex flex-col overflow-hidden group h-full !rounded-[3rem] border border-white/5 relative">
                  {/* Photo Section with Overlay Effects */}
                  <Link to={`/classes/${item.slug}`} className="h-64 relative overflow-hidden block">
                    <img 
                      src={item.image || styles.image} 
                      alt={item.name} 
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
                    />
                    {/* Hover Overlay: Darker + Blur */}
                    <div className="absolute inset-0 bg-black/40 group-hover:bg-black/80 group-hover:backdrop-blur-[2px] transition-all duration-500" />
                    
                    <div className="absolute top-6 left-6 z-10 flex gap-2">
                      <span className="px-3 py-1 rounded-full bg-black/40 backdrop-blur-md text-[10px] font-black text-white uppercase tracking-widest border border-white/10">
                        {item.duration} MIN
                      </span>
                      {item.calories && (
                        <span className="px-3 py-1 rounded-full bg-orange-500/20 backdrop-blur-md text-[10px] font-black text-orange-500 uppercase tracking-widest border border-orange-500/20">
                          🔥 {item.calories} KCAL
                        </span>
                      )}
                    </div>
                  </Link>

                  {/* Content Section with Hover Shift */}
                  <div className="p-10 flex flex-col justify-between flex-grow bg-zinc-950/40 relative z-10 transition-transform duration-500 group-hover:-translate-y-2">
                    <div>
                      <div className="flex items-center gap-3 mb-6">
                        <span className={`text-[9px] font-black uppercase tracking-[0.2em] px-2.5 py-1 rounded border border-current/10 ${styles.accent}`}>
                          {item.category.name}
                        </span>
                        <span className={`text-[9px] font-black uppercase tracking-[0.2em] px-2.5 py-1 rounded border border-current/10 ${getLevelColor(item.level)}`}>
                          {item.level}
                        </span>
                      </div>
                      
                      <h2 className="text-3xl font-black mb-4 tracking-tighter group-hover:text-orange-500 transition-colors leading-none">
                        {item.name}
                      </h2>
                      <p className="text-zinc-500 text-sm leading-relaxed mb-8 line-clamp-3 font-medium">
                        {item.description}
                      </p>
                    </div>
                    
                    <div className="flex flex-col gap-8 mt-auto pt-8 border-t border-white/5">
                      <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                          <span className="text-[8px] text-zinc-600 uppercase font-black tracking-widest mb-1">Eğitmen</span>
                          <span className="text-xs font-black text-zinc-300 uppercase">{item.instructor.name}</span>
                        </div>
                        <div className="flex flex-col items-end">
                          <span className="text-[8px] text-zinc-600 uppercase font-black tracking-widest mb-1">Ücret</span>
                          <span className="text-sm font-black text-amber-500">{(item.price || 0).toLocaleString('tr-TR')} TL</span>
                        </div>
                      </div>

                      {/* Action Button */}
                      {rootData?.user ? (
                        <Link 
                          to={`/classes/${item.slug}/book`}
                          className="w-full bg-orange-500 text-black py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] text-center shadow-xl shadow-orange-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
                        >
                          Hemen Rezervasyon Yap
                        </Link>
                      ) : (
                        <Link 
                          to="/login"
                          className="w-full bg-white/5 border border-white/10 text-white/40 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] text-center hover:text-white hover:border-orange-500/50 transition-all"
                        >
                          Giriş Yap ve Rezervasyon Yap
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </AnimatePresence>
      </section>

      {/* No Results */}
      {classes.length === 0 && (
        <div className="py-40 text-center glass rounded-[3rem] border-dashed border-white/10">
          <p className="text-zinc-500 text-xl font-medium">Bu kategoride henüz ders bulunmuyor.</p>
          <button 
             onClick={() => setSearchParams({})}
             className="mt-6 text-orange-500 hover:underline font-bold"
          >
            Tüm derslere dön
          </button>
        </div>
      )}
    </div>
  );
}
