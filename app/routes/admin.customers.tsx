import { useLoaderData } from "react-router";
import { prisma } from "~/lib/db.server";
import { requireAdmin } from "~/lib/auth.server";
import { motion } from "framer-motion";
import type { Route } from "./+types/admin.customers";

export async function loader({ request }: any) {
  await requireAdmin(request);
  const users = await prisma.user.findMany({
    where: { role: { not: "ADMIN" } },
    include: {
      bookings: {
        include: { 
          class: {
            include: { instructor: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: 5
      }
    },
    orderBy: { createdAt: 'desc' }
  });
  return { users };
}

export default function AdminCustomers() {
  const { users } = useLoaderData<typeof loader>();

  return (
    <div className="space-y-12">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-4xl font-black tracking-tighter mb-2 italic">Müşteri Portföyü</h1>
          <p className="text-zinc-500 font-medium">Tüm kayıtlı sporcular ve katılım geçmişleri.</p>
        </div>
        <div className="flex items-center gap-4">
           <input 
             type="text" 
             placeholder="Müşteri ara..." 
             className="bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm font-medium w-80 focus:outline-none focus:border-amber-500/50 transition-all"
           />
        </div>
      </header>

      {/* Customer Table */}
      <div className="glass-card overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-white/5 border-b border-white/5">
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">Müşteri</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">İletişim</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">Rol</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">Son Aktivite</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {users.map((user, idx) => (
              <motion.tr 
                key={user.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="hover:bg-white/[0.02] transition-colors"
              >
                <td className="px-8 py-6">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 font-black">
                      {user.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-bold">{user.name}</p>
                      <p className="text-[10px] text-zinc-500 font-mono">ID: {user.id.slice(0, 8)}</p>
                    </div>
                  </div>
                </td>
                <td className="px-8 py-6">
                  <p className="text-sm">{user.email}</p>
                  <p className="text-xs text-zinc-500">{user.phone || "Telefon Yok"}</p>
                </td>
                <td className="px-8 py-6">
                  <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${user.role === 'ADMIN' ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30' : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'}`}>
                    {user.role}
                  </span>
                </td>
                <td className="px-8 py-6">
                  {user.bookings[0] ? (
                    <div>
                      <p className="text-sm font-bold">{user.bookings[0].class.name}</p>
                      <p className="text-xs text-zinc-500">{user.bookings[0].date} @ {user.bookings[0].time}</p>
                    </div>
                  ) : (
                    <span className="text-xs text-zinc-600 italic">Henüz rezervasyon yok</span>
                  )}
                </td>
                <td className="px-8 py-6">
                  <button className="p-2 hover:bg-white/10 rounded-lg transition-all">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>
                  </button>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
