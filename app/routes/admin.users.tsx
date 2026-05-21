import { useLoaderData, Form, useNavigation, Link } from "react-router";
import { prisma } from "~/lib/db.server";
import { requireAdmin } from "~/lib/auth.server";
import { motion } from "framer-motion";

export async function loader({ request }: any) {
  await requireAdmin(request);
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' }
  });
  return { users };
}

export async function action({ request }: any) {
  await requireAdmin(request);
  const formData = await request.formData();
  const userId = formData.get("userId") as string;
  const intent = formData.get("intent");

  if (intent === "delete") {
    // Mühendislik Kararı: Cascade Delete (Manuel)
    // Prisma schema'da cascade tanımlı olmadığı için tüm bağımlı kayıtları temizliyoruz.
    try {
      await prisma.$transaction([
        prisma.booking.deleteMany({ where: { userId } }),
        prisma.transaction.deleteMany({ where: { userId } }),
        prisma.award.deleteMany({ where: { userId } }),
        prisma.notification.deleteMany({ where: { userId } }),
        prisma.user.delete({ where: { id: userId } })
      ]);
      return { success: true };
    } catch (error) {
      console.error("❌ [USER DELETE ERROR]", error);
      return { error: "Kullanıcı silinirken bir hata oluştu. İlişkili veriler temizlenememiş olabilir." };
    }
  }

  return null;
}

export default function AdminUsers() {
  const { users } = useLoaderData<typeof loader>();
  const navigation = useNavigation();

  return (
    <div className="space-y-12">
      <header>
        <h1 className="text-4xl font-black tracking-tighter mb-2 italic text-text-primary uppercase flex items-center gap-4">
          <span className="w-3 h-12 bg-amber-500 rounded-full"></span>
          Kullanıcı Listesi
        </h1>
        <p className="text-text-secondary font-medium">Platformdaki tüm kullanıcıları ve yöneticileri buradan yönetebilirsiniz.</p>
      </header>

      <div className="glass-card overflow-hidden border border-border-base rounded-[2.5rem]">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-bg-secondary/50 border-b border-border-base">
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">Kullanıcı Profil</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">E-posta Adresi</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">Rol</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">Kayıt Tarihi</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted text-right">İşlemler</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-base">
            {users.map((user: any, idx: number) => (
              <motion.tr 
                key={user.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="hover:bg-bg-secondary/20 transition-colors group"
              >
                <td className="px-8 py-6">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black ${user.role === 'ADMIN' ? 'bg-amber-500 text-black' : 'bg-bg-secondary text-text-muted'}`}>
                      {user.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-bold text-text-primary">{user.name}</p>
                      <p className="text-[10px] text-text-muted font-mono uppercase tracking-widest">ID: {user.id.slice(-8)}</p>
                    </div>
                  </div>
                </td>
                <td className="px-8 py-6 text-sm text-text-secondary font-medium">
                  {user.email}
                </td>
                <td className="px-8 py-6">
                  <span className={`px-4 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                    user.role === 'ADMIN' 
                    ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' 
                    : 'bg-zinc-500/10 text-zinc-500 border-zinc-500/20'
                  }`}>
                    {user.role}
                  </span>
                </td>
                <td className="px-8 py-6 text-sm text-text-muted font-medium">
                  {new Date(user.createdAt).toLocaleDateString('tr-TR')}
                </td>
                <td className="px-8 py-6 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Link 
                      to={`/admin/users/${user.id}`} 
                      className="p-2.5 bg-bg-secondary text-text-secondary hover:text-amber-500 hover:border-amber-500/50 border border-transparent rounded-xl transition-all"
                      title="Detayları Gör"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                    </Link>
                    
                    <Form method="post" onSubmit={(e) => {
                      if(!confirm("Bu kullanıcıyı silmek istediğinize emin misiniz? Silinen kullanıcının tüm rezervasyonları ve işlemleri de kalıcı olarak silinecektir.")) e.preventDefault();
                    }}>
                      <input type="hidden" name="userId" value={user.id} />
                      <input type="hidden" name="intent" value="delete" />
                      <button 
                        type="submit"
                        className="p-2.5 bg-bg-secondary text-text-secondary hover:text-red-500 hover:border-red-500/50 border border-transparent rounded-xl transition-all" 
                        title="Kullanıcıyı Sil"
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                      </button>
                    </Form>
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
