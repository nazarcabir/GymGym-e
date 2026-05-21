import { useLoaderData, useNavigation, useParams } from "react-router";
import { prisma } from "~/lib/db.server";
import { requireAdmin } from "~/lib/auth.server";
import { motion } from "framer-motion";
import { Link } from "react-router";

export async function loader({ request, params }: any) {
  await requireAdmin(request);
  const user = await prisma.user.findUnique({
    where: { id: params.id },
    include: {
      bookings: { include: { class: true } },
      transactions: { orderBy: { createdAt: 'desc' } },
      awards: true
    }
  });

  if (!user) {
    throw new Response("Kullanıcı bulunamadı", { status: 404 });
  }

  return { user };
}

export default function AdminUserDetail() {
  const { user } = useLoaderData<typeof loader>();
  
  const activeBookings = user.bookings.filter((b: any) => b.status === 'active');
  const pastBookings = user.bookings.filter((b: any) => b.status !== 'active');

  return (
    <div className="space-y-12">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div className="flex items-center gap-6">
          <Link to="/admin/users" className="p-4 bg-bg-secondary rounded-2xl hover:bg-bg-secondary/80 transition-all border border-border-base group">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="group-hover:-translate-x-1 transition-transform"><path d="m15 18-6-6 6-6"/></svg>
          </Link>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-4xl font-black tracking-tighter italic uppercase text-text-primary leading-none">{user.name}</h1>
              <span className={`px-4 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${user.role === 'ADMIN' ? 'bg-amber-500 text-black' : 'bg-bg-secondary text-text-muted border border-border-base'}`}>
                {user.role}
              </span>
            </div>
            <p className="text-text-secondary font-medium italic">Kullanıcı Profil Detayları ve Aktivite Geçmişi</p>
          </div>
        </div>
        
        <div className="flex gap-4">
           <div className="glass-card px-8 py-4 border-amber-500/20 bg-amber-500/5 rounded-3xl flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500 text-black flex items-center justify-center text-xl font-black">
                {Math.floor((user as any).fitPoints / 100) + 1}
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Mevcut Seviye</p>
                <p className="text-sm font-black text-amber-500 uppercase">SEVİYE {Math.floor((user as any).fitPoints / 100) + 1}</p>
              </div>
           </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-12">
        {/* Stats Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass-card p-8 space-y-8">
            <div>
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 mb-6">Hesap Özeti</h3>
              <div className="space-y-6">
                <InfoRow label="E-posta" value={user.email} />
                <InfoRow label="Cüzdan Bakiyesi" value={`${user.balance.toLocaleString('tr-TR')} TL`} highlight="cyan" />
                <InfoRow label="FitPuan / XP" value={`${(user as any).fitPoints || 0} XP`} highlight="amber" />
                <InfoRow label="Kayıt Tarihi" value={new Date(user.createdAt).toLocaleDateString('tr-TR')} />
                <InfoRow label="Toplam Rezervasyon" value={user.bookings.length.toString()} />
              </div>
            </div>
          </div>

          <div className="glass-card p-8 bg-white/[0.02] border-white/5 space-y-4">
            <h4 className="text-[9px] font-black uppercase tracking-widest text-zinc-600">Sistem Notu</h4>
            <p className="text-[11px] text-zinc-500 leading-relaxed italic font-medium">
              Bu profil, kullanıcının platform üzerindeki tüm finansal ve sosyal etkileşimlerini (XP kazanımları, rezervasyonlar) içermektedir.
            </p>
          </div>
        </div>

        {/* Activity Main */}
        <div className="lg:col-span-3 space-y-12">
          {/* Active Bookings */}
          <section>
            <h3 className="text-xl font-black uppercase tracking-tight text-text-primary mb-6 flex items-center gap-3">
              Aktif Rezervasyonlar
              <span className="text-[10px] bg-emerald-500/10 text-emerald-500 px-3 py-1 rounded-full">{activeBookings.length}</span>
            </h3>
            <div className="grid gap-4">
              {activeBookings.length > 0 ? activeBookings.map((b: any) => (
                <div key={b.id} className="glass-card p-6 flex items-center justify-between border-emerald-500/10 bg-emerald-500/5 group hover:border-emerald-500/30 transition-all rounded-3xl">
                  <div className="flex items-center gap-6">
                    <div className="w-14 h-14 rounded-2xl overflow-hidden flex-shrink-0">
                      <img src={b.class.image} alt={b.class.name} className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <h4 className="font-black text-lg text-text-primary italic uppercase tracking-tight">{b.class.name}</h4>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs font-bold text-emerald-500/80">{new Date(b.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}</span>
                        <span className="w-1 h-1 rounded-full bg-zinc-700"></span>
                        <span className="text-xs font-bold text-zinc-500">{b.time}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500 mb-1">ONAYLANDI</p>
                    <p className="text-xs font-bold text-zinc-600">{(b.pricePaid || b.class.price).toLocaleString('tr-TR')} TL</p>
                  </div>
                </div>
              )) : (
                <div className="p-12 glass-card rounded-[2.5rem] text-center border-dashed border-white/5">
                   <p className="text-zinc-600 text-sm italic">Şu an için aktif bir antrenman bulunmuyor.</p>
                </div>
              )}
            </div>
          </section>

          {/* Past Bookings */}
          <section>
            <h3 className="text-xl font-black uppercase tracking-tight text-text-primary mb-6 flex items-center gap-3">
              Geçmiş & İptal İşlemler
              <span className="text-[10px] bg-zinc-500/10 text-zinc-500 px-3 py-1 rounded-full">{pastBookings.length}</span>
            </h3>
            <div className="glass-card overflow-hidden border border-border-base rounded-[2.5rem]">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-bg-secondary/30 border-b border-border-base">
                    <th className="px-8 py-5 text-[9px] font-black uppercase tracking-widest text-zinc-500">Ders / Aktivite</th>
                    <th className="px-8 py-5 text-[9px] font-black uppercase tracking-widest text-zinc-500">Tarih</th>
                    <th className="px-8 py-5 text-[9px] font-black uppercase tracking-widest text-zinc-500">Durum</th>
                    <th className="px-8 py-5 text-[9px] font-black uppercase tracking-widest text-zinc-500 text-right">Ücret</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-base">
                  {pastBookings.map((b: any) => (
                    <tr key={b.id} className="hover:bg-bg-secondary/10 transition-colors">
                      <td className="px-8 py-5">
                        <p className="font-bold text-sm text-text-primary">{b.class.name}</p>
                      </td>
                      <td className="px-8 py-5 text-xs text-text-secondary font-medium">
                        {new Date(b.date).toLocaleDateString('tr-TR')}
                      </td>
                      <td className="px-8 py-5">
                        <span className={`text-[8px] font-black uppercase tracking-widest ${b.status === 'cancelled' ? 'text-red-400' : 'text-zinc-500'}`}>
                          {b.status === 'cancelled' ? 'İPTAL EDİLDİ' : 'TAMAMLANDI'}
                        </span>
                      </td>
                      <td className="px-8 py-5 text-right text-xs font-bold text-text-primary">
                        {(b.pricePaid || b.class.price).toLocaleString('tr-TR')} TL
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {pastBookings.length === 0 && (
                <p className="p-10 text-center text-zinc-600 text-xs italic">Geçmiş işlem kaydı bulunamadı.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value, highlight }: { label: string, value: string, highlight?: 'amber' | 'cyan' }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">{label}</span>
      <span className={`text-sm font-black tracking-tight ${
        highlight === 'amber' ? 'text-amber-500' : 
        highlight === 'cyan' ? 'text-cyan-400' : 
        'text-text-primary'
      }`}>
        {value}
      </span>
    </div>
  );
}
